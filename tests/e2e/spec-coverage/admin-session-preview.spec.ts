/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/admin-settings/spec.md
 *
 * "Preview in my session": a token set tried in the admin's own session only.
 * The instance-wide set is never written, the panel shows the active-preview
 * row with Publish and Discard after a reload, and Discard clears it again.
 */
import { test, expect, type Page } from '@playwright/test'

const ADMIN_URL = '/settings/admin/theming'
const PICKER = '#nldesign-token-set-select'
const PANEL = '#nldesign-active-preview'

/** Drop any preview this admin session holds, so a failed test leaves none. */
async function discardPreview(page: Page): Promise<void> {
	await page.goto(ADMIN_URL)
	await page.evaluate(async () => {
		const oc = (
			window as unknown as {
				OC: { generateUrl(p: string): string; requestToken: string }
			}
		).OC
		await fetch(oc.generateUrl('/apps/thematiq/settings/preview'), {
			method: 'DELETE',
			headers: { requesttoken: oc.requestToken },
		})
	})
}

test.describe('admin-session-preview', () => {
	test.afterEach(async ({ page }) => {
		await discardPreview(page)
	})

	test(
		// @e2e openspec/specs/admin-settings/spec.md#panel-without-an-active-preview-is-unchanged
		'Without a preview the panel shows no active-preview row',
		async ({ page }) => {
			await discardPreview(page)
			await page.goto(ADMIN_URL)
			await page.waitForLoadState('domcontentloaded')

			await expect(page.locator(PICKER)).toBeVisible()
			await expect(page.locator('#nldesign-preview-btn')).toBeVisible()
			await expect(page.locator(PANEL)).toBeHidden()
		},
	)

	test(
		// @e2e openspec/specs/admin-settings/spec.md#preview-button-starts-a-session-only-preview
		// @e2e openspec/specs/admin-settings/spec.md#active-preview-row-offers-publish-and-discard
		'Preview in my session shows the row after a reload, never writes the instance set, and Discard clears it',
		async ({ page }) => {
			await discardPreview(page)
			await page.goto(ADMIN_URL)
			await page.waitForLoadState('domcontentloaded')

			const writes: string[] = []
			page.on('request', (r) => {
				if (r.method() !== 'GET') {
					writes.push(`${r.method()} ${new URL(r.url()).pathname}`)
				}
			})

			const option = page.locator(`${PICKER} option[value="example-gemeente"]`)
			await expect(option).toHaveCount(1)
			const label = (await option.textContent())?.trim() ?? ''
			await page.locator(PICKER).selectOption('example-gemeente')
			const started = page.waitForResponse(
				(r) =>
					r.url().includes('/apps/thematiq/settings/preview')
					&& r.request().method() === 'POST',
			)
			await page.locator('#nldesign-preview-btn').click()
			expect((await started).ok()).toBe(true)

			// The instance-wide set is not written.
			expect(writes.filter((w) => /\/settings\/tokenset$/.test(w))).toEqual([])

			await page.reload()
			await page.waitForLoadState('domcontentloaded')
			const panel = page.locator(PANEL)
			await expect(panel).toBeVisible()
			await expect(panel).toContainText(label)
			await expect(
				panel.locator('#nldesign-preview-publish-btn'),
			).toBeVisible()
			await expect(
				panel.locator('#nldesign-preview-discard-btn'),
			).toBeVisible()

			await panel.locator('#nldesign-preview-discard-btn').click()
			await expect(panel).toBeHidden({ timeout: 15000 })
			await page.reload()
			await page.waitForLoadState('domcontentloaded')
			await expect(page.locator(PANEL)).toBeHidden()
		},
	)
})
