/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/icon-assets/spec.md
 *
 * Another app reaches a bundled icon and a bundled logo through Nextcloud's
 * own image-path API. The URL is asked from `OC.imagePath` on a signed-in
 * page, the same call a non-Vue consumer makes, so the test does not assume
 * where the app is installed (apps/, custom_apps/ or apps-extra/). The spec
 * names the app id `nldesign`; the app answers to `thematiq` now, which is
 * the id a consumer passes.
 */
import { test, expect } from '@playwright/test'

const APP_ID = 'thematiq'

/** The part of Nextcloud's global `OC` this spec calls. */
type WithOc = { OC?: { imagePath?: (app: string, file: string) => string } }

/** One file of each kind the contract covers: a pack icon and a logo. */
const ASSETS = ['icons/rvo/rvo-aar-met-bladeren.svg', 'logos/amsterdam.svg']

test.describe('icons and logos through the image-path API', () => {
	test(
		// @e2e openspec/specs/icon-assets/spec.md#icon-resolves-through-the-image-path-api
		'serves a pack icon and a logo as SVG with HTTP 200',
		async ({ page }) => {
			await page.goto('/settings/user')
			await page.waitForFunction(
				() =>
					typeof (window as unknown as WithOc).OC?.imagePath
					=== 'function',
			)
			for (const asset of ASSETS) {
				const url = await page.evaluate(
					({ app, file }) =>
						(window as unknown as Required<WithOc>).OC.imagePath!(
							app,
							file,
						),
					{ app: APP_ID, file: asset },
				)
				expect(url, `${asset} resolves to a URL of the app`).toContain(
					`/${APP_ID}/img/${asset}`,
				)
				const response = await page.request.get(url)
				expect(response.status(), `${asset} answers 200`).toBe(200)
				expect(
					response.headers()['content-type'] ?? '',
					`${asset} is served as SVG`,
				).toContain('image/svg+xml')
				expect(
					await response.text(),
					`${asset} is an SVG document`,
				).toContain('<svg')
			}
		},
	)
})
