## ADDED Requirements

### Requirement: La Frankendesk draws the Europe open source illustration on its page ground
The `frankendesk` entry in `token-sets.json` MUST switch the `page_watermark` layout option on, and
`css/token-overrides/frankendesk.css` MUST name `img/illustrations/europe_opensource-tone.svg` as
`--thematiq-page-watermark-image` in the light scheme and `europe_opensource-tone-dark.svg` in both dark
scopes, with a box that shows the whole picture inside the window (`right bottom`, insets of 24px) and an
opacity under which the ink keeps 7:1 on the ground. The picture MUST be MijnBureau's own, kept as the
published PNG next to the vectors, and `img/illustrations/SOURCE.md`, `REUSE.toml`, the set's description
and the docs MUST credit it as "Illustration: MijnBureau (Ministerie van BZK), EUPL-1.2".

#### Scenario: The set switches the watermark on and names the picture
@e2e exclude Static file check: tests/vitest/frankendeskWorkplace.spec.js and layoutOptions.spec.js read the manifest
- GIVEN `token-sets.json` and `css/token-overrides/frankendesk.css`
- WHEN the `frankendesk` layout block and the override's custom properties are read
- THEN `page_watermark` MUST be `"1"` and the light and dark scopes MUST name the two tone variants

#### Scenario: Other sets draw no mark
@e2e exclude Static file check: the option is only in the frankendesk and kvk entries
- GIVEN any set other than `frankendesk` and `kvk`
- WHEN a signed-in page loads
- THEN `css/page-watermark.css` MUST NOT load and nothing MUST be drawn behind the content

#### Scenario: The credit travels with the picture
@e2e exclude Static file check
- GIVEN `img/illustrations/SOURCE.md` and `REUSE.toml`
- WHEN the illustration files are looked up
- THEN both MUST name MijnBureau (Ministerie van BZK) and EUPL-1.2 as their holder and licence
