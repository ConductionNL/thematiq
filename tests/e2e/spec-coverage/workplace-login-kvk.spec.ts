/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The KvK set's login footer and Remember me default, in a browser that asks
 * for Dutch (the set's copy is written per language; the scenarios quote the
 * Dutch words).
 *
 *   - a footer link without a hint follows the footer line after " · ", in
 *     the same paragraph;
 *   - `remember_default: off` unticks Remember me once, and a reader who ticks
 *     it keeps it ticked.
 *
 * The token set goes back through withThemeState().
 *
 *   @e2e workplace-layout::kvks-footer
 *   @e2e workplace-layout::kvks-form
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect, type Browser, type Page } from '@playwright/test'

import { openLoginPage, withThemeState } from './_theme-state'

/** An anonymous page whose browser asks for Dutch. */
async function dutchPage(
	browser: Browser,
): Promise<{ page: Page; close: () => Promise<void> }> {
	const ctx = await browser.newContext({
		storageState: { cookies: [], origins: [] },
		locale: 'nl-NL',
		extraHTTPHeaders: { 'Accept-Language': 'nl-NL,nl;q=0.9' },
	})
	const page = await ctx.newPage()
	return { page, close: () => ctx.close() }
}

test.describe('workplace-layout: the KvK login page', () => {
	test('the footer link follows the footer line after a middle dot, in one paragraph', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
			const { page, close } = await dutchPage(browser)
			try {
				await openLoginPage(page)
				const link = page.locator(
					'body > footer.guest-box a[href$="/status.php"]',
				)
				await expect(link).toHaveText('Storing en onderhoud', {
					timeout: 30_000,
				})
				// The link sits inside the footer line's own paragraph.
				const line = link.locator('xpath=ancestor::p[1]')
				await expect(line).toHaveCount(1)
				const text = (await line.innerText()).replace(/\s+/g, ' ').trim()
				expect(text).toBe(
					'KVK · werkplek op Nextcloud · Storing en onderhoud',
				)
			} finally {
				await close()
			}
		})
	})

	test('Remember me starts unticked, and a reader who ticks it keeps it ticked', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
			const { page, close } = await dutchPage(browser)
			try {
				await openLoginPage(page)
				const remember = page
					.locator(
						'input[type="checkbox"][name="remember_login"], input[type="checkbox"]#remember_login, .login-form input[type="checkbox"]',
					)
					.first()
				await expect(remember).not.toBeChecked({ timeout: 30_000 })
				await remember.check({ force: true })
				await expect(remember).toBeChecked()
				// The copy is re-applied whenever the card re-renders; the reader's tick stays.
				await page.locator('input[name="user"]').fill('iemand')
				await page.waitForTimeout(1500)
				await expect(remember).toBeChecked()
			} finally {
				await close()
			}
		})
	})
})
