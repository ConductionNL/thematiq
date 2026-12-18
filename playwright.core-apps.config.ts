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
	// Playwright empties its outputDir on every run; the spec keeps its own reports (and the baseline) in test-results/core-apps
	outputDir: './test-results/core-apps-pw',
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
		// CORE_APPS_CHROMIUM points at an installed Chromium when the bundled one is missing (sandboxes)
		launchOptions: process.env.CORE_APPS_CHROMIUM
			? { executablePath: process.env.CORE_APPS_CHROMIUM }
			: {},
		// headless Chromium names itself HeadlessChrome and Talk then shows its unsupported-browser toast over the chrome
		userAgent:
			'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36',
	},
})
