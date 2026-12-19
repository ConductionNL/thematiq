/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Titles in the apps menu are on unless the administrator switches them off,
 * and an administrator's off holds for every person (apps-menu-settings).
 *
 * The administrator's defaults are put back in afterAll.
 *
 *   @e2e apps-menu-settings::titles-are-on-unless-the-administrator-switches-them-off
 *
 * @spec openspec/specs/apps-menu-settings/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { adminContext, api } from './_fixtures'

const SETTINGS = '/index.php/apps/thematiq/app-menu/settings'
const DEFAULTS = '/index.php/apps/thematiq/app-menu/defaults'
const FILES = '/index.php/apps/files/'

test.describe('apps menu titles follow the administrator', () => {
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

	test('titles are on until the administrator stores off, then off for the effective settings', async () => {
		const reset = await api(page, 'DELETE', DEFAULTS)
		expect(reset.status).toBe(200)
		const shipped = await api(page, 'GET', SETTINGS)
		expect(shipped.json.effective.titles).toBe(true)

		const off = await api(page, 'POST', DEFAULTS, {
			settings: { titles: false },
		})
		expect(off.status).toBe(200)
		const read = await api(page, 'GET', SETTINGS)
		expect(read.json.effective.titles).toBe(false)
	})
})
