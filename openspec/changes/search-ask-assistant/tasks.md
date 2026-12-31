# Tasks: search-ask-assistant

Each group is one story, in build order. Screens of Gina's boards are in `screens/`.

## 1. Spike: Context Chat sources and the Assistant hand-off on Nextcloud 35
- [ ] 1.1 On a local Nextcloud 35 install AppAPI, Context Chat, its backend ExApp, the Assistant and a `core:text2text` and `core:text2text:chat` provider (llm2 or integration_openai against a local model); index a few files
- [ ] 1.2 Schedule `context_chat:context_chat` over OCS as a user; record the task JSON, the `sources` strings and the time to answer
- [ ] 1.3 Check that a file shared only with user A never appears in user B's sources
- [ ] 1.4 Create a chat session, add a `human` and an `assistant` message, open `/apps/assistant/?sessionId=<id>`; record whether both show and whether the next turn answers
- [ ] 1.5 Check what `tasktypes` and `schedule` answer with Context Chat disabled, with no provider, and for a guest
- [ ] 1.6 Write the findings into this change's design.md (Nextcloud facts) and amend the spec if anything differs

## 2. Availability and the admin block
- [x] 2.1 `HeaderSearchService`: `enabled`, `askAvailable`, `assistantEnabled`, `chatAvailable`, suggestions, placeholder; fails closed for Ask
- [x] 2.2 App config keys `header_search`, `header_search_ask`, `header_search_suggestions` (en, nl) with lexicon defaults
- [x] 2.3 "Search and Ask AI" block on the Theming page: two switches, the disabled reason, suggestions, provider statement
- [x] 2.4 Load `js/header-search.js` and `css/header-search.css` as a layer of `CssInjectionService::inject()` only when enabled
- [x] 2.5 PHPUnit for the service and the settings save; vitest for the block; Dutch strings

## 3. The panel shell in the top bar
- [x] 3.1 Hide `.unified-search-menu`, draw the field (combobox) with the placeholder words and the Ask AI button when available
- [x] 3.2 Panel open on focus, close on Escape and outside click, tablist, hint, Esc chip, width rules, narrow screens
- [x] 3.3 Ctrl+K and Ctrl+F with Nextcloud's guards
- [x] 3.4 Show Nextcloud's field again when mounting fails
- [ ] 3.5 `css/header-search.css` on `--thematiq-search-*` tokens with Nextcloud defaults; the `zuiddrecht` set's accent
- [ ] 3.6 vitest and one Playwright check (panel on, off, failing)

## 4. Search mode: grouped results
- [x] 4.1 Providers list, parallel searches with `limit=4`, debounce, abort
- [x] 4.2 Groups in provider order, rows with icon, title, subline, link; skeletons
- [ ] 4.3 "More results" per group with the cursor
- [ ] 4.4 "Ask AI: …" row when Ask is available; empty and error states
- [ ] 4.5 vitest with stubbed OCS answers; Playwright on :8080 with real providers

## 5. Recent items
- [ ] 5.1 Preference key `search_recent` in the preferences contract (JSON, at most 8, fields as specified)
- [ ] 5.2 Record opened results; Recent list, Remove, Clear
- [ ] 5.3 PHPUnit for the key (own user only); vitest for the list

## 6. Ask mode: suggestions and answers with sources
- [ ] 6.1 Suggestions view; a suggestion asks
- [ ] 6.2 Schedule, poll with backoff, cancel on close, three minute limit with the Assistant link
- [ ] 6.3 Answer as escaped text with bold and paragraphs; sources parsed and numbered as chips
- [ ] 6.4 429, 412, FAILED and UNKNOWN messages
- [ ] 6.5 vitest with stubbed TaskProcessing answers (including the markup case); Playwright on an instance with Context Chat when CI has one, else documented manual check

## 7. Follow-ups and Continue in Assistant
- [ ] 7.1 Follow-up prompt with the last exchange (2,000 characters at most)
- [ ] 7.2 "Continue in Assistant": session, messages, open by `sessionId`; fallback to `openAssistantForm`; error message
- [ ] 7.3 vitest for both paths

## 8. Feedback and the provider statement
- [ ] 8.1 Helpful / Not helpful counted per month in `search_ask_feedback`; counts in the admin block
- [ ] 8.2 Provider names from TaskProcessing in the statement; the Context Agent note
- [ ] 8.3 PHPUnit and vitest

## 9. Keyboard and screen reader
- [ ] 9.1 Listbox rows across groups, ArrowUp/Down, Home/End, Enter, `aria-activedescendant`
- [ ] 9.2 One polite live region for counts and answers
- [ ] 9.3 Panel contrast pairs in the token set audit for every shipped set
- [ ] 9.4 axe check in Playwright on the open panel in both modes
