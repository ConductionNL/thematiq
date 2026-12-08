# kvk-look-ground-full-width Specification

## Purpose

TBD - created by archiving change kvk-look-ground-full-width. Update Purpose after archive.

## Requirements

### Requirement: The kvk set carries a dashboard's look ground to the window's sides
With the kvk set active, a launchpad dashboard region that carries `--launchpad-look-background` MUST be painted in
that colour across the full window width behind its cards. A region without the variable MUST keep today's ground.

#### Scenario: the KCC page at 1440px
- GIVEN the kvk set and the kvk KCC page with look background #efefef
- WHEN it is drawn at 1440px
- THEN the page is #efefef from x 0 to x 1440, as board kvk/Dashboard, without a horizontal scrollbar

#### Scenario: a page without a look
- GIVEN the kvk set and the registratie start page, which has no look background
- WHEN it is drawn
- THEN its sides are as before
