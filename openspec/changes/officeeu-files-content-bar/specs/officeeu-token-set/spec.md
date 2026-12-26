## ADDED Requirements

### Requirement: The officeeu set draws the Files content bar controls of its board

The officeeu set MUST draw the Files filter buttons and the list/grid toggle as
36px outlined controls with 8px corners, MUST draw the list/grid toggle as a
bare icon button without an edge (as the officeeu FilesTable board draws it),
and MUST leave the mark of a chosen filter to the chip Nextcloud draws under
the bar.

#### Scenario: Files filters on the officeeu set

- **GIVEN** the officeeu set is active and a user opens Files
- **THEN** the Type, Gewijzigd, Labels and Mensen filters are 36px high and show a 1px edge and 8px corners
- **AND** the view toggle is a bare icon button with 8px corners and no edge
- **AND** a filter with a choice made shows no tint on its button, the chip under the bar marks the choice
