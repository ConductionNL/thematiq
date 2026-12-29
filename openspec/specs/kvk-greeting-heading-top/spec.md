# kvk-greeting-heading-top Specification

## Purpose

TBD - created by archiving change kvk-greeting-heading-top. Update Purpose after archive.

## Requirements

### Requirement: The kvk greeting heading sits at the board's height
In the kvk set, launchpad's title widget in greeting-heading mode without figures MUST draw its text 10px lower than
the centred default, so the greeting starts where board kvk/Dashboard draws it.

#### Scenario: the KCC start page
@e2e exclude covered in part by tests/vitest/kvkGreetingHeadingTop.spec.js::adds 20px on top of the centred block, 10px lower than the default and ::applies to the heading mode without figures only (vitest: the kvk override lowers the greeting heading in heading mode). Not asserted: the 139px text top on the seeded kcc page, which needs a browser and the kvk-boards seed.
- GIVEN the kvk set and the kvk-boards seed's kcc page
- WHEN esmee.vos opens her start page at 1440px
- THEN the greeting heading's text top is 139px from the top of the page

#### Scenario: a band with figures
@e2e exclude covered by tests/vitest/kvkWidgetCards.spec.js::opens the greeting heading 10px lower in its cell, not a band with figures (vitest)
- GIVEN a title widget with figures (kvk/LpStart)
- THEN its position is unchanged
