/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/custom-token-sets/spec.md
 *
 * What an admin sees after uploading a W3C Design Tokens (DTCG) JSON document
 * in the own-sets panel: the refusal of a malformed or zero-yield file, the
 * diagnostics of a partly mappable one, the package version, and the set
 * appearing in the picker without a reload.
 */
import { test, expect, type Page } from '@playwright/test'

import { removeE2eCustomSets } from './_fixtures'

const THEMING_URL = '/settings/admin/theming#own-sets'
const RESULT = '#nldesign-upload-result'

/** A DTCG document with one mappable colour, plus what the test adds. */
function dtcg(extra: Record<string, unknown> = {}): string {
	return JSON.stringify({
		color: {
			brand: { $value: '#154273', $type: 'color' },
			text: { $value: '#ffffff', $type: 'color' },
		},
		...extra,
	})
}

/** Upload a JSON file under a set name through the panel's hidden input. */
async function upload(
	page: Page,
	name: string,
	body: string,
	file = 'tokens.json',
): Promise<void> {
	await page.goto(THEMING_URL)
	await page.waitForLoadState('domcontentloaded')
	await page.fill('#nldesign-upload-name', name)
	await page.locator('#nldesign-upload-input').setInputFiles({
		name: file,
		mimeType: 'application/json',
		buffer: Buffer.from(body),
	})
}

test.describe('custom-token-set-dtcg-import', () => {
	test.beforeAll(async ({ browser }) => {
		await removeE2eCustomSets(browser)
	})

	test.afterEach(async ({ browser }) => {
		await removeE2eCustomSets(browser)
	})

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#malformed-json-is-rejected
		'A malformed JSON file is refused with a parse message and saves nothing',
		async ({ page }) => {
			const name = 'E2E Malformed ' + Date.now()
			await upload(page, name, '{ "color": { oops', 'broken.json')

			const refused = page.locator(
				`${RESULT} .thematiq-upload-result--refused`,
			)
			await expect(refused).toBeVisible({ timeout: 10000 })
			await expect(refused.locator('strong')).toHaveText(
				'broken.json was refused (422). Nothing was saved.',
			)
			await expect(refused).toContainText(
				'is not a theme this app can convert',
			)
			await expect(
				page.locator('#nldesign-custom-set-list'),
			).not.toContainText(name)
			await expect(
				page.locator(
					`#nldesign-token-set-select option[value^="custom-e2e-malformed"]`,
				),
			).toHaveCount(0)
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#zero-yield-import-fails-actionably
		'A valid document that maps to nothing is refused and lists why per token',
		async ({ page }) => {
			const name = 'E2E Zero ' + Date.now()
			await upload(
				page,
				name,
				JSON.stringify({
					foo: { bar: { $value: 'hello', $type: 'string' } },
				}),
				'zero.json',
			)

			const refused = page.locator(
				`${RESULT} .thematiq-upload-result--refused`,
			)
			await expect(refused).toBeVisible({ timeout: 10000 })
			await expect(refused.locator('strong')).toHaveText(
				'zero.json was refused (422). Nothing was saved.',
			)
			await expect(refused).toContainText(
				'Nothing in this document maps onto a Nextcloud token.',
			)
			const diagnosis = refused.locator('table tbody tr', {
				hasText: 'foo.bar',
			})
			await expect(diagnosis).toHaveCount(1)
			await expect(diagnosis).toContainText('unmapped')
			await expect(
				page.locator('#nldesign-custom-set-list'),
			).not.toContainText(name)
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#dangling-alias-is-reported-with-its-missing-target
		// @e2e openspec/specs/custom-token-sets/spec.md#mixed-quality-package-yields-one-aggregated-diagnosis
		'A dangling alias and unmapped tokens are each listed once and the upload still succeeds',
		async ({ page }) => {
			const name = 'E2E Mixed ' + Date.now()
			await upload(
				page,
				name,
				dtcg({
					link: { $value: '{does.not.exist}', $type: 'color' },
					comp: { gap: { $value: '4px', $type: 'dimension' } },
				}),
				'mixed.json',
			)

			const result = page.locator(`${RESULT} .thematiq-upload-result`)
			await expect(result).toBeVisible({ timeout: 10000 })
			await expect(
				result.locator('.thematiq-upload-result__pill--pass'),
			).toHaveText('Uploaded')

			const dangling = result.locator('table tbody tr', { hasText: 'link' })
			await expect(dangling).toHaveCount(1)
			await expect(dangling).toContainText('Alias target does not exist')
			const unmapped = result.locator('table tbody tr', {
				hasText: 'comp.gap',
			})
			await expect(unmapped).toHaveCount(1)
			// The dangling token never becomes a declaration of the saved set.
			await expect(page.locator('#nldesign-custom-set-list')).toContainText(
				name,
			)
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#alias-cycle-produces-an-actionable-per-token-error
		'An alias cycle fails its tokens only; the valid token is imported',
		async ({ page }) => {
			const name = 'E2E Cycle ' + Date.now()
			await upload(
				page,
				name,
				dtcg({
					a: { x: { $value: '{b.y}', $type: 'color' } },
					b: { y: { $value: '{a.x}', $type: 'color' } },
				}),
				'cycle.json',
			)

			const result = page.locator(`${RESULT} .thematiq-upload-result`)
			await expect(result).toBeVisible({ timeout: 10000 })
			await expect(
				result.locator('.thematiq-upload-result__pill--pass'),
			).toHaveText('Uploaded')
			// The panel names each token of the cycle with its reason (it does
			// not print the joined path the API returns).
			for (const path of ['a.x', 'b.y']) {
				const row = result.locator('table tbody tr', { hasText: path })
				await expect(row).toHaveCount(1)
				await expect(row).toContainText('Alias cycle detected')
			}
			await expect(page.locator('#nldesign-custom-set-list')).toContainText(
				name,
			)
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#unmapped-dtcg-tokens-degrade-to-skipped-counts
		'Unmapped tokens degrade to skipped counts in the upload summary',
		async ({ page }) => {
			const name = 'E2E Skipped ' + Date.now()
			await upload(
				page,
				name,
				dtcg({
					comp: {
						gap: { $value: '4px', $type: 'dimension' },
						pad: { $value: '8px', $type: 'dimension' },
					},
				}),
				'skipped.json',
			)

			const summary = page.locator(
				`${RESULT} .thematiq-upload-result__summary`,
			)
			await expect(summary).toBeVisible({ timeout: 10000 })
			// color.brand has no Nextcloud role either: 1 imported, 3 skipped.
			await expect(summary).toContainText('1 tokens imported, 3 skipped')
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#declared-package-version-is-recorded-and-listed
		'A declared $version is shown in the upload result and the set list',
		async ({ page }) => {
			const name = 'E2E Versioned ' + Date.now()
			await upload(page, name, dtcg({ $version: '2.3.1' }), 'versioned.json')

			const result = page.locator(`${RESULT} .thematiq-upload-result`)
			await expect(result).toContainText('Package version: 2.3.1', {
				timeout: 10000,
			})
			const row = page.locator('.nldesign-custom-set-row', { hasText: name })
			await expect(row).toBeVisible({ timeout: 10000 })
			await expect(row).toContainText('v2.3.1')
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#version-less-package-stores-no-fabricated-version
		'A package without a version shows no version anywhere',
		async ({ page }) => {
			const name = 'E2E Unversioned ' + Date.now()
			await upload(page, name, dtcg(), 'unversioned.json')

			const result = page.locator(`${RESULT} .thematiq-upload-result`)
			await expect(result).toBeVisible({ timeout: 10000 })
			await expect(result).not.toContainText('Package version')
			const row = page.locator('.nldesign-custom-set-row', { hasText: name })
			await expect(row).toBeVisible({ timeout: 10000 })
			await expect(row).not.toContainText(/\bv\d/)
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#option-appears-after-upload
		'The uploaded set joins the picker in alphabetical order without a reload',
		async ({ page }) => {
			const name = 'E2E Picker ' + Date.now()
			await page.goto(THEMING_URL)
			await page.waitForLoadState('domcontentloaded')
			await page.evaluate(() => {
				;(window as unknown as { __noReload: boolean }).__noReload = true
			})
			await page.fill('#nldesign-upload-name', name)
			await page.locator('#nldesign-upload-input').setInputFiles({
				name: 'picker.json',
				mimeType: 'application/json',
				buffer: Buffer.from(dtcg()),
			})

			const option = page.locator(
				`#nldesign-token-set-select option[value^="custom-e2e-picker"]`,
			)
			await expect(option).toHaveCount(1, { timeout: 10000 })
			await expect(option).toHaveText(name)
			await expect(option).toHaveAttribute('data-design-system', /.+/)

			// Alphabetical among the own sets, and the page did not reload.
			const labels = await page
				.locator('#nldesign-token-set-select option[value^="custom-"]')
				.allTextContents()
			expect(labels).toEqual(
				[...labels].sort((a, b) =>
					a.localeCompare(b, undefined, { sensitivity: 'base' }),
				),
			)
			expect(
				await page.evaluate(
					() => (window as unknown as { __noReload?: boolean }).__noReload,
				),
			).toBe(true)
		},
	)
})
