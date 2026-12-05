## ADDED Requirements

### Requirement: The kvk set draws every card, panel and tab panel square

While the kvk token set is active, every card, panel, container and tab panel of the Conduction apps and of Nextcloud's
own container surfaces SHALL have radius 0. Buttons, fields and selects SHALL keep the set's 4px control radius and
dialogs SHALL keep 8px. No other set SHALL change.

#### Scenario: The case page

- **GIVEN** the kvk token set is active
- **WHEN** Sanne opens a case in Dossiq
- **THEN** the "Wat nu?" card, the tab panel under Overzicht and the card "Adres in de BAG" have square corners
- **AND** the buttons on the page keep 4px corners

#### Scenario: A dialog keeps its corners

- **GIVEN** the kvk token set is active
- **WHEN** a dialog opens from the case page
- **THEN** its frame has 8px corners

#### Scenario: Zuiddrecht keeps its corners

- **GIVEN** the zuiddrecht token set is active
- **WHEN** a case page renders
- **THEN** its cards keep the radius they had
