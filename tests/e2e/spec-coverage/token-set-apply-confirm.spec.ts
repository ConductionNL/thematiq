/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The apply dialog's Apply action on a live instance
 * (openspec/specs/token-set-apply-dialog/spec.md, Requirements: Apply Action,
 * Token Set Applied Together With Overrides): from rijkshuisstijl the admin
 * picks utrecht, leaves one row unticked and applies. The ticked values are
 * POSTed to the overrides endpoint, the dialog closes, the stored token set
 * becomes utrecht and the dropdown shows it after a reload. withThemeState()
 * starts from rijkshuisstijl with an empty overrides file and puts the token
 * set and overrides back in a `finally`.
 */
import { test, expect, type Page } from '@playwright/test'

import { activeTokenSet } from './_fixtures'
import { withThemeState } from './_theme-state'

const THEMING_URL = '/settings/admin/theming'
const SELECT = '#nldesign-token-set-select'
const DIALOG = '#nldesign-apply-dialog-overlay'

/** Close the theming sync offer the page may open on load. */
async function dismissSyncOffer(page: Page): Promise<void> {
	await page.waitForTimeout(1500)
	const offer = page.locator('#nldesign-theming-dialog-overlay')
	if (await offer.isVisible().catch(() => false)) {
		await offer.locator('.nldesign-dialog-cancel').first().click()
		await expect(offer).not.toBeVisible({ timeout: 5_000 })
	}
}

test.describe('token-set apply dialog: Apply', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e token-set-apply-dialog::admin-applies-selected-changes
	// @e2e token-set-apply-dialog::active-token-set-in-config-after-apply
	test('applies the ticked values, closes, and stores utrecht as the token set', async ({
		browser,
		page,
	}) => {
		await withThemeState(
			browser,
			{ tokenSet: 'rijkshuisstijl', overrides: {} },
			async () => {
				await page.goto(THEMING_URL)
				await page.waitForSelector(SELECT, { timeout: 30_000 })
				await dismissSyncOffer(page)
				expect(await page.locator(SELECT).inputValue()).toBe(
					'rijkshuisstijl',
				)

				await page.locator(SELECT).selectOption('utrecht')
				const dialog = page.locator(DIALOG)
				await expect(dialog).toBeVisible({ timeout: 15_000 })

				const boxes = dialog.locator('input[type="checkbox"][data-token]')
				const rows = await boxes.count()
				expect(rows, 'utrecht differs from rijkshuisstijl').toBeGreaterThan(
					1,
				)
				const left = await boxes.first().getAttribute('data-token')
				await boxes.first().uncheck()
				const ticked = await dialog
					.locator('input[type="checkbox"][data-token]:checked')
					.evaluateAll((els) =>
						els.map(
							(e) => (e as HTMLInputElement).dataset.token as string,
						),
					)
				expect(ticked).toHaveLength(rows - 1)

				const post = page.waitForRequest(
					(r) =>
						r.method() === 'POST'
						&& r.url().includes('/apps/thematiq/settings/overrides'),
					{ timeout: 20_000 },
				)
				await dialog.locator('.nldesign-dialog-confirm').first().click()
				const body = JSON.parse((await post).postData() ?? '{}')
				const sent = Object.keys(body.overrides ?? {})
				for (const token of ticked) expect(sent).toContain(token)
				expect(sent).not.toContain(left)

				await expect(dialog).not.toBeVisible({ timeout: 20_000 })
				await expect
					.poll(async () => (await activeTokenSet(page)).tokenSet, {
						timeout: 20_000,
					})
					.toBe('utrecht')

				await page.goto(THEMING_URL)
				await page.waitForSelector(SELECT, { timeout: 30_000 })
				expect(await page.locator(SELECT).inputValue()).toBe('utrecht')
			},
		)
	})
})
