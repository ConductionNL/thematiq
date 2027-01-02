## MODIFIED Requirements

### Requirement: A Component Names The Tokens It Reads
Choosing a component MUST replace the tab's full token list with the tokens that component
reads, each row saying what it paints, grouped under the state of the stage that it paints.
The state is named by its caption on the stage, not by a number: the numbered markers were
removed because the caption and the "paints" text already say the same thing. The full list
MUST remain one click away. While a component is open the editor's
component-variable groups MUST be hidden; the component variables declared on an element its
stage draws MUST be offered instead, in a collapsed "Advanced" group under its own rows.

The listing MUST come from data (`js/playground/components.json`), every token it names MUST
exist in the token registry, and the components MUST between them reach every token the
editor can write. A chip that names a token with no editor row is a chip that offers a
control which does nothing; a token no chip reaches is one an admin can only find by
scrolling.

#### Scenario: Choosing a component filters the editor
- GIVEN the theming panel with a tab open
- WHEN the admin picks a component chip
- THEN the editor MUST list only that component's tokens
- AND each row MUST name what it paints
- AND the rows of one state MUST stay together, in the order the stage draws its states
- AND a control MUST return the full list of the tab's tokens
