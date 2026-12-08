## ADDED Requirements

### Requirement: The KVK Set Draws The Apps Menu As Cards
With the KVK set active the apps menu MUST be a 760px panel with 8px corners; every app MUST be a card with a 1px
subtle border and 8px corners showing the icon (in the set's highlight colour) over the name over its purpose line;
the open app MUST show the primary's light tint and a petrol border; an external system's icon MUST be petrol. Folded
cards MUST stay hidden. The rules MUST live in the set's override file, so other sets keep their menu.

#### Scenario: Cards from set tokens
@e2e exclude Static file check: tests/vitest/kvkAppMenu.spec.js reads the sheet
- GIVEN `css/token-overrides/kvk.css`
- WHEN it is read
- THEN the entry rule MUST set a column layout, a 1px `--kvk-basis-color-default-border-subtle` border and 8px corners
- AND the folded entry rule MUST set `display: none !important`
- AND `css/app-menu.css` MUST still set the 720px panel and name no kvk token
