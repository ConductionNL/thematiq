## ADDED Requirements

### Requirement: The selected navigation entry can be drawn as a rail
The `navigation_active_style` option SHALL accept `rail`. While it resolves to `rail`, thematiq SHALL load
`css/navigation-active-rail.css`, which draws the selected entry on the primary's light tint with an inset 2px rail in
the primary on its leading edge, square corners and a bold label in the primary, from tokens only. The default SHALL
stay `default`.

#### Scenario: a set names the rail
- GIVEN the active token set's layout names `navigation_active_style: rail`
- AND the administrator left the choice to the theme
- WHEN a signed-in page loads
- THEN `navigation-active-rail.css` is linked and `navigation-active-soft.css` is not

#### Scenario: no set names it
- GIVEN a set whose layout names no active style
- WHEN a signed-in page loads
- THEN neither the soft nor the rail sheet is linked
