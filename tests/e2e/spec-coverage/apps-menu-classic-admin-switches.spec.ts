/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The administrator's Layout and options panel with the classic menu chosen
 * for everyone (apps-menu-settings): the two create switches are disabled and
 * say "Only with the workplace menu.", the contacts button switch stays
 * enabled, and with the workplace menu back all three are enabled.
 *
 * The administrator's defaults are put back in afterAll.
 *
 *   @e2e apps-menu-settings::the-classic-menu-disables-the-switches
 *   @e2e apps-menu-settings::the-switch-stays-enabled-with-the-classic-menu
 *
 * @spec openspec/specs/apps-menu-settings/spec.md
 */
import { test, expect, type Browser, type Page } from '@playwright/test'

import { adminContext, api } from './_fixtures'

const SETTINGS = '/index.php/apps/thematiq/app-menu/settings'
const DEFAULTS = '/index.php/apps/thematiq/app-menu/defaults'
const THEMING = '/index.php/settings/admin/theming'

test.describe('the create and contacts switches with the classic menu', () => {
	test.describe.configure({ mode: 'serial', timeout: 120_000 })

	let admin: Page
	let close: () => Promise<void>
	let before: Record<string, unknown> = {}

	test.beforeAll(async ({ browser }: { browser: Browser }) => {
		const ctx = await adminContext(browser)
		admin = await ctx.newPage()
		close = () => ctx.close()
		await admin.goto(THEMING, { waitUntil: 'domcontentloaded' })
		const read = await api(admin, 'GET', SETTINGS)
		expect(read.status).toBe(200)
		before = read.json.defaults ?? {}
	})

	test.afterAll(async () => {
		if (admin) {
			await api(admin, 'DELETE', DEFAULTS)
			await api(admin, 'POST', DEFAULTS, { settings: before })
		}
		await close?.()
	})

	async function layoutPanel(style: string) {
		expect((await api(admin, 'DELETE', DEFAULTS)).status).toBe(200)
		const res = await api(admin, 'POST', DEFAULTS, { settings: { style } })
		expect(res.status, JSON.stringify(res.json)).toBe(200)
		// A hash-only goto would not reload the page the template was drawn for.
		await admin.goto('/index.php/settings/user', {
			waitUntil: 'domcontentloaded',
		})
		await admin.goto(THEMING + '#layout', { waitUntil: 'domcontentloaded' })
		const panel = admin.locator('[data-thematiq-panel="layout"]')
		await expect(panel).toBeVisible({ timeout: 30_000 })
		return panel
	}

	test('with the classic menu the create switches are disabled with a note and the contacts switch is not', async () => {
		const panel = await layoutPanel('classic')

		// THEN both create switches are disabled and say why…
		for (const name of [
			'Create button in the top bar',
			'Create row in the apps menu',
		]) {
			await expect(panel.getByRole('switch', { name })).toBeDisabled()
		}
		await expect(panel.locator('#thematiq-create-switches-classic')).toHaveText(
			'Only with the workplace menu.',
		)
		// …AND the contacts button switch stays enabled.
		await expect(
			panel.getByRole('switch', { name: 'Contacts button in the top bar' }),
		).toBeEnabled()
	})

	test('with the workplace menu all three switches are enabled and there is no note', async () => {
		const panel = await layoutPanel('workplace')

		for (const name of [
			'Create button in the top bar',
			'Create row in the apps menu',
			'Contacts button in the top bar',
		]) {
			await expect(panel.getByRole('switch', { name })).toBeEnabled()
		}
		await expect(panel.locator('#thematiq-create-switches-classic')).toHaveCount(
			0,
		)
	})
})
