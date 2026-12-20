## ADDED Requirements

### Requirement: The officeeu set draws no recommendations strip in Files

The officeeu set MUST leave the recommendations strip out of the Files list,
and MUST leave every other Files list header in place.

#### Scenario: Files on the officeeu set with the recommendations app enabled
@e2e exclude covered by tests/vitest/officeeuTokenSet.spec.js::leaves out the recommendations strip above the Files list, no other list header (vitest)

- **GIVEN** the officeeu set is active, the recommendations app is enabled and a user opens Files
- **THEN** no strip of recommended files shows above the rows
- **AND** the breadcrumb, the filters and the rows stay
