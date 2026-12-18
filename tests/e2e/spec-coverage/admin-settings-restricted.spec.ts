/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The /settings/* endpoints of the admin panel refuse a signed-in
 * non-admin, and a refused write changes nothing. Each refusal is paired with
 * an admin control arm, so a broken endpoint cannot pass as access control.
 * Uses a real logged-in non-admin session (see admin-only-enforcement.spec.ts
 * for why a token-less request proves nothing).
 */
import { test, expect, type Page } from '@playwright/test'

import {
	ensureNonAdminUser,
	loginAs,
	api,
	activeTokenSet,
	adminContext,
	NONADMIN_USER,
	NONADMIN_PASS,
} from './_fixtures'

const APP = '/index.php/apps/thematiq'

test.describe('admin-settings: endpoints restricted to admin', () => {
	let nonAdmin: { page: Page; close: () => Promise<void> }

	test.beforeAll(async ({ browser }) => {
		test.setTimeout(180_000)
		const adminCtx = await adminContext(browser)
		const adminPage = await adminCtx.newPage()
		await adminPage.goto('/settings/admin/theming', {
			waitUntil: 'domcontentloaded',
		})
		await ensureNonAdminUser(adminPage)
		await adminCtx.close()
		nonAdmin = await loginAs(browser, NONADMIN_USER, NONADMIN_PASS)
	})

	test.afterAll(async () => {
		await nonAdmin?.close()
	})

	test(
		// @e2e admin-settings::api-endpoints-restricted-to-admin-via-annotation
		'a non-admin is refused on /settings/* and nothing is saved',
		async ({ page }) => {
			await page.goto('/settings/user', { waitUntil: 'domcontentloaded' })
			await nonAdmin.page.goto('/settings/user', {
				waitUntil: 'domcontentloaded',
			})
			const before = JSON.stringify(await activeTokenSet(page))
			expect(before).toContain('"tokenSet":"')

			const reads = [
				`${APP}/settings/tokensets`,
				`${APP}/settings/tokenset-preview/amsterdam`,
			]
			for (const path of reads) {
				const refused = await api(nonAdmin.page, 'GET', path)
				expect(refused.status, `GET ${path} as non-admin`).toBe(403)
				const allowed = await api(page, 'GET', path)
				expect(allowed.status, `GET ${path} as admin`).not.toBe(403)
			}

			const write = await api(
				nonAdmin.page,
				'POST',
				`${APP}/settings/tokenset`,
				{
					tokenSet: 'amsterdam',
				},
			)
			expect(write.status, 'POST /settings/tokenset as non-admin').toBe(403)

			const after = JSON.stringify(await activeTokenSet(page))
			expect(after, 'a refused write must not change the active set').toBe(
				before,
			)
		},
	)
})
