/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Components and tokens: a note above the first token row says Nextcloud's
 * base tokens are locked and why, and "Also edit Nextcloud's base tokens"
 * opens them after the warning and says so. Nothing is saved: the unlock is
 * client state, and the page is left without it.
 */
import { test, expect } from '@playwright/test'

const THEMING_URL = '/settings/admin/theming'

test.describe('admin-settings: the locked base tokens', () => {
	test(
		// @e2e admin-settings::the-locked-base-tokens-say-why-above-the-rows
		'a note above the first row says the base tokens are locked and the switch opens them',
		async ({ page }) => {
			await page.goto(THEMING_URL + '#components')
			const note = page.locator('.nldesign-base-lock')
			await expect(note).toBeVisible({ timeout: 30_000 })
			await expect(note).toHaveAttribute('role', 'note')
			const text = page.locator('#nldesign-base-lock-text')
			await expect(text).toContainText(
				"Nextcloud's base tokens, the greyed-out rows, are locked",
			)
			await expect(text).toContainText(
				'a change to one reaches every page, not one component',
			)

			// The note sits above the first token row, not below the list.
			const above = await page.evaluate(() => {
				const lock = document.querySelector('.nldesign-base-lock')
				const row = document.querySelector('.nldesign-token-row')
				if (lock === null || row === null) return null
				return Boolean(
					lock.compareDocumentPosition(row)
					& Node.DOCUMENT_POSITION_FOLLOWING,
				)
			})
			expect(above, 'the note comes before the first token row').toBe(true)

			// The switch is named and described by the note.
			const box = page.locator('#nldesign-base-unlock')
			await expect(box).toHaveAttribute(
				'aria-describedby',
				'nldesign-base-lock-text',
			)
			await expect(
				page.locator('label[for="nldesign-base-unlock"]'),
			).toHaveText("Also edit Nextcloud's base tokens")
			await expect(box).not.toBeChecked()

			// After the warning the rows open and the note says so.
			await page.locator('label[for="nldesign-base-unlock"]').click()
			const dialog = page.locator('dialog[open]')
			await expect(dialog).toBeVisible()
			await dialog
				.locator('.thematiq-admin-dialog__foot button')
				.last()
				.click()
			await expect(box).toBeChecked()
			await expect(text).toContainText(
				"Nextcloud's base tokens are open: a change to one reaches every page, not one component",
			)
		},
	)
})
