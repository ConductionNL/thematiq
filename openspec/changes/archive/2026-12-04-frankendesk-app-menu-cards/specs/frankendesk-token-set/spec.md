## ADDED Requirements

### Requirement: La Frankendesk apps menu follows the AppMenu board
With the `frankendesk` set active, the workplace apps menu MUST draw every app as a card: a 1px hairline, 4px
corners, 14px 10px 12px inside, a 44px icon ground with a 26px outline glyph over the name (15px medium) and the
purpose line (12px muted), centred, the cards 8px apart in a 760px panel with 4px corners. The open app MUST be
light violet under a violet edge with a white icon ground. The external systems MUST sit under a 2px dashed seam.
The rules MUST be in `css/token-overrides/frankendesk.css` and the glyphs in the set's `app_menu.app_icons`.

#### Scenario: Apps are cards
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the app tile rules are read
- THEN a tile MUST be a column with 14px 10px 12px padding, a 1px line, 4px corners and a 44px icon ground

#### Scenario: Every app has its board glyph
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads token-sets.json
- GIVEN the frankendesk set's `app_menu`
- WHEN its groups are read
- THEN every app id MUST have an `app_icons` entry with stroke 1.6

#### Scenario: The bell glyph is in the text colour
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js reads the sheet
- GIVEN `css/token-overrides/frankendesk.css`
- WHEN the bell icon rule is read
- THEN its colour MUST be the set's text token

#### Scenario: Other sets keep their menu
@e2e exclude Static file check: the rules are only in the frankendesk override file and set entry
- GIVEN any set other than `frankendesk`
- WHEN the apps menu opens
- THEN its panel, tiles and bell MUST look as before
