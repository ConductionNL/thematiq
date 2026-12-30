# Design: search-ask-assistant

## Where it lives: thematiq, not a separate component

The panel has to sit in Nextcloud's top bar on every page: Files, Talk, Calendar and the fleet apps alike. Only an app
that loads a script on every page can draw it. thematiq already does exactly that for the top bar's Quick add
(`js/header-create.js`), bell (`js/header-bell.js`), user part (`js/header-user.js`) and search words
(`js/search-placeholder.js`), loaded as layers of `CssInjectionService::inject()`. A nextcloud-vue component would
only appear inside fleet apps that mount it, so it cannot own a bar that Files and Talk also show.

What could be shared later is the panel's rendering (results list, answer card, sources chips) if OpenProject's plugin
or a fleet app wants the same panel inside its own page. That is not needed now; the script is written as one module
with a `mount(container, options)` entry so it can be lifted out without a rewrite. This is put to Ruben as an open
question.

## Nextcloud facts this design rests on (read from source, 30 Dec 2026)

Server 35.0.x (`~/nextcloud-docker-dev/workspace/server`, local instance :8080 on 35.0.4), Assistant 4.4.0,
context_chat 5.5.0, context_chat_backend main.

### Unified search
- `GET /ocs/v2.php/search/providers?from=<current path>` lists providers `{id, appId, name, icon, order, triggers,
  filters, inAppSearch}` for the signed-in user (`core/Controller/UnifiedSearchController.php`).
- `GET /ocs/v2.php/search/providers/{id}/search?term=&limit=&cursor=&from=` returns
  `{name, isPaginated, entries: [{thumbnailUrl, title, subline, resourceUrl, icon, rounded, attributes}], cursor}`.
  `limit` is capped by `unified-search.max-results-per-request` (default 25). Every provider searches as the user, so
  results are already limited to what the person may see.
- Nextcloud's own field: `core/src/views/UnifiedSearch.vue` in `.unified-search-menu`, with Ctrl+K (and Ctrl+F unless
  the page handles it) to focus, and the events `nextcloud:unified-search:reset` / `:search`.
- The local instance lists 17 providers (files, collectives, openregister_objects, dossiq_cases, mail, ...).

### TaskProcessing and Context Chat
- Availability: `OCP\TaskProcessing\IManager::getAvailableTaskTypeIds(false, $userId)` (and OCS
  `GET /taskprocessing/tasktypes`). It leaves out task types the administrator disabled
  (`taskprocessing:task-type:set-enabled`) and returns nothing for guests unless `ai.taskprocessing_guests` is on.
  On :8080 there is no AI provider: `tasktypes` answers `{"types": []}`. That is the "no provider" state.
- Context Chat 5.x registers its task types from its ExApp backend through AppAPI, not from PHP:
  `context_chat:context_chat` (input `prompt`, `scopeType` none|source|provider, `scopeList`, `scopeListMeta`;
  output `output` text and `sources` list of texts) and `context_chat:context_chat_search` (output `sources` only).
- Each source is a JSON string `{"id", "label", "icon", "url"}`, enriched for that user by
  `POST /ocs/v2.php/apps/context_chat/enrich_sources` (`MetadataService::getEnrichedSources`): files resolve through the
  user's own folder (a file the user no longer reaches comes back labelled "Deleted file"); app content resolves
  through its content provider's `getItemUrl()`. The Assistant parses them the same way
  (`ContextChatOutputForm.vue`: `output.sources.map(JSON.parse)`).
- Retrieval is per user: content providers submit items with the user ids that may read them
  (`OCP\ContextChat\IContentManager::submitContent`, `updateAccess*`), and the backend retrieves only those. So an
  answer is built only from what the person may read, as long as the content providers keep access lists right.
- Scheduling: `POST /ocs/v2.php/taskprocessing/schedule` `{input, type, appId, customId}`; rate limited to 20 per 120 s
  per user (`#[UserRateLimit(limit: 20, period: 120)]`); 412 when no provider can handle the type. Poll
  `GET /taskprocessing/task/{id}` until status is SUCCESSFUL, FAILED, CANCELLED or UNKNOWN; cancel with
  `POST /taskprocessing/tasks/{id}/cancel`. Context Chat's own `occ context_chat:prompt` polls every 2 s.
- The backend's answer model is `nc_texttotext` by default: it schedules `core:text2text` with whatever provider the
  administrator installed (local llm2, or integration_openai pointing anywhere). Embeddings run in the backend. So the
  question and the found passages leave the instance exactly when the `core:text2text` provider sends them out.
- Context Chat is single turn: the task has no history input.

### Assistant
- `OCA.Assistant.openAssistantForm({appId, taskType, inputs})` opens the Assistant modal on a task type; the header
  entry opens it on `chatty-llm`, a virtual type that exists when `core:text2text:chat` has a provider
  (`AssistantService`).
- The chat is session based: `POST /apps/assistant/chat/sessions` (`{title}`) creates one,
  `PUT /apps/assistant/chat/new_message` (`{sessionId, role, content, firstHumanMessage}`) adds a message, and the
  standalone page `/apps/assistant/` opens the session named in `?sessionId=` (`ChattyLLMInputForm.vue` `mounted`).
- In the chat, later turns use the chat model; they reach the person's documents only when a Context Agent provider
  (`core:contextagent:interaction`) is installed, which can call Context Chat as a tool.

## The panel

### Field and modes
thematiq hides `.unified-search-menu` (with `display: none`, never by removing it) and draws its own field in the same
place, with the same placeholder source as `js/search-placeholder.js`. The field is a `role="combobox"` input with
`aria-controls` on the panel's listbox and `aria-expanded`. Inside the field's end sits the "Ask AI" button (only when
Ask is available). Ctrl+K and Ctrl+F focus thematiq's field instead of Nextcloud's, with the same guards (not inside an
editor, a second Ctrl+F goes to the browser). If the script throws while mounting, Nextcloud's field is shown again.

The panel opens on focus, below the field, at least 640px wide (the field's width when wider), at most 560px of results
before it scrolls; on a screen narrower than 640px it takes the full width under the bar. A tablist with "Search" and
"Ask AI" and a hint ("Type to search, or ask AI" / "Press Enter to ask") and an "Esc" key chip head it.

### Search mode
- Empty field: "Recent" lists up to five items the person opened from the panel (newest first), then "Or ask AI" with
  the first suggestion. With no recent items and no Ask, the panel shows "Type to search files, people and more".
- Typing (2 or more characters, 250 ms debounce): the providers are queried in parallel with `limit=4`; earlier
  requests are aborted. Each provider with results is one group, headed by the provider's name, in the providers'
  `order`. Rows show the entry's icon or thumbnail, title and subline, and link to `resourceUrl`. A group with a cursor
  ends with "More results", which loads the next four in place. Groups arrive as their providers answer, with a
  skeleton row per pending provider.
- When Ask is available, the first row is "Ask AI: "<words>"".
- No results from any provider: "No exact matches for "<words>"." and, with Ask, "Ask AI looks wider."
- A provider that fails is left out silently; when all fail: "Search is not available right now. Try again."

### Ask mode
- No question yet: "Ask about your work" with the line "Answers come from the files and items you can see. Try:" and
  the suggestions as buttons.
- Asking (Enter in the field, a suggestion, the "Ask AI" row): the question appears as the person's bubble, then
  "Thinking…" while the task runs, then the answer card: the answer text, "Sources" with numbered chips (label, link to
  `url`, opening in the same tab), Helpful / Not helpful, then the follow-up field, "New question", "Continue in
  Assistant" and the disclaimer.
- The answer text is rendered as text: paragraphs and line breaks kept, `**bold**` as bold, everything else escaped.
  Never as HTML.
- Follow-up in the panel: a new `context_chat:context_chat` task whose prompt carries the previous question and
  answer (last exchange only, 2,000 characters at most) before the new question, because Context Chat has no history.
  Each answer card keeps its own sources.
- "Continue in Assistant": creates a chat session titled with the first question, adds each question as a `human`
  message and each answer (with its sources as a Markdown list of links) as an `assistant` message, then opens
  `/apps/assistant/?sessionId=<id>`. When the chat is not available but the Assistant is, it opens
  `OCA.Assistant.openAssistantForm({appId: 'thematiq', taskType: 'context_chat:context_chat', inputs: {prompt}})`
  with the last question instead. The spike story proves the session route works before the story builds on it.
- Closing the panel, "New question", or leaving the page while a task runs cancels it.
- Waiting: polls at 1 s, then 2 s, then every 3 s; after 3 minutes the card says "This takes longer than usual. You
  will find the answer in the Assistant." and links to the task (`/apps/assistant/task/view/{id}`) when the Assistant
  is enabled, and polling stops.
- Errors: 429 → "You asked many questions in a short time. Try again in a minute."; 412 or a FAILED task →
  "Ask AI could not answer this time." with the task's user-facing error message when it has one; no sources →
  the answer shows without a Sources row.

### Recent items
Stored per person in the user config of thematiq under `search_recent`, as a JSON list of at most 8
`{title, subline, url, icon, provider}` (only the first five show), through the existing preferences contract
(`GET`/`PUT /apps/thematiq/api/preferences/{key}`, extended with this key). Only items opened from the panel are kept;
the typed words are never stored. Each recent row has a "Remove" button; the group has "Clear". Deleting the user
deletes the config with it (Nextcloud removes user config on deletion). A recent item the person can no longer open
simply fails at its own page; the panel does not re-check it.

Recent questions are kept only for the panel's lifetime (the page), not stored, so no question text is written to the
database by thematiq.

### Availability (server side, once per page)
`HeaderSearchService` provides initial state `thematiq-header-search`:
`{enabled, askAvailable, chatAvailable, assistantEnabled, suggestions, placeholder}` where
- `enabled` = app config `header_search` is `1` and the user is signed in;
- `askAvailable` = `enabled` and app config `header_search_ask` is `1` and `context_chat:context_chat` is in
  `getAvailableTaskTypeIds(false, $uid)`;
- `assistantEnabled` = `IAppManager::isEnabledForUser('assistant')`;
- `chatAvailable` = `assistantEnabled` and `core:text2text:chat` is available to the user.
Any exception there yields `askAvailable = false` (fails closed for Ask, open for Search) and is logged.

### Admin settings
A "Search and Ask AI" block on Settings > Administration > Theming:
- "Use the search panel in the top bar" (default off).
- "Offer Ask AI" (default off; disabled with the reason when `context_chat:context_chat` has no provider:
  "Install Context Chat and an AI provider to offer Ask AI.").
- Suggested questions: up to five lines in English and five in Dutch (empty means the defaults).
- A statement, filled from TaskProcessing: "Answers are written by <provider of core:text2text> from passages Context
  Chat finds in what each person can read. Questions and those passages leave this server only if that provider sends
  them elsewhere. Check where <provider> processes data before you turn Ask AI on."
- The feedback counts (Helpful / Not helpful, per month).

### Tokens
`css/header-search.css` uses only custom properties: `--thematiq-search-field-bg`, `-field-border`, `-field-ink`,
`-panel-bg`, `-panel-border`, `-panel-shadow`, `-radius`, `-row-hover`, `-group-ink`, `-ask-accent`, `-ask-accent-bg`,
`-ask-bubble-bg`, `-question-bubble-bg`, `-source-chip-border`, `-link`, `-focus-ring`. Each has a default on
Nextcloud's variables (`--color-main-background`, `--color-border`, `--color-primary-element`,
`--border-radius-large`, ...), so every token set is themed without a line of per-set CSS; a set changes a token in
its own override sheet only when its board asks for it (Gina's `#5b3fa8` accent is the `zuiddrecht` set's value of
`--thematiq-search-ask-accent`). Contrast of every pair is checked in the token set audit like the other tokens.

## Risks
- **Two search fields**: hiding Nextcloud's field must be undone exactly when the panel cannot run; a vitest and an
  e2e check that the core field shows with the panel off and after a forced mount error.
- **Leaking through sources**: the panel shows only what the task returns, and Context Chat enriches sources per user.
  A content provider with stale access lists could still cite an item the person lost access to; its link then fails
  at the item's own page. Noted in the admin statement; not something thematiq can fix.
- **Cost and rate**: each question is one task (plus `core:text2text` calls in the backend). The core rate limit of 20
  per 120 s is shown to the person rather than worked around.
- **Assistant chat seeding** depends on Assistant routes that are not a documented public API; the spike proves them
  and the story degrades to `openAssistantForm` if they change (checked by the presence of `OCA.Assistant`).
