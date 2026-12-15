/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Keyboard operation of the admin Theming page: the preview switch takes the
 * arrow keys, and the apply dialog traps Tab and closes on Escape with the
 * focus back on the select that opened it.
 *
 * Nothing is saved: the dialog is always closed again by Escape or Cancel.
 */
import { test, expect, type Page } from '@playwright/test'

const THEMING_URL = '/settings/admin/theming'
const OVERLAY = '#nldesign-apply-dialog-overlay'

/** Dismiss the theming-sync dialog when the page opens with one. */
async function dismissThemingSyncDialog(page: Page): Promise<void> {
	await page.waitForTimeout(1500)
	const sync = page.locator('#nldesign-theming-dialog-overlay')
	if (await sync.isVisible().catch(() => false)) {
		await sync.locator('.nldesign-dialog-cancel').first().click()
		await expect(sync).toBeHidden({ timeout: 5_000 })
	}
}

/** Open the apply dialog by picking a token set that changes tokens. */
async function openApplyDialog(page: Page): Promise<string> {
	await page.goto(THEMING_URL + '#general')
	const select = page.locator('#nldesign-token-set-select')
	await select.waitFor({ state: 'attached', timeout: 30_000 })
	await dismissThemingSyncDialog(page)
	const original = await select.inputValue()
	const values = await select
		.locator('option')
		.evaluateAll((options: Element[]) =>
			options.map((option) => (option as HTMLOptionElement).value),
		)
	for (const value of values) {
		if (value === original || value === '') continue
		await select.selectOption(value)
		try {
			await expect(page.locator(OVERLAY)).toBeVisible({ timeout: 4_000 })
			return original
		} catch {
			await select.selectOption(original)
			await page.waitForTimeout(500)
		}
	}
	throw new Error('No token set opens the apply dialog on this instance')
}

test.describe('admin-panel-accessibility', () => {
	test(
		// @e2e admin-panel-accessibility::the-preview-switch-is-operated-with-the-arrow-keys
		'the preview switch is operated with the arrow keys',
		async ({ page }) => {
			await page.goto(THEMING_URL + '#general')
			const tabs = page.locator(
				'.thematiq-active-set-preview__tabs [role="tab"]',
			)
			await expect(tabs).toHaveCount(2, { timeout: 30_000 })
			const first = tabs.nth(0)
			const second = tabs.nth(1)
			const firstPanel = page.locator('#thematiq-preview-panel-0')
			const secondPanel = page.locator('#thematiq-preview-panel-1')

			await expect(first).toHaveAttribute('aria-selected', 'true')
			await first.focus()
			await page.keyboard.press('ArrowRight')

			await expect(second).toHaveAttribute('aria-selected', 'true')
			await expect(second).toBeFocused()
			await expect(second).toHaveAttribute('tabindex', '0')
			await expect(first).toHaveAttribute('tabindex', '-1')
			await expect(secondPanel).toBeVisible()
			await expect(firstPanel).toBeHidden()

			// Past the last tab the focus wraps back to the first.
			await page.keyboard.press('ArrowRight')
			await expect(first).toBeFocused()
			await expect(first).toHaveAttribute('aria-selected', 'true')
			await page.keyboard.press('End')
			await expect(second).toBeFocused()
			await page.keyboard.press('Home')
			await expect(first).toBeFocused()
		},
	)

	test(
		// @e2e admin-panel-accessibility::apply-token-set-dialog-traps-focus-and-closes-on-escape
		'the apply dialog traps Tab and closes on Escape with the select refocused',
		async ({ page }) => {
			const original = await openApplyDialog(page)
			const overlay = page.locator(OVERLAY)
			const select = page.locator('#nldesign-token-set-select')

			// Focus moves into the dialog when it opens.
			await expect
				.poll(() =>
					page.evaluate(
						(sel: string) =>
							document
								.querySelector(sel)
								?.contains(document.activeElement) ?? false,
						OVERLAY,
					),
				)
				.toBe(true)

			// Tab never lands outside the dialog, forwards or backwards.
			for (let i = 0; i < 25; i++) {
				await page.keyboard.press('Tab')
				const inside = await page.evaluate(
					(sel: string) => {
						// A modal <dialog> inerts the page: focus is inside it, or
						// leaves the document altogether (activeElement is body).
						const active = document.activeElement
						return (
							active === document.body
							|| (document.querySelector(sel)?.contains(active) ?? false)
						)
					},
					OVERLAY,
				)
				expect(inside, `Tab ${i + 1} never reached the page behind`).toBe(true)
			}
			for (let i = 0; i < 5; i++) {
				await page.keyboard.press('Shift+Tab')
				const inside = await page.evaluate(
					(sel: string) => {
						// A modal <dialog> inerts the page: focus is inside it, or
						// leaves the document altogether (activeElement is body).
						const active = document.activeElement
						return (
							active === document.body
							|| (document.querySelector(sel)?.contains(active) ?? false)
						)
					},
					OVERLAY,
				)
				expect(inside, `Shift+Tab ${i + 1} never reached the page behind`).toBe(true)
			}

			// Escape rolls back like Cancel: the dialog goes, the select reverts.
			await page.keyboard.press('Escape')
			await expect(overlay).toBeHidden()
			await expect(select).toHaveValue(original)
			await expect(select).toBeFocused()
		},
	)
})
