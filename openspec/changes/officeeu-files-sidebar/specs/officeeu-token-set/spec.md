## ADDED Requirements

### Requirement: The officeeu set draws the Files navigation of its board

The officeeu set MUST leave the Tags view and the folder tree out of the Files
navigation, and MUST leave every other Files view in place.

#### Scenario: Files on the officeeu set

- **GIVEN** the officeeu set is active and a user opens Files
- **THEN** the navigation shows no Markering and no Mapboom entry
- **AND** Alle bestanden, Recent, Favorieten and the shared views stay

### Requirement: The officeeu set draws no recommendations strip above the file list

The officeeu set MUST hide the recommendations strip that the recommendations
app registers above the file list, and MUST leave every other list header and
the content bar (breadcrumb, filters, sort, view toggle) in place.

#### Scenario: Files with the recommendations app enabled

- **GIVEN** the officeeu set is active, the recommendations app is enabled and a user opens Files
- **THEN** no recommended files strip shows above the file list
- **AND** the breadcrumb, the filter chips, sort and the view toggle stay
