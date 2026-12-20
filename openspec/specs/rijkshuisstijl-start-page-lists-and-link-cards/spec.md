# rijkshuisstijl-start-page-lists-and-link-cards Specification

## Purpose
TBD - created by archiving change rijkshuisstijl-start-page-lists-and-link-cards. Update Purpose after archive.

## Requirements

### Requirement: The set draws the start page's lists, link cards and news cards as the source
The `rijkshuisstijl` override layer MUST rule every row of the start page's attention and agenda
lists on its top, write the quick link and text-card labels 16px semibold, frame the news cards with
one hairline and a square category label, and title the team strip 16px, as board
`rijkshuisstijl/LpToday`. Other sets MUST NOT change.

#### Scenario: Lists, link cards and news cards
@e2e exclude covered by tests/vitest/rijkshuisstijlTokenSet.spec.js::rules the start page lists, writes the link card labels 16px and frames the news cards with one hairline (vitest)
- GIVEN the set's override layer
- THEN every `.attention-widget--list .attention-widget__item` and every
  `.calendar-widget__agenda--list .calendar-widget__agenda-row` MUST have a 1px cool-grey 300 top border
- AND the tile and text-card `.cn-links-widget__label` MUST be 16px with weight 600
- AND `.announcements-widget__card` MUST have a 1px bottom border and its chip radius 0
- AND the wrapper title of a `.cn-people-widget--avatars` card MUST be 16px
- AND none of the rules MUST write a colour literal
