## ADDED Requirements

### Requirement: The KVK Navigation Column Follows kvk/Sidebar
With the kvk set, the app navigation MUST draw its column as board kvk/Sidebar: 20px top and 14px
side padding, 42px square entries 10px in from the column, and every count orange with dark figures.

#### Scenario: Dossiq's work queue
- GIVEN the kvk set and Dossiq's navigation in nextcloud-vue's board look
- WHEN the work queue is drawn at 1440px
- THEN the create button MUST start 14px from the column's edge and 20px from its top
- AND "Mijn werk" and "Werkvoorraad" MUST show their counts on the set's badge colour
