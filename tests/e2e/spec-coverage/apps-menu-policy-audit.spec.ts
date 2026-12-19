/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A change of the administrator's personal policy for the apps menu is written
 * to the audit trail as a toggle change on `menu.personalPolicy`, with the old
 * and the new policy as JSON, and an imported configuration bundle carries the
 * policy (apps-menu-settings).
 *
 * The policy is put back to free in afterAll.
 *
 *   @e2e apps-menu-settings::a-changed-policy-is-audited
 *   @e2e apps-menu-settings::a-bundle-carries-the-policy
 *
 * @spec openspec/specs/apps-menu-settings/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { adminContext, api } from './_fixtures'

const DEFAULTS = '/index.php/apps/thematiq/app-menu/defaults'
const AUDIT = '/index.php/apps/thematiq/settings/audit?limit=50'
const FILES = '/index.php/apps/files/'
const THEMING = '/settings/admin/theming'
const SETTINGS = '/index.php/apps/thematiq/app-menu/settings'
const EXPORT = '/index.php/apps/thematiq/settings/config/export'

const setPolicy = (page: Page, personalPolicy: Record<string, string>) =>
	api(page, 'POST', DEFAULTS, { settings: { personalPolicy } })

test.describe('a changed apps menu policy is audited', () => {
	test.describe.configure({ mode: 'serial' })

	let page: Page
	let close: () => Promise<void>

	test.beforeAll(async ({ browser }) => {
		const ctx = await adminContext(browser)
		page = await ctx.newPage()
		close = () => ctx.close()
		await page.goto(FILES)
	})

	test.afterAll(async () => {
		if (page) {
			await setPolicy(page, {})
		}
		await close?.()
	})

	test('making pins additive leaves a toggle_changed entry with the old and new policy', async () => {
		const free = await setPolicy(page, {})
		expect(free.status).toBe(200)
		const made = await setPolicy(page, { pinned: 'additive' })
		expect(made.status).toBe(200)

		const log = await api(page, 'GET', AUDIT)
		expect(log.status).toBe(200)
		const entry = (log.json.entries as any[]).find(
			(e) =>
				e.action === 'toggle_changed'
				&& e.key === 'menu.personalPolicy'
				&& e.new === '{"pinned":"additive"}',
		)
		expect(entry, JSON.stringify(log.json.entries.slice(0, 5))).toBeTruthy()
		expect(entry.old).toBe('{}')
	})

	test('an imported bundle puts its personal policy in place', async () => {
		await setPolicy(page, {})
		await page.goto(THEMING)
		const exported = await api(page, 'GET', EXPORT)
		expect(exported.status).toBe(200)
		const bundle = exported.json
		bundle.appMenu = {
			...(bundle.appMenu ?? {}),
			personalPolicy: { pinned: 'additive', hidden: 'additive' },
		}

		await page.locator('#nldesign-config-bundle-input').setInputFiles({
			name: 'nldesign-config.json',
			mimeType: 'application/json',
			buffer: Buffer.from(JSON.stringify(bundle)),
		})
		const dialog = page.getByRole('dialog')
		await expect(dialog).toBeVisible({ timeout: 15000 })
		await dialog.getByRole('button', { name: /apply/i }).click()
		await page.waitForURL(/theming/, { timeout: 30000 })
		await page.waitForLoadState('domcontentloaded')

		await page.goto(FILES)
		const read = await api(page, 'GET', SETTINGS)
		expect(read.status).toBe(200)
		expect(read.json.policy).toMatchObject({
			pinned: 'additive',
			hidden: 'additive',
		})
	})
})
