/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The apps menu state a Dutch reader's page carries (workplace-layout, "A token
 * set may group the apps menu"): a
 * set without the keys (Zuiddrecht) leaving the menu as it was.
 *
 * The page is seen by the test's own person, made and removed through the
 * provisioning API, because the admin's account names English. The token set
 * goes back through withThemeState().
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect, type Browser, type Page } from '@playwright/test'

import { confirmAdminPassword } from '../workflows/_helpers'
import { adminContext, loginAs } from './_fixtures'
import { withThemeState } from './_theme-state'

const USER = 'e2e-appmenu-nl'
const PASS = 'thematiq-e2e-app-menu-pw'

async function ocs(
	admin: Page,
	method: string,
	url: string,
	form: Record<string, string>,
): Promise<{ http: number; text: string }> {
	return admin.evaluate(
		async ({ method, url, form }) => {
			const res = await fetch(url, {
				method,
				headers: {
					requesttoken: (window as any).OC.requestToken,
					'OCS-APIRequest': 'true',
					'Content-Type': 'application/x-www-form-urlencoded',
				},
				body: new URLSearchParams(form).toString(),
			})
			return { http: res.status, text: await res.text() }
		},
		{ method, url, form },
	)
}

/** The apps menu state of a Files page, seen by a Dutch-speaking person. */
async function menuStateAsDutch(browser: Browser): Promise<Record<string, any>> {
	const adminCtx = await adminContext(browser)
	const admin = await adminCtx.newPage()
	await admin.goto('/index.php/apps/files/', { waitUntil: 'domcontentloaded' })
	await admin.waitForFunction(
		() => typeof (window as any).OC?.requestToken === 'string',
	)
	await confirmAdminPassword(admin)
	await ocs(admin, 'DELETE', `/ocs/v2.php/cloud/users/${USER}?format=json`, {})
	let session: { page: Page; close: () => Promise<void> } | null = null
	try {
		const made = await ocs(
			admin,
			'POST',
			'/ocs/v2.php/cloud/users?format=json',
			{
				userid: USER,
				password: PASS,
			},
		)
		expect(made.http, made.text).toBe(200)
		const lang = await ocs(
			admin,
			'PUT',
			`/ocs/v2.php/cloud/users/${USER}?format=json`,
			{ key: 'language', value: 'nl' },
		)
		expect(lang.http, lang.text).toBe(200)
		session = await loginAs(browser, USER, PASS)
		const page = session.page
		await page.goto('/index.php/apps/files/', { waitUntil: 'domcontentloaded' })
		return await page.evaluate(
			() =>
				(window as any).OCP?.InitialState?.loadState(
					'thematiq',
					'app-menu',
					null,
				) ?? {},
		)
	} finally {
		await session?.close()
		await ocs(admin, 'DELETE', `/ocs/v2.php/cloud/users/${USER}?format=json`, {})
		await adminCtx.close()
	}
}

test.describe('the apps menu state for a Dutch reader', () => {
	test.describe.configure({ mode: 'serial' })
	test.setTimeout(120_000)

	// @e2e workplace-layout::zuiddrechts-menu-is-unchanged
	test('a set without the menu keys draws no count, no title hint and folds nothing open', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const menu = await menuStateAsDutch(browser)
			expect(menu.count).toBeUndefined()
			expect(menu.hintPlace).toBeUndefined()
			expect(menu.externalOpen).toBeFalsy()
			expect(menu.settingsLabel).toBeUndefined()
		})
	})
})
