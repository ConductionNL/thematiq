/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Nine apps or fewer (workplace-layout, "The workplace header draws the apps
 * menu of the board"): a person who sees nine apps or fewer gets every app in
 * the open menu and no "All apps" button.
 *
 * The person is the non-admin fixture user, who on a stock instance sees
 * fewer apps than the admin; the test first checks that the menu holds nine
 * entries or fewer. Where the instance gives the admin more than nine, the
 * admin's menu is the counter-case that does get the button. Run under the
 * Zuiddrecht set, which carries the workplace header; the set goes back
 * through withThemeState().
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import {
	adminContext,
	ensureNonAdminUser,
	loginAs,
	NONADMIN_PASS,
	NONADMIN_USER,
} from './_fixtures'
import { withThemeState } from './_theme-state'

const PAGE = '/index.php/settings/user'
const GRID = '.app-menu__grid[data-thematiq-app-menu]'
const TOGGLE = `${GRID} [data-thematiq-row="toggle"] > button`

/** Open the apps menu; return how many entries it holds and how many show. */
async function openMenu(page: Page): Promise<{ total: number; shown: number }> {
	await page.goto(PAGE, { waitUntil: 'domcontentloaded' })
	await page.locator('.app-menu__waffle').click()
	await expect(page.locator(GRID)).toBeVisible({ timeout: 30_000 })
	return page.locator(GRID).evaluate((el) => {
		const entries = Array.from(
			el.querySelectorAll(
				':scope > a.app-item, :scope > a[data-thematiq-external]',
			),
		)
		const shown = entries.filter((a) => {
			const r = (a as HTMLElement).getBoundingClientRect()
			return (
				r.width > 0
				&& r.height > 0
				&& getComputedStyle(a).visibility !== 'hidden'
			)
		})
		return { total: entries.length, shown: shown.length }
	})
}

test.describe('nine apps or fewer', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::nine-apps-or-fewer
	test('a person who sees nine apps or fewer gets every app and no "All apps" button', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const ctx = await adminContext(browser)
			try {
				const admin = await ctx.newPage()
				await admin.goto(PAGE, { waitUntil: 'domcontentloaded' })
				await ensureNonAdminUser(admin)
				// Counter-case, where the instance gives the admin more than nine apps
				// (a stock instance gives six): then the button is drawn after nine.
				const many = await openMenu(admin)
				if (many.total > 9) {
					expect(many.shown).toBe(9)
					await expect(admin.locator(TOGGLE)).toBeVisible()
				}
			} finally {
				await ctx.close()
			}

			const session = await loginAs(browser, NONADMIN_USER, NONADMIN_PASS)
			try {
				const few = await openMenu(session.page)
				expect(few.total).toBeGreaterThan(0)
				expect(few.total).toBeLessThanOrEqual(9)
				expect(few.shown).toBe(few.total)
				await expect(session.page.locator(TOGGLE)).toBeHidden()
			} finally {
				await session.close()
			}
		})
	})
})
