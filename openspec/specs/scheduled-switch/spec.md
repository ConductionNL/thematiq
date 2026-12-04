# scheduled-switch Specification

## Purpose
An administrator plans a token set switch for a date, optionally with an end date, and the app applies it on time. Created by archiving change apply-scheduled-theme-switch.

## Requirements
### Requirement: An administrator plans a switch

Settings > Administration > Theming MUST let an administrator plan a switch to any available token set at a start date and time, with an optional end date and time. The app MUST refuse a planned switch whose token set does not exist, whose start lies before the current minute, whose end is not after its start or has passed, or whose window overlaps another planned switch, and MUST say why: at the field the reason is about (`aria-invalid` and the message under the field), or at the form for an overlap, and never as a code, nor a known token set by its id.

#### Scenario: An administrator plans a campaign look

@e2e exclude writes a planned switch into the shared CI instance that the other e2e specs read; proven by tests/Unit/Service/ScheduledSwitchServiceTest.php::testPlanningStoresTheSwitchAndChangesNothingYet and tests/vitest/admin-scheduled-switches.spec.js 'plans a switch with the local times sent as UTC'

- GIVEN an administrator on Settings > Administration > Theming with `rijkshuisstijl` active
- WHEN they plan a switch to `koningsdag-oranje` from 26 April 18:00 to 28 April 08:00 and save
- THEN the "Planned switches" list MUST show the switch with both times in their own time zone
- AND the active token set MUST still be `rijkshuisstijl`

#### Scenario: Now active says what the next planned switch does

@e2e exclude needs a planned switch in the shared CI instance; proven by tests/vitest/admin-scheduled-switches.spec.js 'shows the last run and warns on AJAX cron' and 'says no switch runs when none is running or planned'

- GIVEN `rijkshuisstijl` is active, no switch runs, and a switch to `koningsdag-oranje` is planned from 26 April to 28 April
- WHEN the administrator opens the switches panel
- THEN the Now active card MUST read "After the switch of 26 April: koningsdag-oranje until 28 April, then rijkshuisstijl again.", as TqSwitches draws it
- AND with no switch planned or running it MUST read "No switch is running now."

#### Scenario: Overlapping plans are refused

@e2e exclude proven by tests/Unit/Service/ScheduledSwitchServiceTest.php::testOverlappingPlanIsRefused, tests/Unit/Controller/ScheduledSwitchControllerTest.php::testARefusedPlanAnswers400WithTheReason and tests/vitest/admin-scheduled-switches.spec.js 'shows the reason when a plan is refused'

- GIVEN a planned switch from 1 May to 7 May
- WHEN an administrator plans a second switch from 5 May to 10 May
- THEN the save MUST fail with a message that the windows overlap
- AND the list MUST still hold only the first switch
- AND the message MUST name the planned switch's token set by its name

#### Scenario: A start in the past is refused

@e2e exclude proven by tests/Unit/Service/ScheduledSwitchServiceTest.php::testAStartThatHasPassedIsRefused and tests/vitest/admin-switch-form-errors.spec.js 'marks the Start field when the server refuses a start in the past'

- GIVEN it is 20 April 2027, 12:00
- WHEN an administrator plans a switch that starts on 5 January 2020, with or without an end
- THEN the save MUST fail with "The start must be in the future." under the Start field
- AND no switch MUST be planned, so the next run of the background job applies nothing
- AND a start in the current minute MUST be accepted, because the form has no seconds

### Requirement: The app applies a due switch and switches back

A background job MUST run at least every five minutes and apply every planned switch whose start has passed, through the same token set validation as the dropdown. When the switch has an end, the app MUST switch back to the token set that was active just before the switch, once the end has passed. The switch MUST reach every page on the next page load, like a switch from the dropdown.
Until its end, a running switch MUST stay applied: when another token set is active, each run of the job MUST apply the switch's token set again, and MUST still switch back to the token set it replaced at the end.

#### Scenario: A set picked by hand during a running switch does not last

@e2e exclude depends on the background job and the clock, not on a page; proven by tests/Unit/Service/ScheduledSwitchServiceTest.php::testARunningSwitchKeepsItsSetActive and ::testKeepingASwitchActiveSyncsCoreThemingAgain

- GIVEN a running switch to `koningsdag-oranje` that replaced `rijkshuisstijl`
- AND an administrator picks `nextcloud` in the dropdown during the window
- WHEN the background job runs
- THEN the active token set MUST be `koningsdag-oranje` again
- AND when the end passes, the active token set MUST be `rijkshuisstijl`

#### Scenario: The look starts and ends on time

@e2e exclude depends on the background job and the clock, not on a page; proven by tests/Unit/Service/ScheduledSwitchServiceTest.php::testTheLookStartsAndEndsOnTime

- GIVEN a planned switch to `koningsdag-oranje` from 26 April 18:00 to 28 April 08:00, and `rijkshuisstijl` active
- WHEN the background job runs at 26 April 18:03
- THEN a user who opens the dashboard MUST see the `koningsdag-oranje` colours
- AND when the job runs at 28 April 08:02, the dashboard MUST show `rijkshuisstijl` again

#### Scenario: A switch to a deleted set fails visibly

@e2e exclude needs a custom set deleted after planning and a job run; proven by tests/Unit/Service/ScheduledSwitchServiceTest.php::testASwitchToADeletedSetFailsVisibly and tests/vitest/admin-scheduled-switches.spec.js 'lists the switches with a cancel button each and the failure reason'

- GIVEN a planned switch to the custom set `custom-campagne`, which an administrator deleted afterwards
- WHEN the switch becomes due
- THEN the active token set MUST stay unchanged
- AND the planned switch MUST show as failed in the list with the reason
- AND the audit log MUST contain a `scheduled_switch_applied` entry with `new` empty and the reason

### Requirement: A planned switch applies a set like the apply dialog

A planned switch MUST apply its token set the way applying it by hand does: the token set, and the Nextcloud core theming (logo, primary colour, background) that the theming-sync dialog would have offered for that set — the branding a set captured when it was saved, or a reset to Nextcloud's defaults for the stock set. The same MUST hold when a running switch applies its set again. There MUST be no option to switch the token set alone when planning: without its logo and colours a switch changes the token set and nothing an administrator can see.

Before a switch with an end changes core theming, the app MUST keep a snapshot of it (colours, background state and the image slots with their files). When the switch ends or is cancelled, the app MUST put that snapshot back rather than derive core theming from the token set it goes back to: the logo and colours an administrator set in Nextcloud's own Theming app belong to no token set, and would otherwise be reset or left behind. A switch stored while the core sync was an option and with it switched off MUST keep leaving core theming alone.

#### Scenario: A planned switch brings the set's logo and colours, and gives back what it replaced

@e2e exclude depends on the background job and core theming; proven by tests/Unit/Service/ScheduledSwitchServiceTest.php::testASwitchRestoresTheBrandingItReplaced and ::testCancellingARunningCampaignSwitchesBackAtOnce

- GIVEN `rijkshuisstijl` active, with a primary colour the administrator set in Nextcloud's Theming app
- AND a planned switch to `koningsdag-oranje` with an end
- WHEN the switch starts
- THEN the Nextcloud primary colour MUST be the one `koningsdag-oranje` carries
- AND when the switch ends, the Nextcloud logo and colours MUST be the administrator's own again

#### Scenario: A switch planned with the core sync switched off keeps it off

@e2e exclude a stored plan from before the option was removed; proven by tests/Unit/Service/ScheduledSwitchServiceTest.php::testASwitchStoredWithoutCoreSyncLeavesCoreThemingAlone

- GIVEN a switch stored with `syncCoreTheming` false
- WHEN it starts, is applied again and ends
- THEN Nextcloud core theming MUST be unchanged throughout

### Requirement: An administrator cancels a planned switch

An administrator MUST be able to cancel a planned switch that has not started, and a running switch, which then switches back at once. The endpoints MUST carry `#[AuthorizedAdminSetting(OCA\Thematiq\Settings\Admin::class)]`.

#### Scenario: Cancelling a running campaign

@e2e exclude needs a running switch, which only the background job starts; proven by tests/Unit/Service/ScheduledSwitchServiceTest.php::testCancellingARunningCampaignSwitchesBackAtOnce and tests/vitest/admin-scheduled-switches.spec.js 'cancels a switch through DELETE and reloads the list'

- GIVEN a running switch to `koningsdag-oranje` that replaced `rijkshuisstijl`
- WHEN an administrator cancels it on Settings > Administration > Theming
- THEN the active token set MUST be `rijkshuisstijl`
- AND the switch MUST disappear from the list

#### Scenario: A non-admin cannot plan a switch

@e2e exclude an HTTP status, not DOM; proven by tests/Unit/Controller/ScheduledSwitchControllerTest.php::testEveryEndpointIsAdminOnly

- GIVEN a signed-in user who is not an administrator
- WHEN they call `POST /apps/thematiq/settings/scheduled-switches`
- THEN the response MUST be 403

### Requirement: The page warns when switches may run late

The "Planned switches" block MUST show when the scheduling job last ran, and MUST warn when Nextcloud's background job mode is AJAX, because planned switches then only run while someone uses the site.

#### Scenario: An administrator on AJAX cron is warned

@e2e exclude the CI instance runs cron mode, which cannot be switched for one spec; proven by tests/Unit/Service/ScheduledSwitchServiceTest.php::testStatusNamesTheLastRunTheCronModeAndTheActiveWindow and tests/vitest/admin-scheduled-switches.spec.js 'shows the last run and warns on AJAX cron'

- GIVEN a server whose background jobs run in AJAX mode
- WHEN an administrator opens the "Planned switches" block
- THEN the block MUST state that switches may start late and name the cron setting to change
