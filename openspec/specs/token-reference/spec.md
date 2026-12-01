# token-reference Specification

## Purpose
Every house style has a generated, current reference of its tokens, on the docs site and in the app. Created by archiving change catalogue-token-reference-pages.

## Requirements
### Requirement: The docs site has a reference page per shipped set

The documentation site MUST carry one generated page per shipped token set, listing every token the set declares or inherits with its value, a swatch and the value as text for colours, what the token paints, and whether the value comes from the set or from the defaults layer. The pages MUST be generated from the token files, and the test suite MUST fail when a committed page differs from what the generator produces.

#### Scenario: A supplier looks up the Amsterdam tokens

@e2e exclude a docs-site page, not the app under test; proven by tests/Unit/TokenReferenceDocsTest.php::testTheAmsterdamPageListsThePrimaryColour and tests/Unit/Service/TokenReferenceServiceTest.php::testMarkdownMarksDeclaredAndDefaultTokensAndWhatTheyPaint

- GIVEN the documentation site built from `development`
- WHEN a supplier opens the reference page for `amsterdam`
- THEN they MUST see `--nldesign-color-primary` with its value and what it paints
- AND tokens the set does not declare MUST be marked as coming from the defaults layer

#### Scenario: A token change without a regenerated page fails the build

@e2e exclude a unit-suite property; proven by tests/Unit/TokenReferenceDocsTest.php::testTheCommittedPagesAreCurrent

- GIVEN a developer changes a value in `css/tokens/amsterdam.css`
- WHEN the unit suite runs without regenerating the reference
- THEN the suite MUST fail and name the command that regenerates the pages

### Requirement: Signed-in users read the reference of any available set

`GET /api/token-sets/{id}/reference?format=md|html` MUST return the reference of any available token set, custom sets included, to any signed-in user, and MUST NOT be reachable without a session. An unknown id MUST answer 404. Settings > Administration > Theming MUST link to the reference of each set and offer it as a download.

#### Scenario: A supplier's developer opens the reference of a custom set

@e2e exclude needs a custom set and a second, non-admin account on the shared CI instance; proven by tests/Unit/Controller/TokenReferenceControllerTest.php::testTheHtmlReferenceOfACustomSet and ::testSignedInOnlyNeverPublic

- GIVEN a custom set `custom-gemeente-x` and a signed-in developer account that is not an administrator
- WHEN the developer requests `GET /apps/thematiq/api/token-sets/custom-gemeente-x/reference?format=html`
- THEN the response MUST be the reference page of that set

#### Scenario: The reference is not public

@e2e exclude an HTTP status for a request without a session, not DOM; proven by tests/Unit/Controller/TokenReferenceControllerTest.php::testSignedInOnlyNeverPublic

- GIVEN no session
- WHEN a request is made to `GET /apps/thematiq/api/token-sets/amsterdam/reference`
- THEN the response MUST NOT contain the reference

#### Scenario: An administrator downloads a reference for a supplier

@e2e exclude a file download, not DOM; proven by tests/Unit/Controller/TokenReferenceControllerTest.php::testTheMarkdownDownload and tests/vitest/admin-token-reference.spec.js 'links each custom set to its reference and its download'

- GIVEN an administrator on Settings > Administration > Theming
- WHEN they choose "download reference" next to `custom-gemeente-x`
- THEN the browser MUST download a Markdown file listing that set's tokens

### Requirement: The reference does not rely on colour alone

Every colour row MUST show the value as text next to its swatch, and the HTML reference MUST meet WCAG 2.1 AA.
The Markdown the app serves MUST NOT embed swatch images: it is a file read as text, where each swatch is a long
data URL, so its colour rows carry the value as text alone. The docs-site pages keep their swatches.

#### Scenario: The downloaded Markdown reads as text

@e2e exclude a file download, not DOM; proven by tests/Unit/Controller/TokenReferenceControllerTest.php::testTheMarkdownDownloadCarriesNoSwatchImages

- GIVEN an administrator downloads the Markdown reference of a set
- WHEN they open the file as text
- THEN each colour row MUST show the value as text
- AND the file MUST NOT contain a `data:` swatch image

#### Scenario: A colour-blind reader reads the palette

@e2e exclude proven by tests/Unit/Service/TokenReferenceServiceTest.php::testAColourRowHasASwatchAndTheValueAsText and ::testHtmlIsAnAccessiblePage

- GIVEN the HTML reference of any set
- WHEN a reader who cannot tell the swatches apart reads the colour rows
- THEN each row MUST show the colour value as text

### Requirement: A Reference Page Carries The Set's Notes
When `docs/reference/token-set-notes/<id>.md` exists for a set, its Markdown reference page MUST
include that file's content, trimmed, after the summary lines and before the first table. A set
without the file MUST get the page it had before. The notes are hand-written and MUST survive a
regeneration of the page.

#### Scenario: A set with notes
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/TokenReferenceServiceTest.php
- GIVEN a set `voorbeeld` and `docs/reference/token-set-notes/voorbeeld.md`
- WHEN its Markdown reference is rendered
- THEN the notes MUST appear between the contrast line and the first `## ` table heading

#### Scenario: A set without notes
@e2e exclude Pure service logic: PHPUnit tests/Unit/Service/TokenReferenceServiceTest.php
- GIVEN a set without a notes file
- WHEN its Markdown reference is rendered
- THEN the page MUST be the summary followed by the tables, as before
