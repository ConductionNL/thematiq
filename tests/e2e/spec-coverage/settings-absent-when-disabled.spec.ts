/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/admin-settings/spec.md
 *
 * With Thematiq disabled, the Theming admin page shows no Thematiq section and
 * loads nothing from the app. The test disables the app through the
 * provisioning API, reads the page, and always enables the app again.
 */
import { expect, test } from '@playwright/test'
import { adminContext } from './_fixtures'

const APP_URL = '/ocs/v2.php/cloud/apps/thematiq?format=json'
// Enabling an app asks for a recent password confirmation, which a session cookie does
// not carry; the administrator's credentials (as global-setup uses them) do.
const OCS = {
	'OCS-APIRequest': 'true',
	Authorization:
		'Basic '
		+ Buffer.from(
			`${process.env.NC_ADMIN_USER ?? 'admin'}:${process.env.NC_ADMIN_PASS ?? 'admin'}`,
		).toString('base64'),
}

// @e2e admin-settings::settings-panel-is-absent-when-app-is-disabled
test('the Theming page has no Thematiq section and no Thematiq stylesheet while the app is disabled', async ({
	browser,
}) => {
	const context = await adminContext(browser)
	const page = await context.newPage()
	try {
		// Enabled first, so the assertions below prove the disable, not a page that never had the section.
		await page.goto('/index.php/settings/admin/theming')
		await expect(page.locator('#thematiq-page-header')).toHaveCount(1)

		const disabled = await page.request.delete(APP_URL, { headers: OCS })
		expect(disabled.status(), 'disabling thematiq').toBe(200)

		await page.goto('/index.php/settings/admin/theming')
		await expect(page.locator('#thematiq-page-header')).toHaveCount(0)
		await expect(page.locator('[id^="thematiq-"]')).toHaveCount(0)
		const fromApp = await page.evaluate(() =>
			[
				...document.querySelectorAll(
					'link[rel="stylesheet"], style, script[src]',
				),
			]
				.map(
					(el) =>
						el.getAttribute('href')
						?? el.getAttribute('src')
						?? el.textContent
						?? '',
				)
				.filter(
					(ref) =>
						ref.includes('/thematiq/') || ref.includes('--nldesign-'),
				),
		)
		expect(fromApp, 'a stylesheet or script of thematiq still loads').toEqual([])
	} finally {
		const enabled = await page.request.post(APP_URL, { headers: OCS })
		expect(enabled.status(), 're-enabling thematiq').toBe(200)
		await context.close()
	}
})
