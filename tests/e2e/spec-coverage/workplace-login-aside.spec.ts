/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The two-column login page, in the browser.
 *
 * The KvK set's `login` block carries an aside (two figures and a feature), so
 * under the light workplace the login page draws it beside the card, once, as
 * the last child of the body, and moves the device login into the footer as a
 * link that presses Nextcloud's own button. The Zuiddrecht set carries no
 * aside, and its login page stays one column. The token set goes back through
 * withThemeState().
 *
 *   @e2e workplace-layout::the-page-is-drawn-in-two-columns
 *   @e2e workplace-layout::no-aside-no-change
 *   @e2e workplace-layout::pressing-the-footer-link
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect } from '@playwright/test'

import { anonymousPage, openLoginPage, withThemeState } from './_theme-state'

test.describe('workplace-layout: the login aside', () => {
	test('a set with an aside draws the login page in two columns, once', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
			const { page, close } = await anonymousPage(browser)
			try {
				await openLoginPage(page)
				const aside = page.locator('aside.thematiq-login-aside')
				await expect(aside).toHaveCount(1, { timeout: 30_000 })
				await expect(aside).toBeVisible()
				await expect(page.locator('body')).toHaveAttribute(
					'data-thematiq-login-aside',
					/.*/,
				)
				// The last child of the body, drawn once.
				const last = await page.evaluate(() => {
					const el = document.body.lastElementChild
					return el === null
						? ''
						: `${el.tagName.toLowerCase()}.${el.className}`
				})
				expect(last).toMatch(/^aside\..*thematiq-login-aside/)
				// The figures with a value, in the page's language.
				await expect(aside).toContainText('1.248')
				// Two columns: the aside sits to the right of the login card.
				const card = await page
					.locator('.body-login-container, form[name="login"]')
					.first()
					.boundingBox()
				const box = await aside.boundingBox()
				expect(card).not.toBeNull()
				expect(box).not.toBeNull()
				expect(box!.x).toBeGreaterThanOrEqual(card!.x + card!.width - 1)
			} finally {
				await close()
			}
		})
	})

	test('a set without an aside leaves the login page as it was', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const { page, close } = await anonymousPage(browser)
			try {
				await openLoginPage(page)
				await expect(page.locator('input[name="password"]')).toBeVisible()
				await expect(page.locator('aside.thematiq-login-aside')).toHaveCount(
					0,
				)
				expect(
					await page
						.locator('body')
						.getAttribute('data-thematiq-login-aside'),
				).toBeNull()
			} finally {
				await close()
			}
		})
	})

	test("the footer link presses Nextcloud's device login button", async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
			const { page, close } = await anonymousPage(browser)
			try {
				await openLoginPage(page)
				await expect(page.locator('aside.thematiq-login-aside')).toHaveCount(
					1,
					{ timeout: 30_000 },
				)
				// Nextcloud's own device login button in the card; count its presses.
				const pressed = await page.evaluate(() => {
					const button = document.querySelector(
						'.guest-content .guest-box.login-box .login-box__wrapper:not(.login-additional) > .button-vue:not(#lost-password)',
					)
					if (button === null) {
						return false
					}
					;(window as any).__devicePresses = 0
					button.addEventListener('click', () => {
						;(window as any).__devicePresses++
					})
					return true
				})
				expect(pressed).toBe(true)
				const link = page.locator(
					'body > footer.guest-box > a.thematiq-login-device',
				)
				await expect(link).toBeVisible()
				await expect(link).toHaveText(/device/i)
				await link.click()
				await expect
					.poll(() => page.evaluate(() => (window as any).__devicePresses))
					.toBeGreaterThan(0)
			} finally {
				await close()
			}
		})
	})
})
