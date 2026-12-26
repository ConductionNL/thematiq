## ADDED Requirements

### Requirement: The officeeu set draws the Files navigation of its board

The officeeu set MUST leave the Tags view and the folder tree out of the Files
navigation, and MUST leave every other Files view in place.

#### Scenario: Files on the officeeu set
@e2e exclude covered by tests/vitest/officeeuTokenSet.spec.js::leaves out the Files views the board does not draw: Tags and the folder tree, nothing else (vitest)

- **GIVEN** the officeeu set is active and a user opens Files
- **THEN** the navigation shows no Markering and no Mapboom entry
- **AND** Alle bestanden, Recent, Favorieten and the shared views stay
