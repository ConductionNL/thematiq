## ADDED Requirements

### Requirement: The set draws navigation entries and captions as board Sidebar
The `frankendesk` override layer MUST place a navigation entry's words 44px in (12px inset, 20px
icon, 12px gap), MUST draw the current entry in 700 with a 2px rail in the link colour at its start
and MUST draw group captions in 700. Other sets MUST NOT change.

#### Scenario: The current entry
- GIVEN the frankendesk demo with the frankendesk set
- WHEN Dossiq renders with "Mijn zaken" current
- THEN its words MUST be 700, 44px from the entry's start
- AND a 2px rail in the link colour MUST run along its start

#### Scenario: A group caption
- GIVEN a navigation caption such as "Relaties"
- THEN it MUST be 12px uppercase in 700

### Requirement: The set draws navigation counts and the settings foldout as board Sidebar
The `frankendesk` override layer MUST draw a navigation count of the board look
(`.cn-app-nav__count`, not an attention count) on the chip grey in 500, and MUST draw the
settings foldout button (`[data-testid='cn-nav-settings']`) as a navigation entry: 14px in from
the panel's sides, 40px, a 20px filled cog 12px in, words 44px in, 15px regular in the text
colour. Other sets MUST NOT change.

#### Scenario: A count
- GIVEN the frankendesk demo with the frankendesk set
- WHEN "Mijn zaken" shows a count
- THEN the count MUST be 22px high on #e5e5e5, 12px in 500

#### Scenario: The settings foldout
- GIVEN the navigation foot shows "Instellingen"
- THEN its words MUST be 15px 400 in the text colour, 44px from the row's start
- AND its icon MUST be the 20px filled cog in the text colour
- AND the foldout container itself MUST start 14px from the panel's start and end 14px before its
  end (a margin, so the container is the entry), its words 44px from the container's start
