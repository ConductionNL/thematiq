/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/custom-token-sets/spec.md
 *
 * What the own-sets panel does with an upload that went through: it names the
 * format, leaves the picker's selection alone, detects the real format from
 * the content, clips an out-of-gamut colour with a report, and stays quiet on
 * a compliant file. Also what deleting an inactive set leaves untouched.
 */
import { test, expect, type Locator, type Page } from '@playwright/test'

import { removeE2eCustomSets } from './_fixtures'

const THEMING_URL = '/settings/admin/theming#own-sets'
const RESULT = '#nldesign-upload-result .thematiq-upload-result'
const PICKER = '#nldesign-token-set-select'

async function upload(
	page: Page,
	name: string,
	file: string,
	body: string,
	mimeType = 'application/json',
): Promise<void> {
	await page.goto(THEMING_URL)
	await page.waitForLoadState('domcontentloaded')
	await page.fill('#nldesign-upload-name', name)
	await page.locator('#nldesign-upload-input').setInputFiles({
		name: file,
		mimeType,
		buffer: Buffer.from(body),
	})
}

function rowOf(page: Page, name: string): Locator {
	return page.locator('.nldesign-custom-set-row', { hasText: name })
}

const CSS_OK =
	':root { --nldesign-color-primary: #154273; --nldesign-color-primary-text: #ffffff; }'

test.describe('custom-token-set-upload-outcomes', () => {
	test.beforeAll(async ({ browser }) => {
		await removeE2eCustomSets(browser)
	})

	test.afterEach(async ({ browser }) => {
		await removeE2eCustomSets(browser)
	})

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#an-upload-names-its-format
		'A JSON upload that declares version 3 is listed as v3, uploaded as W3C Design Tokens JSON',
		async ({ page }) => {
			const name = 'E2E Format ' + Date.now()
			await upload(
				page,
				name,
				'format.json',
				JSON.stringify({
					$version: '3',
					color: {
						primary: { $value: '#154273', $type: 'color' },
						'primary-text': { $value: '#ffffff', $type: 'color' },
					},
				}),
			)

			const row = rowOf(page, name)
			await expect(row).toBeVisible({ timeout: 10000 })
			await expect(row).toContainText('v3, uploaded as W3C Design Tokens JSON')
			await expect(row).toContainText('File')
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#upload-does-not-select-or-apply
		'An upload leaves the selected set alone, opens no dialog and says where the set is',
		async ({ page }) => {
			await page.goto(THEMING_URL)
			await page.waitForLoadState('domcontentloaded')
			const before = await page.locator(PICKER).inputValue()

			const name = 'E2E Unselected ' + Date.now()
			await page.fill('#nldesign-upload-name', name)
			await page.locator('#nldesign-upload-input').setInputFiles({
				name: 'unselected.css',
				mimeType: 'text/css',
				buffer: Buffer.from(CSS_OK),
			})

			await expect(
				page
					.getByText(
						'Token set uploaded — it is now in the dropdown. Select it to apply it.',
					)
					.first(),
			).toBeVisible({ timeout: 10000 })
			await expect(rowOf(page, name)).toBeVisible()
			await expect(page.locator(PICKER)).toHaveValue(before)
			await expect(page.locator('[role="dialog"]')).toHaveCount(0)
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#a-file-whose-content-contradicts-its-extension-is-handled-by-content
		'A tokens.json whose content is CSS is imported as CSS, not refused as JSON',
		async ({ page }) => {
			const name = 'E2E Contradiction ' + Date.now()
			await upload(
				page,
				name,
				'tokens.json',
				CSS_OK + ' :root { --utrecht-button-border-radius: 4px; }',
			)

			await expect(
				page.locator(`${RESULT} .thematiq-upload-result__pill--pass`),
			).toHaveText('Uploaded', { timeout: 10000 })
			const row = rowOf(page, name)
			await expect(row).toContainText('Uploaded as NL Design CSS')
			await expect(row).not.toContainText('W3C Design Tokens JSON')
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#a-display-p3-colour-outside-srgb-is-clipped-and-reported
		'An out-of-gamut display-p3 colour is reported as clipped to sRGB',
		async ({ page }) => {
			const name = 'E2E Gamut ' + Date.now()
			await upload(
				page,
				name,
				'p3.json',
				JSON.stringify({
					color: {
						primary: {
							$value: {
								colorSpace: 'display-p3',
								components: [1, 0, 0],
							},
							$type: 'color',
						},
					},
				}),
			)

			const result = page.locator(RESULT)
			await expect(result).toBeVisible({ timeout: 10000 })
			const report = result.locator('table tbody tr', {
				hasText: 'color.primary',
			})
			await expect(report).toHaveCount(1)
			await expect(report).toContainText('outside the sRGB range')
			await expect(report).toContainText('clipped to the nearest sRGB value')
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#compliant-upload-produces-no-warnings
		// @e2e openspec/specs/custom-token-sets/spec.md#legitimate-values-with-no-injection-characters-still-succeed
		'A compliant upload with a component token succeeds with no contrast warning',
		async ({ page }) => {
			const name = 'E2E Compliant ' + Date.now()
			await upload(
				page,
				name,
				'compliant.css',
				CSS_OK + ' :root { --utrecht-button-border-radius: 4px; }',
				'text/css',
			)

			await expect(
				page.locator(`${RESULT} .thematiq-upload-result__pill--pass`),
			).toHaveText('Uploaded', { timeout: 10000 })
			const row = rowOf(page, name)
			await expect(row).toBeVisible()
			await expect(row.locator('.nldesign-badge--warning')).toHaveCount(0)
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#deleting-an-inactive-set
		'Deleting an inactive set removes its picker option and leaves the page stylesheets alone',
		async ({ page }) => {
			const name = 'E2E Inactive ' + Date.now()
			await upload(page, name, 'inactive.css', CSS_OK, 'text/css')
			const row = rowOf(page, name)
			await expect(row).toBeVisible({ timeout: 10000 })
			const option = page.locator(
				`${PICKER} option[value^="custom-e2e-inactive"]`,
			)
			await expect(option).toHaveCount(1)

			const sheets = () =>
				page.evaluate(() =>
					Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
						.map((l) => l.getAttribute('href'))
						.sort(),
				)
			const before = await sheets()

			await row.getByRole('button', { name: /^Actions for / }).click()
			await row.getByRole('button', { name: 'Delete', exact: true }).click()
			await page
				.locator('#thematiq-delete-custom-set-dialog')
				.getByRole('button', { name: 'Delete token set', exact: true })
				.click()
			await expect(row).toBeHidden({ timeout: 10000 })

			await expect(option).toHaveCount(0)
			expect(await sheets()).toEqual(before)
		},
	)
})
