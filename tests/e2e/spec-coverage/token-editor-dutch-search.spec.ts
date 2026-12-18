/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The token editor in Dutch: typing the component's own name ("datumkiezer")
 * shows every token of the date picker group. The admin's language is
 * switched to Dutch through the OCS user API and put back in a `finally`.
 *
 * @spec openspec/specs/token-editor-ui/spec.md
 */
import { Buffer } from 'node:buffer'

import { test, expect, request, type APIRequestContext } from '@playwright/test'

const THEMING = '/index.php/settings/admin/theming'
const ADMIN = process.env.NC_ADMIN_USER ?? 'admin'

/** An OCS context signed in with the admin's password. */
async function adminOcs(): Promise<APIRequestContext> {
	return request.newContext({
		baseURL: test.info().project.use.baseURL,
		extraHTTPHeaders: {
			'OCS-APIRequest': 'true',
			Authorization: `Basic ${Buffer.from(`${ADMIN}:${process.env.NC_ADMIN_PASS ?? 'admin'}`).toString('base64')}`,
		},
	})
}

test.describe('the token editor', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e token-editor-ui::search-by-component-name
	test('in Dutch, typing datumkiezer shows every token of the date picker group', async ({
		page,
	}) => {
		const ocs = await adminOcs()
		const me = await (
			await ocs.get(`/ocs/v2.php/cloud/users/${ADMIN}?format=json`)
		).json()
		const before = String(me?.ocs?.data?.language ?? '')
		try {
			const set = await ocs.put(
				`/ocs/v2.php/cloud/users/${ADMIN}?format=json`,
				{ form: { key: 'language', value: 'nl' } },
			)
			expect(set.ok(), `language: ${set.status()}`).toBe(true)

			await page.goto(THEMING + '#components', {
				waitUntil: 'domcontentloaded',
			})
			const search = page.locator('#nldesign-token-search')
			await expect(search).toBeAttached({ timeout: 30_000 })
			const datePicker = page.locator(
				'.nldesign-token-group[data-group="date-picker"]',
			)
			await expect(
				datePicker.locator('.nldesign-token-group-toggle'),
			).toContainText('Datumkiezer')

			// Every token of the group, counted with the group opened and no search.
			await datePicker.locator('.nldesign-token-group-toggle').click()
			const all = await datePicker
				.locator('.nldesign-token-row')
				.evaluateAll((rows) =>
					rows.map((r) => (r as HTMLElement).dataset.tokenRow ?? ''),
				)
			expect(all.length).toBeGreaterThan(1)

			await search.fill('datumkiezer')
			await expect(datePicker).toBeVisible()
			const shown = await datePicker
				.locator('.nldesign-token-row:visible')
				.evaluateAll((rows) =>
					rows.map((r) => (r as HTMLElement).dataset.tokenRow ?? ''),
				)
			expect(shown.sort()).toEqual([...all].sort())
		} finally {
			await ocs.put(`/ocs/v2.php/cloud/users/${ADMIN}?format=json`, {
				form: { key: 'language', value: before === '' ? 'en' : before },
			})
			await ocs.dispose()
		}
	})
})
