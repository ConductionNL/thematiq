/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Playwright config for the core-apps check (tests/e2e/core-apps). Separate
 * from playwright.config.ts: no admin globalSetup, the spec signs in as the
 * user it is given, and it never writes to the instance unless asked to seed.
 * Run it through `npm run test:core-apps`.
 */
import { defineConfig } from '@playwright/test'

export default defineConfig({
	testDir: './tests/e2e/core-apps',
	timeout: 120_000,
	expect: { timeout: 15_000 },
	workers: 1,
	fullyParallel: false,
	retries: 0,
	reporter: [['list'], ['json', { outputFile: 'test-results/core-apps.json' }]],
	use: {
		baseURL: process.env.CORE_APPS_BASE_URL,
		viewport: { width: 1440, height: 900 },
		ignoreHTTPSErrors: false,
	},
})
