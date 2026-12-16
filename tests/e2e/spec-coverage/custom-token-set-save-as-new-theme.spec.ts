/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/custom-token-sets/spec.md
 *
 * Saving token edits made on Nextcloud's own theme: the question comes, "Save as new theme"
 * makes a named custom set that holds the edit and appears in the active set list without a
 * reload, a name already in use is refused with nothing saved, "Change the Nextcloud theme"
 * saves overrides and creates no set, and on any other set the edit is saved without the
 * question.
 */
import { test, expect, type Page } from '@playwright/test'

import { api, removeE2eCustomSets } from './_fixtures'

const URL_COMPONENTS = '/settings/admin/theming#components'
const FIELD = '.nldesign-color-text:not([disabled]):visible'
const NAME_INPUT = '#nldesign-save-newset-name'
const OK_CSS =
	':root { --nldesign-color-primary: #154273; --nldesign-color-primary-text: #ffffff; }'

async function sets(page: Page): Promise<Array<{ id: string; name: string }>> {
	const res = await api(page, 'GET', '/apps/thematiq/settings/tokensets/custom')
	return res.json?.sets ?? []
}

/** Open the components panel on the Nextcloud theme with one colour edited and Save pressed. */
async function editAndSave(page: Page, colour: string): Promise<string> {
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

test.describe('custom-token-set-save-as-new-theme', () => {
	test.beforeAll(async ({ browser }) => {
		await removeE2eCustomSets(browser)
	})

	test.afterEach(async ({ browser }) => {
		await removeE2eCustomSets(browser)
	})

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#edits-become-a-new-named-theme
		'Saving edits as a new theme creates a named custom set that is in the active set list without a reload',
		async ({ page }) => {
			const name = 'E2E Edits Theme ' + Date.now()
			await editAndSave(page, '#a1b2c3')
			const dialog = page.locator('dialog[open]')
			await expect(dialog).toContainText('Save these changes as a new theme?')
			await dialog.locator(NAME_INPUT).fill(name)
			await dialog.getByRole('button', { name: 'Save as new theme' }).click()

			await expect(
				page.getByText(`Theme "${name}" created and applied.`),
			).toBeVisible({
				timeout: 20000,
			})
			await expect(
				page.locator('#nldesign-token-set-select option', { hasText: name }),
			).toHaveCount(1)
			expect(page.url()).toContain('#components')
			expect((await sets(page)).some((s) => s.name === name)).toBe(true)
		},
	)

	test(
		// @e2e openspec/specs/custom-token-sets/spec.md#a-name-already-in-use-is-refused
		'A name already in use is refused and nothing is saved',
		async ({ page }) => {
			const name = 'E2E Taken ' + Date.now()
			await page.goto('/settings/admin/theming#own-sets')
			await page.waitForLoadState('domcontentloaded')
			await page.fill('#nldesign-upload-name', name)
			await page.fill('#nldesign-upload-content', OK_CSS)
			await page.click('#nldesign-convert-btn')
			await expect(page.locator('#nldesign-custom-set-list')).toContainText(
				name,
				{
					timeout: 20000,
				},
			)
			const before = (await sets(page)).length

			await editAndSave(page, '#a1b2c3')
			const dialog = page.locator('dialog[open]')
			await dialog.locator(NAME_INPUT).fill(name)
			await dialog.getByRole('button', { name: 'Save as new theme' }).click()

			// The question stays open and asks for another name.
			await expect(dialog).toBeVisible()
			await expect(dialog).toContainText('already exists')
			await expect(page.locator('#nldesign-save-status')).toHaveText(
				/unsaved/i,
			)
			const after = await sets(page)
			expect(after.length).toBe(before)
			expect(after.filter((s) => s.name === name)).toHaveLength(1)
		},
	)
})
