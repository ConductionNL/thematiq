# kvk-ground-greeting Specification

## Purpose

TBD - created by archiving change kvk-ground-greeting. Update Purpose after archive.

## Requirements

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

### Requirement: The kvk set colours launchpad's greeting heading

While the kvk token set is active, launchpad's title widget in greeting-heading mode SHALL draw its heading in the set's
heading face and heading colour.

#### Scenario: The KCC page in launchpad

- **GIVEN** the kvk token set is active and the KCC page's title widget has `heading: 'greeting'`
- **WHEN** a KCC colleague opens launchpad
- **THEN** the greeting heading is in the heading colour (petrol) and the heading face
