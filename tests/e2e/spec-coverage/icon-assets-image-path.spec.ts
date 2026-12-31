/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * An icon and a logo of the bundled sets resolve through Nextcloud's own
 * image-path API: the URL `OC.imagePath()` builds for the app answers 200 with
 * an SVG content type. The spec still names the app `nldesign`; the app id is
 * `thematiq` (appinfo/info.xml), so that is the id asked for here.
 */
import * as fs from 'fs'
import * as path from 'path'

import { test, expect, type Page } from '@playwright/test'

const APP_ID = 'thematiq'
const REPO_ROOT = path.resolve(__dirname, '../../..')

/** The first file of a bundled directory, so the test names a key that exists. */
function firstSvg(directory: string): string {
	const found = fs
		.readdirSync(path.join(REPO_ROOT, 'img', directory))
		.filter((name) => name.endsWith('.svg'))
		.sort()
	expect(found.length, `img/${directory} ships SVG files`).toBeGreaterThan(0)
	return `${directory}/${found[0]}`
}

/** What the server answers for the URL the image-path API builds. */
async function imagePathAnswer(
	page: Page,
	asset: string,
): Promise<{ url: string; status: number; type: string }> {
	await page.goto('/index.php/apps/files/', { waitUntil: 'domcontentloaded' })
	await page.waitForFunction(
		() => typeof (window as any).OC?.imagePath === 'function',
		null,
		{ timeout: 30_000 },
	)
	const url = await page.evaluate(
		({ app, file }) => (window as any).OC.imagePath(app, file) as string,
		{ app: APP_ID, file: asset },
	)
	const response = await page.request.get(url)
	return {
		url,
		status: response.status(),
		type: response.headers()['content-type'] ?? '',
	}
}

test.describe('icon assets through the image-path API', () => {
	// @e2e icon-assets::icon-resolves-through-the-image-path-api
	test('a pack icon and a logo resolve with an SVG content type and a 200', async ({
		page,
	}) => {
		const icon = await imagePathAnswer(page, firstSvg('icons/rvo'))
		expect(icon.url, 'the URL names the app and the file').toContain(
			`/${APP_ID}/img/icons/rvo/`,
		)
		expect(icon.status, `GET ${icon.url}`).toBe(200)
		expect(icon.type).toContain('image/svg+xml')

		const logo = await imagePathAnswer(page, 'logos/amsterdam.svg')
		expect(logo.status, `GET ${logo.url}`).toBe(200)
		expect(logo.type).toContain('image/svg+xml')
	})
})
