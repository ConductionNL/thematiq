# kvk-title-icon-gap Specification

## Purpose

TBD - created by archiving change kvk-title-icon-gap. Update Purpose after archive.

## Requirements

### Requirement: The kvk title icon tile sits 10px before the card title
In the kvk set a card whose header starts with a left title icon MUST place the title 10px after the 32px tile,
whatever gap the card's chrome gives its header row.

#### Scenario: a launchpad card with a title icon (Nextcloud dashboard chrome)
- GIVEN the kvk set is active and a launchpad card carries `content.titleIcon`
- WHEN the card renders with `chrome="nc-dashboard"`
- THEN the title starts 65px from the card's left edge (1px border, 22px padding, 32px tile, 10px gap)

#### Scenario: a card without a title icon
- GIVEN the kvk set is active and a card has no title icon
- THEN its header row keeps the chrome's own gap
