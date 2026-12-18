/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * An app carries the organisation's name for it (workplace-layout, "A token
 * set may group the apps menu"): with `app_menu_config` giving an app a
 * `title` and that app pinned to the top bar, the open apps menu's tile and
 * the pin read the configured name, and an app without a title keeps its own.
 *
 * The scenario names launchpad; this instance may not have it, so Files
 * stands in: the title is read per app id, whichever app it is. The override
 * is the app config key `app_menu_config`, which has no endpoint, so it goes
 * through occ (THEMATIQ_E2E_OCC) and the test is skipped when occ does not
 * reach the instance. The key, the pins and the token set are put back
 * afterwards.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { execFileSync } from 'child_process'
import * as path from 'path'

import { test, expect, type Page } from '@playwright/test'

import { occPrefix } from '../shared-instance'
import { adminContext, api } from './_fixtures'
import { withThemeState } from './_theme-state'

const PAGE = '/index.php/settings/user'
const PINS = '/index.php/apps/thematiq/app-menu/pins'
const REPO_ROOT = path.resolve(__dirname, '../../..')
const CONFIG = {
	groups: [
		{
			title: 'Werk',
			apps: [{ id: 'files', title: 'Documenten' }, { id: 'dashboard' }],
		},
	],
}

/** Run occ on the instance under test; null when it does not reach it. */
function occ(args: string[]): string | null {
	const prefix = occPrefix()
	try {
		return execFileSync(prefix[0], [...prefix.slice(1), ...args], {
			cwd: path.resolve(REPO_ROOT, '../..'),
			encoding: 'utf8',
			stdio: 'pipe',
		}).trim()
	} catch {
		return null
	}
}

/** The pins the page's apps menu state carries. */
async function statePins(page: Page): Promise<string[]> {
	return page.evaluate(() => {
		const state = (window as any).OCP?.InitialState?.loadState(
			'thematiq',
			'app-menu',
			null,
		)
		return Array.isArray(state?.pins) ? state.pins : []
	})
}

test.describe("an app carries the organisation's name for it", () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::an-app-carries-the-organisations-name-for-it
	test('the configured title names the tile and the pin; an app without one keeps its own name', async ({
		browser,
	}) => {
		test.skip(
			occ(['status']) === null,
			'occ does not reach the instance; set THEMATIQ_E2E_OCC (for example "php /path/to/nextcloud/occ")',
		)
		const before = occ(['config:app:get', 'thematiq', 'app_menu_config'])
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const ctx = await adminContext(browser)
			const page = await ctx.newPage()
			let pinsBefore: string[] | null = null
			try {
				await page.goto(PAGE, { waitUntil: 'domcontentloaded' })
				pinsBefore = await statePins(page)
				expect(
					occ([
						'config:app:set',
						'thematiq',
						'app_menu_config',
						'--value',
						JSON.stringify(CONFIG),
					]),
				).not.toBeNull()
				expect(
					(await api(page, 'POST', PINS, { pins: ['files'] })).status,
				).toBe(200)

				await page.goto(PAGE, { waitUntil: 'domcontentloaded' })
				const pin = page.locator(
					'#header nav.thematiq-app-pins a[data-thematiq-pin="files"]',
				)
				await expect(pin).toHaveAttribute('aria-label', 'Documenten', {
					timeout: 30_000,
				})
				await expect(pin).toHaveAttribute('data-thematiq-name', 'Documenten')

				await page.locator('.app-menu__waffle').click()
				const grid = page.locator('.app-menu__grid[data-thematiq-app-menu]')
				await expect(grid).toBeVisible()
				const tile = (key: string) =>
					grid
						.locator(
							`a.app-item:is([href*="/apps/${key}/"], [href$="/apps/${key}"])`,
						)
						.first()
				await expect(tile('files').locator('.app-item__label')).toHaveText(
					'Documenten',
				)
				await expect(
					tile('dashboard').locator('.app-item__label'),
				).toHaveText('Dashboard')
			} finally {
				if (pinsBefore !== null) {
					await api(page, 'POST', PINS, { pins: pinsBefore })
				}
				if (before === null || before === '') {
					occ(['config:app:delete', 'thematiq', 'app_menu_config'])
				} else {
					occ([
						'config:app:set',
						'thematiq',
						'app_menu_config',
						'--value',
						before,
					])
				}
				await ctx.close()
			}
		})
	})
})
