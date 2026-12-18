## ADDED Requirements

### Requirement: The baarn set puts a card's own title icon 8px before the title
The baarn set MUST lay out a launchpad card header that starts with a title icon with an 8px gap between the icon and the
title, and no extra margin on the icon.

#### Scenario: The Today page's birthdays card
- GIVEN the baarn set and a launchpad card with `content.titleIcon`
- WHEN the card renders
- THEN the title starts 8px after the 18px icon
- AND a card without a title icon keeps the header's gap
