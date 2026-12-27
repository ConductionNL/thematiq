# primary-light-text-step Specification

## Purpose
New token `--nldesign-color-primary-light-text`, defaulting to the primary. Created by change `primary-light-text-step` (archived 2026-10-30 under `openspec/changes/archive/`). Requirements: Text on the light primary reaches 4.5:1.

## Requirements

### Requirement: Text on the light primary reaches 4.5:1

Under the nldesign system, text on the light primary band and its hover (`--color-primary-element-light-text`,
`--color-primary-light-text`) SHALL be `--nldesign-color-primary-light-text`, at least 4.5:1 against
`--nldesign-color-primary-light` and `--nldesign-color-primary-light-hover`. A set whose primary reaches that SHALL keep
the primary; otherwise the step SHALL be a deeper shade of the primary's hue.

#### Scenario: The board's save-view button under Zuiddrecht
@e2e exclude covered in part by tests/vitest/zuiddrechtTokenSet.spec.js::draws the save-view text in the primary-light step, 7:1 on the light primary and its hover (vitest: the step's value and its contrast on both light primary grounds); the button drawn on the board has no test

- **GIVEN** the Zuiddrecht set and the board look
- **THEN** "Weergave opslaan" is #234A78 on #DCE6F2, 7.17:1

#### Scenario: A set whose primary already passes
@e2e exclude covered by tests/Unit/Service/TokenSetConverterContrastRepairTest.php::testAPassingPrimaryWritesNoLightTextStep (phpunit)

- **GIVEN** a set whose primary is at least 4.5:1 on its light primary and its hover
- **THEN** the set declares no light-text step and the text is the primary
