/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/custom-token-sets/spec.md
 *
 * A dangerous value is refused as a whole, in CSS under a name the whitelist skips and in W3C
 * Design Tokens JSON: the result names the property and nothing is saved.
 */
import { test, expect, type Page } from '@playwright/test'

import { api, removeE2eCustomSets } from './_fixtures'

const THEMING_URL = '/settings/admin/theming#own-sets'
const RESULT = '#nldesign-upload-result'

async function paste(page: Page, name: string, body: string): Promise<void> {
	await page.goto(THEMING_URL)
	await page.waitForLoadState('domcontentloaded')
	await page.fill('#nldesign-upload-name', name)
	await page.fill('#nldesign-upload-content', body)
	await page.click('#nldesign-convert-btn')
}

test.describe('custom-token-set-upload-gate', () => {
	test.beforeAll(async ({ browser }) => {
		await removeE2eCustomSets(browser)
	})

	test.afterEach(async ({ browser }) => {
		await removeE2eCustomSets(browser)
	})

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#a-dangerous-construct-that-survives-normalisation-is-a-hard-422
		'A dangerous value under a name the whitelist skips is refused as a whole, naming the property, and nothing is saved',
		async ({ page }) => {
			for (const [value, hint] of [
				['expression(alert(1))', 'expression'],
				['javascript:alert(1)', 'javascript'],
				['<b>x</b>', 'markup'],
			]) {
				const name = 'E2E Hard ' + hint + ' ' + Date.now()
				await paste(
					page,
					name,
					`:root { --utrecht-colorPrimary: ${value}; --nldesign-color-primary: #154273; }`,
				)
				const result = page.locator(RESULT)
				await expect(result).toContainText('(422)', { timeout: 20000 })
				await expect(result).toContainText('Nothing was saved.')
				await expect(result).toContainText('--utrecht-colorPrimary')
				await expect(result).toContainText('forbidden value')
				const sets = (
					await api(
						page,
						'GET',
						'/apps/thematiq/settings/tokensets/custom',
					)
				).json.sets as Array<{ name: string }>
				expect(sets.some((s) => s.name === name)).toBe(false)
			}
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#the-w3c-design-tokens-path-is-gated-identically
		'A W3C Design Tokens upload with a dangerous mapped value is refused like CSS',
		async ({ page }) => {
			const name = 'E2E Hard Json ' + Date.now()
			await paste(
				page,
				name,
				JSON.stringify({
					color: {
						primary: { $value: 'javascript:alert(1)', $type: 'color' },
					},
				}),
			)
			const result = page.locator(RESULT)
			await expect(result).toContainText('(422)', { timeout: 20000 })
			await expect(result).toContainText('Nothing was saved.')
			await expect(result).toContainText('forbidden value')
			const sets = (
				await api(page, 'GET', '/apps/thematiq/settings/tokensets/custom')
			).json.sets as Array<{ name: string }>
			expect(sets.some((s) => s.name === name)).toBe(false)
		},
	)
})
