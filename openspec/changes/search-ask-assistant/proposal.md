# Search and Ask AI in the top bar, through the Nextcloud Assistant

## Why

Gina's top bar boards (design-system repo, `screens-src/zuiddrecht/OpHeader.dc.html`, and the ministry variant of
commit 7a316e12f, "Ministry top bar: its own recent searches and Ask AI questions and answers") draw one search field
for the whole workplace. Focusing it opens a panel with two modes:

- **Search**: recent items, then results grouped by kind (work items, projects, files, pages, people) as you type, with
  an "Ask AI" row on top that turns the typed words into a question.
- **Ask AI**: suggested questions, then an answer that names its numbered sources, a follow-up field, "New question",
  Helpful / Not helpful, and the line "AI answers can be wrong. Check the sources before you act on them."

The boards are a prototype with answers written ahead; no code of Gina's implements it. Ruben chose the full version
(30 Dec 2026): grouped search plus Ask AI answers that name their sources and take follow-ups, through Nextcloud's own
Assistant and Context Chat, so no question leaves the instance unless the administrator's AI provider sends it out.

Nextcloud 35 already has the parts. Its header search (`core/src/views/UnifiedSearch.vue`) queries every unified search
provider over OCS (`/ocs/v2.php/search/providers` and `/search/providers/{id}/search`), as the signed-in person.
Context Chat (`context_chat` 5.x with its ExApp backend) registers the TaskProcessing task type
`context_chat:context_chat`, which answers a prompt from the documents the person may read and returns `output` plus
`sources` (each a JSON string `{id, label, icon, url}`). The Assistant app (4.x) opens a chat session by URL
(`/apps/assistant/?sessionId=<id>`). Nextcloud's own header search shows none of this: no recent items, no grouping
by kind in a dropdown, no Ask mode.

## What changes

- A new header search panel, drawn by thematiq on every page (thematiq already draws the top bar's Quick add, bell and
  user parts the same way), that replaces Nextcloud's header search field while an administrator has it on, and gives
  the field back to Nextcloud when it is off or the script fails.
- **Search mode**: results from Nextcloud's unified search providers, grouped per provider, at most four per group with
  "More results" per group; recent items per person; an "Ask AI" row on top when Ask AI is available; empty and error
  states.
- **Ask mode**: suggested questions (administrator-set, with defaults in English and Dutch), answers from
  `context_chat:context_chat` with numbered sources linking to the items, follow-ups in the panel, "Continue in
  Assistant" which hands the conversation to the Assistant's own chat, "New question", Helpful / Not helpful.
- **Graceful absence**: with no Context Chat task type available to the person (no provider, task type disabled by
  the administrator, guest user, Ask AI switched off), every Ask element is absent, not disabled; search works as
  before. "Continue in Assistant" shows only when the Assistant app and its chat are available.
- **Admin settings**: a "Search and Ask AI" block on the Theming page with the two switches, the suggestions, and a
  plain statement of which TaskProcessing providers answer and that questions leave the instance only when those
  providers do.
- **Accessibility**: WCAG 2.2 AA; the field is a combobox over a listbox of results, arrow keys move through results,
  the mode switch is a tablist, answers are announced politely, focus returns to the field on Escape.
- **Looks**: every colour, radius and font comes from the active token set, through `--thematiq-search-*` tokens with
  defaults on Nextcloud's own variables; Gina's purple Ask accent is a token, not a literal.
- English and Dutch copy for every string.

## Out of scope

- Indexing app content into Context Chat. Files are indexed by Context Chat itself; OpenRegister already offers a
  Context Chat content provider per schema (`x-openregister-contextchat`). This change only asks.
- An own AI backend, hermiq, or nextcloud-vue's `CnAiCompanion` panel. This change talks only to Nextcloud core and
  the Assistant and Context Chat apps.
- OpenProject's own top bar. The OpenProject plugin (ConductionNL/openproject-thematiq) draws the boards' bar inside
  OpenProject; giving it this panel is a separate change there.

## Impact

- New: `js/header-search.js` (vanilla, as the other header scripts), `css/header-search.css`,
  `lib/Service/HeaderSearchService.php` (availability, initial state), an admin block, two preference keys,
  l10n strings in `l10n/nl.*`.
- Uses only public APIs: OCS unified search, OCS TaskProcessing (`/taskprocessing/schedule`, `/task/{id}`,
  `/tasks/{id}/cancel`), `OCP\TaskProcessing\IManager::getAvailableTaskTypeIds()`,
  `OCP\App\IAppManager::isEnabledForUser()`, the Assistant's chat routes (proved first by a spike story).
- No new database tables. Recent items live in the person's own user config; feedback counts in app config.
- Default off: an instance that updates sees no change until an administrator turns the panel on.

## Screens of Gina's boards (`screens/`, 1440x900, board OpHeader unless noted)

- `01-top-bar.png`: the field with the Ask AI button
- `02-search-open-recent.png`: focused, Recent and "Or ask AI"
- `03-grouped-results.png`: "lyon" typed, the Ask row and results grouped by kind
- `04-no-matches.png`: no exact matches, "Ask AI looks wider"
- `05-ask-ai-suggestions.png`: the Ask tab with suggested questions
- `06-ask-ai-thinking.png`: a question while it is answered
- `07-ask-ai-answer-sources.png`: an answer with numbered sources, feedback, follow-up and disclaimer
- `08-ask-ai-follow-up.png`: a second question in the same panel
- `09-ministry-answer-sources.png`: the ministry variant (board OpMinOverview), an answer with sources

The boards' data (work items, projects) is the prototype's; in Nextcloud the groups are the unified search providers.
