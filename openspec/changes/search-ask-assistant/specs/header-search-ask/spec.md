## ADDED Requirements

### Requirement: An administrator turns the search panel on

Settings > Administration > Theming MUST offer a "Search and Ask AI" block with the switch "Use the search panel in the
top bar" (app config `header_search`, default off). While it is off, thematiq MUST NOT load `js/header-search.js` or
`css/header-search.css` and Nextcloud's own header search MUST be unchanged. While it is on, every page with Nextcloud's
top bar MUST show thematiq's search field in place of Nextcloud's, for signed-in users only.

#### Scenario: Off by default

- GIVEN an instance that installs or updates thematiq
- WHEN a signed-in user opens Files
- THEN the top bar MUST show Nextcloud's own search field
- AND no `header-search` script or stylesheet MUST be loaded

#### Scenario: On for everyone

- GIVEN an administrator turned on "Use the search panel in the top bar"
- WHEN a signed-in user opens Files, Talk or a fleet app
- THEN the top bar MUST show thematiq's search field where Nextcloud's was
- AND Nextcloud's `.unified-search-menu` MUST be hidden, not removed

#### Scenario: The panel cannot start

- GIVEN the panel is on
- WHEN `js/header-search.js` throws while mounting
- THEN Nextcloud's own search field MUST be shown again and work as before

### Requirement: The field opens the panel and keeps Nextcloud's shortcuts

Focusing or clicking the field MUST open the panel under it. Ctrl+K MUST focus the field; Ctrl+F MUST focus it unless the
page handles Ctrl+F itself or the field already has focus (then the browser's find runs). The panel MUST head with a
tablist "Search" / "Ask AI" (the Ask tab only when Ask is available), a hint, and an "Esc" chip. Escape MUST close the
panel and leave focus in the field; a click outside the panel and field MUST close it.

#### Scenario: Opening with the keyboard

- GIVEN the panel is on and focus is on a page link
- WHEN the user presses Ctrl+K
- THEN focus MUST move to the search field and the panel MUST open with `aria-expanded="true"` on the field

#### Scenario: Closing with Escape

- GIVEN the panel is open
- WHEN the user presses Escape
- THEN the panel MUST close, the field MUST keep focus and `aria-expanded` MUST be `false`

### Requirement: Search shows grouped results from Nextcloud's providers

With two or more characters typed, the panel MUST query every unified search provider of
`GET /ocs/v2.php/search/providers` through `GET /ocs/v2.php/search/providers/{id}/search` with `term`, `limit=4` and
`from` set to the current page, 250 ms after the last keystroke, aborting requests for earlier words. Each provider
with entries MUST be one group headed by the provider's name, in the providers' `order`; each row MUST show the entry's
icon or thumbnail, title and subline and link to its `resourceUrl`. A group whose result has a cursor MUST end with
"More results", which loads the next four entries into that group. Results MUST be only what the providers return for
the signed-in user; the panel MUST NOT cache results across users or pages.

#### Scenario: Results grouped per provider

- GIVEN providers "Files" and "Cases" both have entries for "lyon"
- WHEN the user types "lyon"
- THEN the panel MUST show a "Files" group and a "Cases" group, each with at most four rows
- AND each row MUST link to the entry's `resourceUrl`

#### Scenario: More results in one group

- GIVEN the "Files" group's answer carried a cursor
- WHEN the user activates "More results" in that group
- THEN the next four files MUST be added under the first four, and the other groups MUST not change

#### Scenario: No matches

- GIVEN no provider has entries for "zzqx"
- WHEN the user types "zzqx"
- THEN the panel MUST say "No exact matches for "zzqx"."
- AND when Ask is available it MUST add "Ask AI looks wider." and show the row "Ask AI: "zzqx""

#### Scenario: Search fails

- GIVEN every provider request fails
- WHEN the user types "lyon"
- THEN the panel MUST say "Search is not available right now. Try again."

### Requirement: Recent items per person

With an empty field the Search tab MUST list under "Recent" up to five items the person opened from the panel, newest
first, each with a "Remove" button, and the group MUST offer "Clear". Opening a result MUST add it to the front of the
list (no duplicates by URL, at most eight stored). The list MUST be stored only for that person, in thematiq's user
config key `search_recent` through `GET`/`PUT /apps/thematiq/api/preferences/search_recent`, and MUST hold only
`title`, `subline`, `url`, `icon` and `provider`, never the typed words. Another person's list MUST NOT be readable.

#### Scenario: An opened result becomes recent

- GIVEN a user with no recent items
- WHEN they open "Rollout-plan-phase-2.pdf" from the panel and later focus the field again
- THEN "Recent" MUST list "Rollout-plan-phase-2.pdf" first

#### Scenario: Clearing recent items

- GIVEN a user with three recent items
- WHEN they activate "Clear"
- THEN "Recent" MUST disappear and `search_recent` MUST be empty for that user only

#### Scenario: Recent items are personal

- GIVEN user A has recent items
- WHEN user B opens the panel
- THEN B MUST NOT see A's items

### Requirement: Ask is offered only where Context Chat can answer

The panel MUST offer Ask (the "Ask AI" button in the field, the Ask tab, the "Ask AI: "…"" row, "Or ask AI") only when
the administrator turned on "Offer Ask AI" (app config `header_search_ask`, default off) and
`context_chat:context_chat` is in `IManager::getAvailableTaskTypeIds(false, $userId)` for the signed-in user. When it
is not, every Ask element MUST be absent from the page (not disabled), the Search tab MUST work unchanged, and no
TaskProcessing request MUST be made. The availability MUST be computed on the server and passed as initial state; an
error while computing it MUST leave Ask off.

#### Scenario: No AI provider installed

- GIVEN `GET /ocs/v2.php/taskprocessing/tasktypes` answers no types
- WHEN a user opens the panel
- THEN there MUST be no "Ask AI" button, no Ask tab and no Ask row
- AND searching MUST work

#### Scenario: Context Chat disabled by the administrator

- GIVEN Context Chat is installed but the administrator disabled the task type `context_chat:context_chat`
- WHEN a user opens the panel
- THEN no Ask element MUST be shown

#### Scenario: A guest

- GIVEN a guest user and `ai.taskprocessing_guests` off
- WHEN the guest opens the panel
- THEN no Ask element MUST be shown

#### Scenario: The admin switch cannot be turned on without Context Chat

- GIVEN no provider for `context_chat:context_chat`
- WHEN an administrator opens the "Search and Ask AI" block
- THEN "Offer Ask AI" MUST be disabled with "Install Context Chat and an AI provider to offer Ask AI."

### Requirement: Suggested questions

The Ask tab with no question yet MUST show "Ask about your work", the line "Answers come from the files and items you
can see. Try:" and up to five suggested questions as buttons; the empty Search tab MUST show the first suggestion under
"Or ask AI". The suggestions MUST be the administrator's lines for the user's language (English or Dutch), else the
defaults: "Which of my documents mention the budget?", "Summarise the latest meeting notes", "What did we decide about
working from home?" (Dutch: "Welke van mijn documenten noemen de begroting?", "Vat de laatste notulen samen", "Wat
hebben we besloten over thuiswerken?"). Activating a suggestion MUST put it in the field and ask it.

#### Scenario: A suggestion asks

- GIVEN Ask is available and no question was asked
- WHEN the user activates "Summarise the latest meeting notes"
- THEN the field MUST read that question and the Ask tab MUST show it as asked

### Requirement: Ask answers through Context Chat with its sources

Asking MUST schedule `POST /ocs/v2.php/taskprocessing/schedule` with `type` `context_chat:context_chat`, `appId`
`thematiq`, a `customId` starting `thematiq-search-ask:`, and input `{prompt, scopeType: "none", scopeList: [],
scopeListMeta: ""}`, as the signed-in user, from the browser. The panel MUST show the question, then "Thinking…", then
poll `GET /ocs/v2.php/taskprocessing/task/{id}` (after 1 s, 2 s, then every 3 s) until the task ends. On success it MUST
show the `output` as text (paragraphs, line breaks and `**bold**` kept, everything else escaped, never inserted as
HTML) and, when `sources` is not empty, a "Sources" row of numbered chips, one per source, parsed from its JSON
`{id, label, icon, url}`, each linking to `url`. A source that does not parse MUST be left out. Below the answer the
panel MUST show Helpful / Not helpful, the follow-up field, "New question" and the line "AI answers can be wrong.
Check the sources before you act on them."

#### Scenario: An answer with sources

- GIVEN Ask is available and Context Chat answers "Two documents mention the budget." with two sources
- WHEN the user asks "Which of my documents mention the budget?"
- THEN the panel MUST show the answer text and "Sources" with chips "1 <first label>" and "2 <second label>"
- AND each chip MUST link to its source's `url`

#### Scenario: Markup in an answer is not run

- GIVEN Context Chat answers with `<img src=x onerror=alert(1)>`
- WHEN the answer is shown
- THEN the text MUST appear literally and no element MUST be created from it

#### Scenario: An answer without sources

- GIVEN Context Chat answers with an empty `sources`
- WHEN the answer is shown
- THEN there MUST be no "Sources" row

#### Scenario: Answers only from what the person can read

- GIVEN a document shared only with user A, indexed by Context Chat
- WHEN user B asks about its contents
- THEN no source of B's answer MUST be that document
- AND B's task MUST have been scheduled with B as its user

### Requirement: Waiting, cancelling and errors

Closing the panel, "New question" or leaving the page while a task runs MUST cancel it with
`POST /ocs/v2.php/taskprocessing/tasks/{id}/cancel`. After three minutes without an end the card MUST say "This takes
longer than usual. You will find the answer in the Assistant.", link to `/apps/assistant/task/view/{id}` when the
Assistant is enabled for the user, and stop polling. A 429 from scheduling MUST show "You asked many questions in a
short time. Try again in a minute."; a 412, a FAILED or UNKNOWN task MUST show "Ask AI could not answer this time."
followed by the task's user-facing error message when it has one.

#### Scenario: Closing cancels the question

- GIVEN a question is still "Thinking…"
- WHEN the user presses Escape
- THEN the task MUST be cancelled

#### Scenario: Too many questions

- GIVEN the user reached the TaskProcessing rate limit
- WHEN they ask again
- THEN the panel MUST show "You asked many questions in a short time. Try again in a minute."

### Requirement: Follow-ups in the panel and in the Assistant

The follow-up field MUST ask a new `context_chat:context_chat` task whose prompt carries the previous question and
answer (the last exchange only, at most 2,000 characters) before the new question; each answer MUST keep its own
sources. "Continue in Assistant" MUST be shown only when the Assistant app is enabled for the user. When the
Assistant's chat is available (`core:text2text:chat` has a provider), it MUST create a chat session titled with the
first question (`POST /apps/assistant/chat/sessions`), add every question as a `human` message and every answer with
its sources as a Markdown list of links as an `assistant` message (`PUT /apps/assistant/chat/new_message`), and open
`/apps/assistant/?sessionId=<id>`. Without the chat it MUST open
`OCA.Assistant.openAssistantForm({appId: "thematiq", taskType: "context_chat:context_chat", inputs: {prompt}})` with
the last question. If either fails it MUST say "The Assistant could not be opened." and keep the panel's conversation.

#### Scenario: A follow-up in the panel

- GIVEN an answer to "Which of my documents mention the budget?"
- WHEN the user asks "And which of them is the newest?" in the follow-up field
- THEN a second task MUST be scheduled whose prompt contains the first question, the first answer and the follow-up
- AND the panel MUST show both exchanges, each with its own sources

#### Scenario: Continue in the Assistant's chat

- GIVEN two exchanges in the panel and the Assistant's chat available
- WHEN the user activates "Continue in Assistant"
- THEN the browser MUST open `/apps/assistant/?sessionId=<id>` on a session holding the two questions and two answers

#### Scenario: No Assistant app

- GIVEN the Assistant app is disabled for the user
- WHEN an answer is shown
- THEN there MUST be no "Continue in Assistant" button

### Requirement: Feedback on answers

Helpful and Not helpful MUST replace themselves with "Thanks, this helps improve the answers." and count the choice
per month in thematiq's app config (`search_ask_feedback`, counts only: no question, answer, source or user id). The
admin block MUST show those counts.

#### Scenario: Feedback stores a count only

- GIVEN an answer
- WHEN the user activates "Not helpful"
- THEN the month's "not helpful" count MUST rise by one and nothing else about the question MUST be stored

### Requirement: The administrator sees where questions go

The "Search and Ask AI" block MUST name the providers that answer, read from TaskProcessing (the preferred provider of
`core:text2text` and of `context_chat:context_chat`), and say: "Answers are written by <provider> from passages Context
Chat finds in what each person can read. Questions and those passages leave this server only if that provider sends
them elsewhere. Check where <provider> processes data before you turn Ask AI on." It MUST also say that follow-ups in
the Assistant reach people's documents only when a Context Agent provider is installed. Users MUST see the disclaimer
under every answer.

#### Scenario: The statement names the provider

- GIVEN `core:text2text` is handled by a provider named "OpenAI and LocalAI integration"
- WHEN an administrator opens the block
- THEN the statement MUST name "OpenAI and LocalAI integration"

### Requirement: The panel is accessible

The panel MUST meet WCAG 2.2 AA. The field MUST be a combobox (`role="combobox"`, `aria-expanded`, `aria-controls`,
`aria-activedescendant`) over a listbox of the result and suggestion rows; ArrowDown and ArrowUp MUST move through the
rows across groups, Home and End to the first and last, Enter MUST open the active row (or ask, on an Ask row or in Ask
mode); each group MUST be a labelled `group`. The mode switch MUST be a `tablist` with `aria-selected`. Result counts
("5 results in 2 groups", "No exact matches") and answers MUST be announced through one polite live region, "Thinking…"
once, not per poll. Every control MUST have a visible focus ring with 3:1 contrast and text MUST have 4.5:1 contrast
in every shipped token set. Nothing MUST depend on hover or colour alone (the Ask rows carry the sparkle icon and the
words "Ask AI").

#### Scenario: Moving through results with the keyboard

- GIVEN results in two groups
- WHEN the user presses ArrowDown three times and then Enter
- THEN `aria-activedescendant` MUST name the third row and Enter MUST open its link

#### Scenario: A screen reader hears the answer

- GIVEN a screen reader user asked a question
- WHEN the answer arrives
- THEN the live region MUST announce the answer once, and the number of sources

### Requirement: The panel is themed by the token set

`css/header-search.css` MUST use only `--thematiq-search-*` custom properties for colour, border, radius, shadow and
type, each with a default on Nextcloud's own variables, and MUST contain no colour literal. A token set MAY change those
tokens in its own override sheet. The token set audit MUST check the contrast pairs of the panel (row ink on panel,
group ink on panel, Ask accent on its background, link on panel, focus ring on panel).

#### Scenario: No literal colours

- GIVEN `css/header-search.css`
- WHEN its declarations are read
- THEN no colour value MUST be a literal (`#…`, `rgb(…)`, a named colour) outside a `var()` fallback

#### Scenario: A set changes the Ask accent

- GIVEN the `zuiddrecht` set sets `--thematiq-search-ask-accent` to its purple
- WHEN a page renders with that set
- THEN the Ask button, Ask rows and sparkle icons MUST use it

### Requirement: Every string in English and Dutch

Every string the panel and the admin block show MUST come from thematiq's catalogue with a Dutch translation in
`l10n/nl.json` and `l10n/nl.js`, among them: "Search", "Ask AI", "Type to search, or ask AI" ("Typ om te zoeken, of
vraag het AI"), "Press Enter to ask" ("Druk op Enter om te vragen"), "Recent" ("Recent"), "Or ask AI" ("Of vraag het
AI"), "More results" ("Meer resultaten"), "Clear" ("Wissen"), "Remove" ("Verwijderen"), "Ask about your work" ("Vraag
over je werk"), "Thinking…" ("Even denken…"), "Sources" ("Bronnen"), "Helpful" ("Nuttig"), "Not helpful" ("Niet
nuttig"), "Ask a follow-up" ("Stel een vervolgvraag"), "New question" ("Nieuwe vraag"), "Continue in Assistant" ("Verder
in Assistent"), "AI answers can be wrong. Check the sources before you act on them." ("AI-antwoorden kunnen fout zijn.
Controleer de bronnen voordat je er iets mee doet."). Copy MUST use sentence case and no em-dashes.

#### Scenario: A Dutch user

- GIVEN a user whose language is Dutch
- WHEN they open the Ask tab
- THEN it MUST read "Vraag over je werk" and the disclaimer MUST be the Dutch line
