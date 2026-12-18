## ADDED Requirements

### Requirement: The page watermark is not hidden by a ground inside the content panel
While the page watermark is on, a set MAY draw the same mark on an opaque ground inside the content panel, reading
`--thematiq-page-watermark-display`, which the page watermark sheet sets to `flex` and which is unset otherwise. The kvk
set MUST draw it on a launchpad dashboard region with a look background, over that ground and under the cards.

#### Scenario: the KCC page in the kvk set
- GIVEN the kvk set with page_watermark on and the KCC dashboard with look background #efefef
- WHEN it is drawn at 1440 by 1280
- THEN the KVK wordmark shows at 6% bottom right over the grey ground, cropped by the window's edge, and the cards keep
  their white background over it

#### Scenario: page watermark off
- GIVEN the kvk set with page_watermark switched off by an administrator
- WHEN the KCC dashboard is drawn
- THEN no watermark is drawn

#### Scenario: another set
- GIVEN the zuiddrecht set
- WHEN any page is drawn
- THEN nothing changes: the variable is not read by its sheets
