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

#### Scenario: The case page, second pass (6 Dec 2026)

- **GIVEN** the kvk token set is active
- **WHEN** Sanne opens case HR-2026-0412 on its Overzicht tab
- **THEN** the tabs Overzicht, Bestanden, Taken and Historie have square corners
- **AND** the overview cards "Adres in de BAG" and "Andere inschrijvingen op dit adres" have square corners
- **AND** the Termijn card's actions Verdagen and Termijn opschorten are 4px buttons, not pills
- **AND** the tab count badges and the "Bestaat" pill stay round, as the boards draw them

#### Scenario: A dialog keeps its corners

- **GIVEN** the kvk token set is active
- **WHEN** a dialog opens from the case page
- **THEN** its frame has 8px corners

#### Scenario: Zuiddrecht keeps its corners

- **GIVEN** the zuiddrecht token set is active
- **WHEN** a case page renders
- **THEN** its cards keep the radius they had
