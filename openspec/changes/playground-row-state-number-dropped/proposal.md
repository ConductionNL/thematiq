# A filtered token row names what it paints, not a state number

## Why

The component-playground spec says each row of a filtered list carries "its state's number". The instrument has not drawn numbers since the numbered markers were removed: the design (archive `2026-10-09-component-playground`, section 2) records that the stage's caption and the "paints" text already say which state a row belongs to, and that the number was a third spelling of the same fact that also needed a tooltip layer. The spec clause could never pass (found in review of ConductionNL/thematiq#4473).

## What changes

- The requirement and the scenario "Choosing a component filters the editor" no longer ask for a state number. They say the rows are grouped under the state the stage names by caption, in the order the stage draws its states.
- The comment over the chip filter test in `tests/vitest/playgroundInstrument.spec.js` says the clause is gone instead of open.

No code changes. Tracking issue: ConductionNL/thematiq#4476.
