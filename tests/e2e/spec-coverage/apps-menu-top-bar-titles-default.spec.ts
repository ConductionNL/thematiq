/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Titles in the top bar are off unless the administrator switches them on
 * (apps-menu-settings), and switching them on leaves "Show payoff" as it was.
 *
 * The administrator's defaults are put back in afterAll.
 *
 *   @e2e apps-menu-settings::titles-in-the-top-bar-are-off-unless-the-administrator-switches-them-on
 *
 * @spec openspec/specs/apps-menu-settings/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { adminContext, api } from './_fixtures'

const SETTINGS = '/index.php/apps/thematiq/app-menu/settings'
const DEFAULTS = '/index.php/apps/thematiq/app-menu/defaults'
const FILES = '/index.php/apps/files/'

test.describe('titles in the top bar follow the administrator', () => {
	test.describe.configure({ mode: 'serial' })

	let page: Page
	let close: () => Promise<void>
	let before: Record<string, unknown> = {}

	test.beforeAll(async ({ browser }) => {
		const ctx = await adminContext(browser)
		page = await ctx.newPage()
		close = () => ctx.close()
		await page.goto(FILES)
		const read = await api(page, 'GET', SETTINGS)
		expect(read.status).toBe(200)
		before = read.json.defaults ?? {}
	})

	test.afterAll(async () => {
		if (page) {
			await api(page, 'DELETE', DEFAULTS)
			if (Object.keys(before).length > 0) {
				await api(page, 'POST', DEFAULTS, { settings: before })
			}
		}
		await close?.()
	})

	test('top bar titles are off until the administrator stores on, and payoff stays as it was', async () => {
		// GIVEN neither menu.topBarTitles nor show_menu_labels is stored.
		expect((await api(page, 'DELETE', DEFAULTS)).status).toBe(200)
		const shipped = await api(page, 'GET', SETTINGS)
		// THEN the effective topBarTitles is false.
		expect(shipped.json.effective.topBarTitles).toBe(false)
		const payoff = shipped.json.effective.payoff

		// WHEN the administrator switches them on and saves.
		const on = await api(page, 'POST', DEFAULTS, {
			settings: { topBarTitles: true },
		})
		expect(on.status).toBe(200)
		const read = await api(page, 'GET', SETTINGS)
		// THEN they are on, and Show payoff is as it was.
		expect(read.json.effective.topBarTitles).toBe(true)
		expect(read.json.effective.payoff).toBe(payoff)
	})
})
