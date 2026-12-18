# Delta: apps-menu-pins

## ADDED Requirements

### Requirement: A link tile can be pinned
A pinned key that is neither a navigation entry nor an external app MUST be drawn as a pin when the menu's groups
hold an app with that id and a local `href` that passes the link-tile address rule.

#### Scenario: Docs pinned as a link tile
- GIVEN the menu groups hold `{id: "docs", title: "Docs", href: "/docs/"}` and the person's pins hold `docs`
- WHEN the top bar is drawn
- THEN a pin named Docs leads to `/docs/`

#### Scenario: A grouped app with a remote address is not pinned
- GIVEN the menu groups hold `{id: "nowhere", href: "https://example.org/"}` and the pins hold `nowhere`
- WHEN the top bar is drawn
- THEN no pin is drawn for `nowhere`

### Requirement: A set may leave the open app's pin unmarked
When the pin row's computed `--thematiq-pin-current` is `none`, no pin MUST carry `aria-current`. Without it the
open app's pin MUST keep `aria-current="page"`.

#### Scenario: frankendesk on Dossiq's case list
- GIVEN the frankendesk set and Dossiq pinned
- WHEN the person opens /apps/dossiq/cases
- THEN the Dossiq pin is drawn like the other pins, without `aria-current`

#### Scenario: another set
- GIVEN a set that does not set the property
- WHEN the person opens a pinned app
- THEN that app's pin carries `aria-current="page"`
