/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The "Show titles in the top bar" switch of the Menu card on the admin
 * Theming page: it follows the stored administrator value, reads as a switch
 * with its help text as description, and saves its own key through the menu
 * defaults with a "Saved" live region. The administrator's value is put back
 * in afterAll.
 */
import { test, expect, type Page } from '@playwright/test'

import { adminContext, api } from './_fixtures'

const THEMING_URL = '/settings/admin/theming'
const SETTINGS = '/index.php/apps/thematiq/app-menu/settings'
const DEFAULTS = '/index.php/apps/thematiq/app-menu/defaults'
const SWITCH = '#nldesign-show-menu-labels'

async function openLayout(page: Page): Promise<void> {
	await page.goto(THEMING_URL + '#layout')
	await expect(page.locator(SWITCH)).toBeVisible({ timeout: 30_000 })
}

async function setStored(page: Page, value: boolean): Promise<void> {
	await page.goto('/settings/user', { waitUntil: 'domcontentloaded' })
	const saved = await api(page, 'POST', DEFAULTS, {
		settings: { topBarTitles: value },
	})
	expect(saved.status).toBe(200)
}

test.describe('admin-settings: show titles in the top bar', () => {
	test.describe.configure({ mode: 'serial' })

	let before = false

	test.beforeAll(async ({ browser }) => {
		const ctx = await adminContext(browser)
		try {
			const page = await ctx.newPage()
			await page.goto('/settings/user', { waitUntil: 'domcontentloaded' })
			before =
				(await api(page, 'GET', SETTINGS)).json.effective.topBarTitles
				=== true
		} finally {
			await ctx.close()
		}
	})

	test.afterAll(async ({ browser }) => {
		const ctx = await adminContext(browser)
		try {
			await setStored(await ctx.newPage(), before)
		} finally {
			await ctx.close()
		}
	})

	test(
		// @e2e admin-settings::checkbox-reflects-enabled-state-show-menu-labels-checkbox
		'the switch is on when topBarTitles is stored on',
		async ({ page }) => {
			await setStored(page, true)
			await openLayout(page)
			await expect(page.locator(SWITCH)).toBeChecked()
		},
	)

	test(
		// @e2e admin-settings::checkbox-reflects-disabled-state-show-menu-labels-checkbox
		'the switch is off when topBarTitles is stored off',
		async ({ page }) => {
			await setStored(page, false)
			await openLayout(page)
			await expect(page.locator(SWITCH)).not.toBeChecked()
		},
	)

	test(
		// @e2e admin-settings::checkbox-label-text-and-accessibility-show-menu-labels-checkbox
		'the switch is named, described by its help text, and the old wording is gone',
		async ({ page }) => {
			await openLayout(page)
			const toggle = page.getByRole('switch', {
				name: 'Show titles in the top bar',
			})
			await expect(toggle).toBeVisible()
			await expect(toggle).toHaveAttribute(
				'aria-describedby',
				'nldesign-show-menu-labels-help',
			)
			await expect(
				page.locator('#nldesign-show-menu-labels-help'),
			).toContainText(
				'The name next to the icon of every pinned app in the top bar',
			)
			await expect(
				page.getByText('Show text labels in app menu (hide icons)'),
			).toHaveCount(0)
		},
	)

	test(
		// @e2e admin-settings::checkbox-change-triggers-api-call-show-menu-labels-checkbox
		'toggling the switch on posts topBarTitles true and says Saved',
		async ({ page }) => {
			await setStored(page, false)
			await openLayout(page)
			const toggle = page.locator(SWITCH)
			await expect(toggle).not.toBeChecked()

			const request = page.waitForRequest(
				(req) =>
					req.url().includes('/app-menu/defaults')
					&& req.method() === 'POST',
			)
			await toggle.check()
			// In the Layout panel a change waits for Save (REQ-ASET-105).
			await page.locator('.thematiq-layout-panel__save').click()
			expect((await request).postDataJSON()).toEqual({
				settings: { topBarTitles: true },
			})
			await expect(
				page.locator('.thematiq-menu-switch [role="status"]'),
			).toHaveText('Saved')
		},
	)
})
