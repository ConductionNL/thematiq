/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/custom-token-sets/spec.md
 *
 * Three edges of the own-sets panel: pasted content over the size limit is refused and
 * nothing is saved; when the catalogue cannot be re-read after an upload the admin is
 * asked to reload, and the set is stored all the same; a bundle whose set carries an
 * origin the app never writes comes in without any origin, and cannot put markup in the
 * own sets table.
 */
import { test, expect, type Page } from '@playwright/test'

import { api, removeE2eCustomSets } from './_fixtures'

const THEMING_URL = '/settings/admin/theming#own-sets'
const RESULT = '#nldesign-upload-result'
const OK_CSS =
	':root { --nldesign-color-primary: #154273; --nldesign-color-primary-text: #ffffff; }'

async function open(page: Page): Promise<void> {
	await page.goto(THEMING_URL)
	await page.waitForLoadState('domcontentloaded')
}

async function customSets(
	page: Page,
): Promise<Array<{ id: string; name: string; origin?: unknown }>> {
	const res = await api(page, 'GET', '/apps/thematiq/settings/tokensets/custom')
	const json = res.json
	return Array.isArray(json) ? json : (json?.sets ?? json?.tokenSets ?? [])
}

test.describe('custom-token-set-paste-and-bundle', () => {
	test.beforeAll(async ({ browser }) => {
		await removeE2eCustomSets(browser)
	})

	test.afterEach(async ({ browser }) => {
		await removeE2eCustomSets(browser)
	})

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#pasted-content-over-the-size-limit-is-refused
		'Pasted content over 512 KB is refused with the size limit and nothing is saved',
		async ({ page }) => {
			await open(page)
			const name = 'E2E Big Paste ' + Date.now()
			await page.fill('#nldesign-upload-name', name)
			await page.fill(
				'#nldesign-upload-content',
				OK_CSS + '/*' + 'x'.repeat(600 * 1024) + '*/',
			)
			await page.click('#nldesign-convert-btn')

			const result = page.locator(RESULT)
			await expect(result).toContainText(
				'Pasted content exceeds the 512 KB size limit.',
				{
					timeout: 15000,
				},
			)
			await expect(result).toContainText('(413)')
			await expect(result).toContainText('Nothing was saved.')
			await expect(
				page.locator('#nldesign-custom-set-list'),
			).not.toContainText(name)
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#catalogue-refresh-fails
		'When the catalogue cannot be re-read after an upload, the admin is asked to reload and the set is stored',
		async ({ page }) => {
			await open(page)
			const name = 'E2E No Catalogue ' + Date.now()
			// Only the read of the selectable catalogue fails; the upload and the own-sets list work.
			await page.route(
				/\/apps\/thematiq\/settings\/tokensets(\?.*)?$/,
				(route) => {
					if (route.request().method() === 'GET') {
						return route.fulfill({
							status: 500,
							contentType: 'text/html',
							body: 'Internal Server Error',
						})
					}
					return route.continue()
				},
			)
			await page.fill('#nldesign-upload-name', name)
			await page.fill('#nldesign-upload-content', OK_CSS)
			await page.click('#nldesign-convert-btn')

			await expect(
				page.getByText('Token set uploaded. Reload the page to apply it.'),
			).toBeVisible({ timeout: 15000 })
			await expect(page.locator('#nldesign-custom-set-list')).toContainText(
				name,
				{
					timeout: 15000,
				},
			)
			await page.unroute(/\/apps\/thematiq\/settings\/tokensets(\?.*)?$/)
			expect((await customSets(page)).some((s) => s.name === name)).toBe(true)
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#a-bundle-cannot-put-text-in-the-table
		'A bundle set with a hostile origin is stored without an origin and shows no markup',
		async ({ page }) => {
			await open(page)
			const exported = await api(
				page,
				'GET',
				'/apps/thematiq/settings/config/export',
			)
			expect(exported.status).toBe(200)
			const bundle = exported.json
			const name = 'E2E Evil Origin ' + Date.now()
			const slug = 'e2e-evil-origin-' + Date.now()
			bundle.customTokenSets = [
				...(bundle.customTokenSets ?? []),
				{
					id: 'custom-' + slug,
					name,
					origin: { kind: '<b>evil</b>' },
					css: OK_CSS,
				},
			]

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
			await page.waitForTimeout(2500)

			await open(page)
			const row = page.locator('.nldesign-custom-set-row', { hasText: name })
			await expect(row).toBeVisible({ timeout: 15000 })
			await expect(row.locator('b')).toHaveCount(0)
			await expect(row).not.toContainText('evil')
			await expect(row).not.toContainText('uploaded as')

			const stored = (await customSets(page)).find((s) => s.name === name)
			expect(stored).toBeTruthy()
			expect(stored?.origin).toBeUndefined()
		},
	)
})
