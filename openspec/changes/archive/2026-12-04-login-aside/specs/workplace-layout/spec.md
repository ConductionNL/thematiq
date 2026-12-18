## ADDED Requirements

### Requirement: A Login Block May Carry An Aside Drawn Beside The Form
A token set's `login` block (or the administrator's override) MAY carry `aside` with `figures` (a
list of `{label, value, caption}`) and `feature` (`{eyebrow, title, text}`). With an aside, the light
workplace MUST draw the login page in two columns from 1024px wide: the form in a start-aligned
column without a card, the aside filling the rest of the window. Below 1024px the aside MUST NOT be
drawn. Every value MUST be written as text.

#### Scenario: The aside resolves in the page's language
- GIVEN a `login` block with two figures, one without a value, and a feature with a title
- WHEN the copy is resolved for `en`
- THEN `aside.figures` MUST hold only the figure with a value, in English
- AND `aside.feature` MUST hold the English title

#### Scenario: The page is drawn in two columns
- GIVEN the resolved copy has an aside
- WHEN the login page loads with the light workplace
- THEN an `aside.thematiq-login-aside` MUST be the last child of the body, drawn once
- AND the body MUST carry `data-thematiq-login-aside`

#### Scenario: No aside, no change
- GIVEN the resolved copy has no aside, or one with neither a figure value nor a feature title
- WHEN the login page loads
- THEN no aside MUST be drawn and the body MUST NOT carry `data-thematiq-login-aside`
