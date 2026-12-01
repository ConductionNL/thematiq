## ADDED Requirements

### Requirement: The kvk set draws a ground greeting as its board's heading

While the kvk token set is active, a header widget in the ground look that is not in greeting-line mode SHALL draw its
title at 40px in the set's heading face and heading colour, and its date line at 15px in the muted text colour. No other
set SHALL change.

#### Scenario: A KCC colleague's start page

- **GIVEN** the kvk token set is active
- **WHEN** a page opens with a ground header that greets the reader
- **THEN** the greeting is a 40px heading in the heading colour, with the date line above it at 15px

#### Scenario: Zuiddrecht keeps its greeting

- **GIVEN** the zuiddrecht token set is active
- **WHEN** a ground header renders
- **THEN** its title stays 32px
