# Delta: first-time-setup

## ADDED Requirements

### Requirement: A set written into app config reaches Nextcloud's theme

While `core_theming_follows_set` is `1`, thematiq SHALL apply the active set to Nextcloud's theme within one background-job interval after the active set changed without a switch (for example written by an example-set install), and SHALL record the set it applied. It SHALL NOT apply anything when the active set equals the recorded one, nor on an instance that never synced while it shows Nextcloud's default.

#### Scenario: an example set writes the token set

- **GIVEN** `core_theming_follows_set` is `1` and Nextcloud's theme was never synced
- **WHEN** an example-set install writes `token_set` = `zuiddrecht` as app config and cron runs
- **THEN** Nextcloud's primary colour, logo and background are those of `zuiddrecht`, and a second cron run changes nothing
- @e2e exclude {needs cron; covered by CoreThemingCatchUpTest}
