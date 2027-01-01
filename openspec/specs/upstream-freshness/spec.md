# upstream-freshness Specification

## Purpose
An opt-in daily check that tells an administrator when the shipped house style is behind its NL Design System source: a background job with bounded conditional requests, silent when it fails, and a notice that can be dismissed per version.
## Requirements
### Requirement: Daily Freshness Background Job

The app MUST provide a background job `OCA\Thematiq\BackgroundJob\UpstreamFreshnessJob`
extending `OCP\BackgroundJob\TimedJob`, registered via `appinfo/info.xml`, with a 24-hour
interval and `TIME_INSENSITIVE` sensitivity. The job compares the upstream
`nl-design-system/themes` revision against the `upstreamRef` provenance recorded in
installed `token-sets.json` entries and stores review notices for the admin panel. The job
MUST NOT auto-apply, download, or modify any token set: it MUST never write to
`css/tokens/`, never change the active `token_set` config, and never alter any theming
output. Sets without an `upstreamRef` field and all `custom-*` sets MUST be excluded from
comparison.

@e2e exclude background-job behaviour — a TimedJob's registration, interval, sensitivity and no-op-on-apply are not reachable from a browser; proven by tests/Unit/BackgroundJob/UpstreamFreshnessJobTest.php (testDeclaresDailyIntervalAndTimeInsensitive, testRunDelegatesToService, testServiceThrowDoesNotEscapeRun) and tests/Unit/Service/UpstreamFreshnessServiceTest.php (test200WithNewShaAndSuccessfulCompareProducesPerSetNotice, testSetsWithoutUpstreamRefAndCustomSetsAreExcluded).

#### Scenario: Job is registered and scheduled
@e2e exclude background jobs are listed by occ, not by a page; appinfo/info.xml registers the job and PHPUnit tests/Unit/BackgroundJob/UpstreamFreshnessJobTest.php::testDeclaresDailyIntervalAndTimeInsensitive asserts the 24-hour interval and time-insensitive flag

- GIVEN the app is installed on a Nextcloud 34 instance
- WHEN `occ background-job:list` is inspected
- THEN `OCA\Thematiq\BackgroundJob\UpstreamFreshnessJob` MUST be listed
- AND the job MUST declare a 24-hour interval and time-insensitive execution

#### Scenario: Upstream change produces a per-set notice
@e2e exclude the check needs the upstream host and cron; PHPUnit tests/Unit/Service/UpstreamFreshnessServiceTest.php::test200WithNewShaAndSuccessfulCompareProducesPerSetNotice asserts the per-set notice and testSetsWithoutUpstreamRefAndCustomSetsAreExcluded the sets without one

- GIVEN the check is enabled and the installed `utrecht` entry records
  `upstreamRef: <shaA>` and `upstreamVersion: 1.2.0`
- AND upstream's pinned branch head is `<shaB>` with changes under `proprietary/utrecht/`
- WHEN the job runs
- THEN a notice MUST be stored for `utrecht` including the new upstream version (or short
  SHA when no version is resolvable) and the detection timestamp
- AND no notice MUST be stored for installed sets whose upstream paths did not change

#### Scenario: Job never applies anything
@e2e exclude a scheduled job with no page of its own; PHPUnit tests/Unit/Service/UpstreamFreshnessServiceTest.php::testRunningTheCheckAnyNumberOfTimesChangesNeitherTheTokenFilesNorTheActiveSet, which runs the check three times and asserts the token files (content and mtime) and the active token set are unchanged

- GIVEN a stored notice for `utrecht`
- WHEN the job runs any number of times
- THEN files under `css/tokens/` MUST be unmodified (content and mtime)
- AND the active `token_set` app config MUST be unchanged
- AND the rendered CSS stack MUST be byte-identical before and after the run

### Requirement: Opt-In Egress With Disclosure

The freshness check introduces the app's first outbound network request and MUST default to
disabled (`upstream_freshness_enabled` default off). The admin panel MUST present an opt-in
toggle whose label discloses the contacted host and cadence (daily request to the pinned
manifest URL's host, default `api.github.com`). While disabled, the job MUST perform zero
network requests and zero freshness processing. The pinned manifest URL MUST be
overridable via app config (`upstream_manifest_url`) so egress-filtered deployments can
point at an internal mirror. The outbound request MUST NOT carry any instance-identifying
payload (no instance URL, no version report, no telemetry — only standard HTTP request
headers plus the cached ETag).

@e2e exclude egress and authorisation assertions — "zero network requests while disabled" and "non-admin is denied" are observations about outbound HTTP and route attributes, neither of which a browser DOM can witness; proven by tests/Unit/Service/UpstreamFreshnessServiceTest.php (testDisabledPerformsZeroHttpCalls) and tests/Unit/Controller/SettingsControllerUpstreamFreshnessTest.php (testAllThreeEndpointsCarryAuthorizedAdminSetting, testToggleEnabledPersists). The toggle's presence and disclosure label remain covered by the admin-settings e2e suite.

#### Scenario: Default is off with no egress
@e2e exclude outbound HTTP is not visible from a browser; PHPUnit tests/Unit/Service/UpstreamFreshnessServiceTest.php::testDisabledPerformsZeroHttpCalls asserts no client is created and no check time is stored

- GIVEN a fresh install with no admin action taken
- WHEN cron executes the job
- THEN no outbound HTTP request MUST be made
- AND no notice state MUST be created

#### Scenario: Admin enables the check knowingly
@e2e exclude the label and the toggle are template markup and the flag is a PHP-level setting; PHPUnit tests/Unit/Templates/AdminUpstreamFreshnessToggleTest.php::testTheLabelNamesTheDailyRequestAndTheHost asserts the label states the daily request and api.github.com, ::testTheToggleShipsUncheckedAndTiedToItsHint that it starts off, vitest tests/vitest/outboundHostsNamed.spec.js::names api.github.com in the upstream updates block and says it is off by default checks the same block, tests/Unit/Controller/SettingsControllerUpstreamFreshnessTest.php::testToggleEnabledPersists that the POST persists the flag, and tests/Unit/Service/UpstreamFreshnessServiceTest.php::testDisabledPerformsZeroHttpCalls that the job reads the flag, so it takes effect on the next run

- GIVEN an admin opens the nldesign settings panel
- WHEN they read the "Upstream token updates" block
- THEN the toggle label MUST state that enabling performs a daily request to the upstream
  host (default `api.github.com`)
- AND enabling via `POST /settings/upstream-freshness` MUST persist the flag and take
  effect on the next job run without further configuration

#### Scenario: Non-admin access denied
@e2e exclude the admin check is Nextcloud middleware; PHPUnit tests/Unit/Controller/SettingsControllerUpstreamFreshnessTest.php::testAllThreeEndpointsCarryAuthorizedAdminSetting asserts the attribute on every endpoint

- GIVEN a non-admin authenticated user
- WHEN they call any `/settings/upstream-freshness*` endpoint
- THEN the request MUST be rejected by the `AuthorizedAdminSetting` posture

### Requirement: Conditional Fetch With Bounded Requests

When enabled, a job run MUST make a single conditional HTTP GET to the pinned manifest URL,
sending the previously stored ETag as `If-None-Match` and caching the response ETag and
head revision via IAppConfig. A `304 Not Modified` response MUST end the run after updating
the last-checked timestamp. Only when the fetched head revision differs from installed
provenance MAY the job make one additional compare request to attribute changed upstream
paths to installed token sets; if attribution fails for any reason, the job MUST degrade to
a single generic "upstream has updates" notice keyed by the head revision. A job run MUST
never exceed two outbound requests, each bounded by a 10-second timeout, issued through
`OCP\Http\Client\IClientService` (honoring instance proxy configuration), without
authentication credentials.

@e2e exclude HTTP-layer assertions — conditional GET, If-None-Match/ETag round-tripping and the two-request-per-run cap are counted at the IClientService boundary, which no browser DOM observes; proven by tests/Unit/Service/UpstreamFreshnessServiceTest.php (test304OnlyUpdatesCheckedAtAndProducesNoNotices, test200WithUnchangedHeadShaProducesNoNotices, testNeverMoreThanTwoRequestsPerRun).

#### Scenario: Steady state is one cheap request
@e2e exclude cron and the upstream host are not drivable from a browser; PHPUnit tests/Unit/Service/UpstreamFreshnessServiceTest.php::testStoredEtagIsSentAsIfNoneMatchAndKeptOn304 asserts the single request with If-None-Match and test304OnlyUpdatesCheckedAtAndProducesNoNotices the check time

- GIVEN the check is enabled and upstream has not changed since the last run
- WHEN the job runs
- THEN exactly one HTTP request MUST be made, carrying `If-None-Match` with the stored
  ETag
- AND the response 304 MUST result in only the last-checked timestamp being updated

#### Scenario: Request cap holds even on change
@e2e exclude request counts are not visible from a browser; PHPUnit tests/Unit/Service/UpstreamFreshnessServiceTest.php::testNeverMoreThanTwoRequestsPerRun asserts the cap and testACompareThatMatchesNothingOrFailsStoresTheGenericNotice the generic notice without a retry

- GIVEN upstream has changed and attribution is needed
- WHEN the job runs
- THEN at most two HTTP requests total MUST be made (freshness GET + one compare GET)
- AND a failed compare MUST NOT trigger retries within the run — the stored result is the
  generic notice

### Requirement: Silent Degradation On Failure

The job MUST be failure-inert: network errors, timeouts, non-2xx/304 statuses, malformed
response bodies, and state-write failures MUST all be caught inside the job, logged at no
higher than info level, and MUST leave previously stored notice state untouched. A job
failure MUST never throw out of `run()`, never break or delay page theming, the admin
panel, cron processing, or any other app function. Offline and air-gapped instances that
enable the toggle anyway MUST experience nothing worse than an info-level log line per run.

@e2e exclude failure-inertness — the assertion is that a network error, timeout or malformed body produces NO visible effect, which a browser test cannot distinguish from the feature simply being off; proven by tests/Unit/Service/UpstreamFreshnessServiceTest.php (testFreshnessRequestThrowLeavesPriorNoticesUntouched, testMalformedHeadShaBodyIsDiscarded, testCompareFailureProducesGenericNoticeWithoutException) and tests/Unit/BackgroundJob/UpstreamFreshnessJobTest.php (testServiceThrowDoesNotEscapeRun).

#### Scenario: Unreachable upstream is a non-event
@e2e exclude an unreachable host cannot be induced from a browser; PHPUnit tests/Unit/Service/UpstreamFreshnessServiceTest.php::testFreshnessRequestThrowLeavesPriorNoticesUntouched and tests/Unit/BackgroundJob/UpstreamFreshnessJobTest.php::testServiceThrowDoesNotEscapeRun assert the notices stay and no exception escapes

- GIVEN the check is enabled and the manifest URL host is unreachable (DNS failure or
  timeout)
- WHEN the job runs
- THEN no exception MUST escape the job
- AND the log MUST contain at most an info-level entry
- AND existing notices and ETag state MUST be unchanged
- AND themed pages MUST render identically to before the run

#### Scenario: Malformed upstream response is discarded
@e2e exclude a malformed upstream body cannot be induced from a browser; PHPUnit tests/Unit/Service/UpstreamFreshnessServiceTest.php::testMalformedHeadShaBodyIsDiscarded asserts no notice and no stored ETag

- GIVEN the freshness request returns 200 with an unparseable body
- WHEN the job processes it
- THEN no notice MUST be created or modified from the malformed data
- AND the stored ETag MUST NOT be updated to a value that would mask the next valid check

### Requirement: Admin Notice Surface With Per-Version Dismissal

The nldesign admin settings panel MUST display each stored freshness notice as the set's
name over "Source has update {version}. Review the tokens and apply them yourself." (falling
back to the short revision when no semver is known), together with the last-checked
timestamp. Each notice MUST offer an Ignore (dismiss) action (`POST /settings/upstream-freshness/dismiss`) recording a per-set
dismissal marker for that specific upstream version/revision. A dismissed notice MUST stay
hidden for that version but MUST re-surface when a newer upstream version/revision is
detected for the same set. The panel MUST NOT offer any one-click apply of upstream tokens
(the update path remains the reviewed sync-workflow release; the notice links the README
sync documentation).

#### Scenario: Notice appears and reads correctly
@e2e exclude The notice needs a stored upstream update, which only the background job writes after a real upstream release; tests/vitest/admin-upstream-freshness.spec.js (vitest) renders the panel from a stored `utrecht` notice and asserts the name, the version line, one Ignore control per notice and no apply control.

- GIVEN a stored notice for `utrecht` with upstream version `1.3.0`
- WHEN the admin opens the settings panel
- THEN the block MUST show "Gemeente Utrecht" over "Source has update 1.3.0. Review the
  tokens and apply them yourself." with an Ignore control and no apply control

#### Scenario: Dismissal is per version and re-surfaces on newer updates
@e2e exclude covered by tests/Unit/Service/UpstreamFreshnessServiceTest.php::testDismissalHidesNoticeUntilNewerVersionDetected (phpunit) and tests/Unit/Controller/SettingsControllerUpstreamFreshnessTest.php::testDismissRoundTripsIntoFilteredStatus (phpunit)

- GIVEN the admin dismissed the `utrecht` notice for version `1.3.0`
- WHEN subsequent job runs detect no newer upstream change
- THEN the panel MUST NOT show the `utrecht` notice
- AND WHEN a later run detects upstream version `1.4.0` for `utrecht`
- THEN the notice MUST re-appear for `1.4.0`

### Requirement: The settings hint describes every outbound request truthfully

The upstream token updates hint MUST NOT claim that the freshness check is the only outbound request the app makes. It MUST name its own host and cadence, and the settings page MUST name every opt-in outbound request the app can make (the freshness check and the gallery), each with its host.

#### Scenario: An administrator reads which hosts the app can contact
@e2e exclude covered by tests/vitest/outboundHostsNamed.spec.js (vitest: reads templates/settings/admin.php; the gallery block's host is named in the 'What goes outside' card beside it)

- GIVEN an administrator on Settings > Administration > Theming
- WHEN they read the Upstream token updates block and the Gallery block
- THEN each block MUST name the host it contacts and that it is off by default
- AND no text on the page MUST claim a single outbound request
