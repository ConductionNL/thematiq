## ADDED Requirements

### Requirement: A Line Icon In The Create Menu Stays A Line
A create menu icon drawn as a stroke (the plus, an entry with a `stroke`) MUST carry the class
`thematiq-icon-line`, and a set that draws outlined entries MUST render them unfilled, whatever the
design system's header rules paint on header icons.

#### Scenario: An outlined envelope
- GIVEN the kvk set and the entry "Nieuwe e-mail" with a stroked envelope path
- WHEN the create menu is opened on a Dossiq page
- THEN the envelope MUST render as an outline (computed `fill: none`), not a solid block

#### Scenario: A filled icon
- GIVEN an entry without a stroke
- WHEN the create menu is opened
- THEN its icon MUST stay filled in the icon colour

### Requirement: The KVK Create Menu Draws As Its Board
The kvk set MUST draw the create button's plus white on the magenta square, the menu entries in
the body ink (#343434) with petrol icons, and the menu 3px over the bar's lower edge.

#### Scenario: The open menu at 1440px
- GIVEN the kvk set on /apps/dossiq/cases
- WHEN the create button is clicked
- THEN compdiff kvk-CreateMenu MUST report no colour flag on the button or the entries and no spacing flag on the menu
