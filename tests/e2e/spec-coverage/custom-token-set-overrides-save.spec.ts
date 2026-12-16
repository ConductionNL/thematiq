/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/custom-token-sets/spec.md
 *
 * Where a token edit goes when it is saved: "Change the Nextcloud theme" writes overrides and
 * makes no token set; on a token set that is not Nextcloud's own the edit is saved without
 * the new-theme question.
 */
import { test, expect, type Page } from '@playwright/test'

import { api } from './_fixtures'
import { withThemeState } from './_theme-state'

const URL_COMPONENTS = '/settings/admin/theming#components'
const FIELD = '.nldesign-color-text:not([disabled]):visible'

async function customSetCount(page: Page): Promise<number> {
	const res = await api(page, 'GET', '/apps/thematiq/settings/tokensets/custom')
	return (res.json?.sets ?? []).length
}

async function overrides(page: Page): Promise<Record<string, string>> {
	const res = await api(page, 'GET', '/apps/thematiq/settings/overrides')
	return res.json?.overrides ?? {}
}

async function edit(page: Page, colour: string): Promise<string> {
	await page.goto(URL_COMPONENTS)
	await page.waitForLoadState('domcontentloaded')
	const field = page.locator(FIELD).first()
	await expect(field).toBeVisible({ timeout: 20000 })
	const token = (await field.getAttribute('data-token')) ?? ''
	await field.fill(colour)
	await field.dispatchEvent('input')
	await page.click('#nldesign-save-btn')
	return token
}

test.describe('custom-token-set-overrides-save', () => {
	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#changing-the-nextcloud-theme-saves-overrides
		'Change the Nextcloud theme saves the edit as an override and creates no token set',
		async ({ page, browser }) => {
			await withThemeState(
				browser,
				{ tokenSet: 'nextcloud', overrides: {} },
				async () => {
					await page.goto(URL_COMPONENTS)
					await page.waitForLoadState('domcontentloaded')
					const before = await customSetCount(page)
					const token = await edit(page, '#a1b2c3')
					const dialog = page.locator('dialog[open]')
					await expect(dialog).toContainText(
						'Save these changes as a new theme?',
					)
					await dialog
						.getByRole('button', { name: 'Change the Nextcloud theme' })
						.click()

					await expect(dialog).toHaveCount(0, { timeout: 20000 })
					await expect
						.poll(async () => (await overrides(page))[token], {
							timeout: 20000,
						})
						.toBe('#a1b2c3')
					expect(await customSetCount(page)).toBe(before)
				},
			)
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#the-question-only-comes-on-nextcloud-s-own-theme
		"On a token set that is not Nextcloud's own the new-theme question does not come; the edit is saved as an override",
		async ({ page, browser }) => {
			await withThemeState(
				browser,
				{ tokenSet: 'zuiddrecht', overrides: {} },
				async () => {
					await page.goto(URL_COMPONENTS)
					await page.waitForLoadState('domcontentloaded')
					const before = await customSetCount(page)
					const token = await edit(page, '#a1b2c3')
					// The question here is the overrides confirmation (spec drift: the spec says no question at all).
					const dialog = page.locator('dialog[open]')
					await expect(dialog).toContainText('Save 1 override?')
					await expect(dialog).not.toContainText('as a new theme')
					await expect(
						dialog.locator('#nldesign-save-newset-name'),
					).toHaveCount(0)
					await dialog
						.getByRole('button', { name: 'Save overrides' })
						.click()
					await expect(dialog).toHaveCount(0, { timeout: 20000 })
					await expect
						.poll(async () => (await overrides(page))[token], {
							timeout: 20000,
						})
						.toBe('#a1b2c3')
					expect(await customSetCount(page)).toBe(before)
				},
			)
		},
	)
})
