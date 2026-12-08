## MODIFIED Requirements

### Requirement: La Frankendesk is the lasuite set plus a declared delta

The `frankendesk` entry in `token-sets.json` MUST declare `design_system: "lasuite"` and
`extends: "lasuite"`. `css/tokens/frankendesk.css` MUST declare every custom property that
`css/tokens/lasuite.css` declares. Every one that is not a colour, the font family or a border radius MUST have
the parent's value. The colours MUST follow the v2 "tricolore" record (design-system
`screens-src/frankendesk/tokens/frankendesk-v2.css`): primary and link bleu France `#000091`, hover `#1212ff`,
text `#161616`, muted `#666666`, hairline `#dddddd`, the DSFR status colours, focus `#0a76f6`; the manifest's
`theming.primary_color` MUST be `#000091` and `background_color` `#F6F6F6`. Every radius MUST be `0`. The font
stack MUST start with self-hosted Public Sans and MUST NOT name Marianne. The set MUST redirect the lasuite ramp
steps the bundle reads, so the bridge resolves to the same colours.

#### Scenario: The set carries every lasuite token
@e2e exclude Static file check: tests/vitest/frankendeskTokenSet.spec.js reads the files
- GIVEN `css/tokens/lasuite.css` and `css/tokens/frankendesk.css`
- WHEN every custom property of the parent is looked up in the set
- THEN each one MUST be declared there
- AND each one that is not a colour, font family or radius MUST have the parent's value

#### Scenario: The set wears the tricolore
@e2e exclude Static file check: tests/vitest/frankendeskTokenSet.spec.js reads the files
- GIVEN `frankendesk` is the active token set
- WHEN the bundle bridge's colour mappings are resolved with the set loaded after it
- THEN `--lasuite-color-brand-650` and `-550` MUST resolve to `#000091`
- AND each bridge colour the set declares MUST resolve to the set's value, except the dark border

#### Scenario: Public Sans, square corners
@e2e exclude Static file check: tests/vitest/frankendeskTokenSet.spec.js reads the files
- GIVEN `frankendesk` is the active token set
- WHEN `--nldesign-font-family`, `--nldesign-body-font-family` and `--lasuite-font-family` are read
- THEN each MUST start with `'Public Sans'` and none MUST contain `Marianne`
- AND the override file MUST declare the 400, 500 and 700 faces from `css/fonts/`
- AND every `--nldesign-border-radius*` token MUST be `0`
