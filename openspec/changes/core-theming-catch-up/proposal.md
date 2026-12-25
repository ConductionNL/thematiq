# Proposal: core-theming-catch-up

## Why
OpenRegister's example sets (change `example-sets-from-config` in openregister) set an app's configuration as data, so a demo tenant gets its house style without `occ`. thematiq's `zuiddrecht` fragment writes `token_set` and `core_theming_follows_set` as app config. Nextcloud's own theme (colour, logo, background) follows the set only through `switchTo()` (the settings page, `occ thematiq:theme:set --sync-core`, a planned switch), so a set written as app config leaves Nextcloud's theme behind.

## What changes
- thematiq records the set it last applied to Nextcloud's theme (`core_theming_synced_set`).
- A background job (every five minutes) applies the active set to Nextcloud's theme when it follows the set and the active set differs from the recorded one. One implementation: the job calls the same `CoreThemingFollow::apply()` the switch uses.
- A fresh instance that never synced and still shows Nextcloud's default is left alone.

## Impact
- `lib/Service/CoreThemingFollow.php`, `lib/Service/ActiveTokenSetService.php`, `lib/BackgroundJob/CoreThemingCatchUpJob.php`, `appinfo/info.xml`.
- No new route, no change to the settings page.
