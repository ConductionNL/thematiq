/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Playwright config for nldesign.
 * Base URL: resolved in tests/e2e/base-url.ts. It still defaults to
 * http://localhost:8080, but that is the shared dev instance and a run has to
 * name it before the suite will go there.
 * globalSetup logs in once and saves session to tests/e2e/.auth/admin.json.
 */
import { defineConfig } from '@playwright/test'
import * as path from 'path'

import { resolveBaseUrl } from './tests/e2e/base-url'
import { retriesFor } from './tests/e2e/instance-load'

export default defineConfig({
	testDir: './tests/e2e',
	// The core-apps check has its own config and targets an instance it is told about.
	testIgnore: ['**/core-apps/**'],
	globalSetup: path.resolve(__dirname, 'tests/e2e/global-setup.ts'),
	globalTeardown: path.resolve(__dirname, 'tests/e2e/global-teardown.ts'),
	// 60 s per test, not Playwright's 30. Most specs start by loading a
	// Nextcloud page, and the admin theming page alone takes about 20 s to its
	// load event on CI; a test that then switches a token set or uploads one
	// ran past 30 s while working correctly (nine of them in run 37431331292).
	// A larger budget costs nothing on a passing test, only on a failing one.
	timeout: 60_000,
	expect: { timeout: 10_000 },
	// One worker, in order: parallel runs against one instance interfere with
	// each other (measured in #181: 64 failures in parallel against 12 serially).
	// Do not override with --workers.
	//
	// `fullyParallel` does not run anything at the same time here (that is
	// `workers`). What it changes is how CI shards the suite: per test instead
	// of per file. Per file, the 8 legs of run 37438276176 took 5 to 38+
	// minutes, because token-sets and theming-sync (over 20 minutes each) could
	// only land on one leg. A `mode: 'serial'` or `mode: 'default'` block stays
	// together on one leg. Any other block with beforeAll/afterAll is cut into
	// groups of ceil(tests / shards), and every leg that gets one runs its
	// hooks; give a block `mode: 'default'` when its hooks must run once.
	fullyParallel: true,
	// 0 in CI, so a flaky test fails the run there. 1 on a developer box
	// (PW_RETRIES overrides), where the shared instance is busy and a single 503
	// is the likeliest reason a passing test fails. The list reporter marks a
	// test that needed the retry as flaky, so it stays visible (#181).
	retries: retriesFor(),
	workers: 1,
	// The shared CI job caps this suite at `timeout-minutes: 45`, and a job
	// cancelled by that cap produces NO verdict at all: Playwright never prints
	// its tally, the `if: failure()` trace upload never fires, and the run shows
	// as "cancelled", which reads like an infrastructure hiccup rather than a
	// suite that ran out of budget. Exiting on our own clock a few minutes early
	// means the tally and the artifacts always exist.
	//
	// The cap is per Playwright process, so per shard, and every shard leg has
	// its own 45-minute job. CI splits the suite over 8 legs (`e2e-shards` in
	// .github/workflow-sync.yml), and Playwright balances them by test COUNT, not
	// duration. Measured in run 37453545530: about 47 minutes of tests in all,
	// the slowest leg 10.9 minutes of tests (13.2 for the whole job), well
	// inside 38m.
	globalTimeout: 38 * 60_000,
	reporter: [
		['list'],
		['html', { open: 'never', outputFolder: 'tests/e2e/playwright-report' }],
	],
	outputDir: 'tests/e2e/test-results',

	use: {
		// Resolved in tests/e2e/base-url.ts, which is also where the
		// shared-instance opt-in is checked. NEXTCLOUD_URL is still read there.
		baseURL: resolveBaseUrl(),
		// `on-first-retry` PAIRED WITH `retries: 0` writes zero traces, ever.
		// There is no first retry to trigger on, so every CI failure in this
		// repo's history has been debugged from a single screenshot and a stack
		// frame — the trace artifact the shared workflow faithfully uploads on
		// failure has always been empty of traces. `retain-on-failure` is the
		// setting that matches `retries: 0`: capture always, keep only what
		// failed. (Raising `retries` instead would ALSO have produced traces,
		// but at the price of letting a flake pass on the second attempt, which
		// is the opposite of what this suite is for.)
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
		storageState: 'tests/e2e/.auth/admin.json',
	},

	projects: [
		{
			name: 'chromium',
			// Visual specs run only under the opt-in `visual` project (GAP-5).
			//
			// tests/e2e/livepass/ holds one-off live-pass probes of a local lane
			// (committed with d7173f2d4). They read
			// $HOME/sig-lanes/livepass/thematiq-work/caseid.txt when the file is
			// loaded, so on any other machine the whole suite stopped at listing
			// ("Total: 0 tests in 0 files") whenever no file filter was given,
			// which is how CI runs it. They are not part of the suite.
			testIgnore: ['**/visual/**', '**/livepass/**'],
			use: {
				storageState: 'tests/e2e/.auth/admin.json',
			},
		},
		// Visual-regression project (GAP-5). Opt-in / non-gating:
		//   PW_VISUAL=1 npx playwright test --project visual
		//   PW_VISUAL=1 npx playwright test --project visual --update-snapshots
		// Fixed viewport + authenticated session => deterministic shots.
		// Baselines live in tests/e2e/visual/*-snapshots/ and ARE committed.
		//
		// PLATFORM CAVEAT: PNG baselines are host-font/GPU specific, so a CI
		// Linux runner will not byte-match a dev-container baseline; the visual
		// project must regenerate its baselines in-CI before it can gate.
		//
		// The env gate is what makes "opt-in" true. It was not: the project was
		// declared unconditionally, and `npx playwright test` — which is exactly
		// what the shared CI job runs, with no `--project` — runs EVERY declared
		// project. `testIgnore: ['**/visual/**']` on chromium only stops chromium
		// picking the files up; it does nothing about the visual project running
		// them itself. So the first CI execution of this suite failed on
		// `theming-admin.png` with "Expected an image 1751px by 800px, received
		// 1280px by 800px" — a baseline captured on another host, gating a job
		// its own documentation says it cannot gate (run 30889958278).
		//
		// Not a skip and not a deleted test: with PW_VISUAL=1 the project is
		// declared and runs exactly as before. What changed is that the default
		// invocation no longer silently includes it.
		...(process.env.PW_VISUAL === '1'
			? [
					{
						name: 'visual',
						testMatch: /visual\/.*\.visual\.spec\.ts$/,
						use: {
							viewport: { width: 1280, height: 800 },
							storageState: 'tests/e2e/.auth/admin.json',
						},
						timeout: 90_000,
					},
				]
			: []),
	],
})
