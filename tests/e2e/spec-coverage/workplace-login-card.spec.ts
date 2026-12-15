/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The login page's wordmark and card radius, in the browser.
 *
 * The scenarios read "WHEN the rule is read"; a rule that loses the cascade
 * draws nothing, so each test asserts what the page computes:
 *
 *   - the wordmark above the card is `min(logo width, 100vw - 32px)` wide (so
 *     it shrinks with a narrow window and is never a percentage of a collapsed
 *     box), its image drawn with `contain`, in a header that is stretched;
 *   - a guest page's card (an unknown share link's 404) reads
 *     `--nldesign-component-login-box-border-radius`: the KvK set pins it at 8px, and an override of that one token moves the card.
 *
 * The token set and the overrides go back through withThemeState().
 *
 *   @e2e workplace-layout::a-wordmark-above-the-card
 *   @e2e workplace-layout::a-set-pins-its-login-card-radius
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { anonymousPage, openLoginPage, withThemeState } from './_theme-state'

/** The guest header's wordmark, as the page computes it. */
async function wordmark(page: Page) {
	return page.evaluate(() => {
		const logo = document.querySelector(
			'#header.header-guest .logo',
		) as HTMLElement | null
		const header = document.querySelector(
			'#header.header-guest',
		) as HTMLElement | null
		if (logo === null || header === null) {
			return null
		}
		const style = getComputedStyle(logo)
		const wanted = getComputedStyle(document.body)
			.getPropertyValue('--thematiq-login-logo-width')
			.trim()
		return {
			width: logo.getBoundingClientRect().width,
			backgroundSize: style.backgroundSize,
			logoWidthVar: wanted,
			headerWidth: header.getBoundingClientRect().width,
			headerAlign: getComputedStyle(header).alignSelf,
			parentWidth: (
				header.parentElement as HTMLElement
			).getBoundingClientRect().width,
			viewport: window.innerWidth,
		}
	})
}

/** The card of a guest page (an unknown share link's 404) and its top-left radius. */
async function cardRadius(page: Page): Promise<string> {
	await page.goto('/index.php/s/thematiq-e2e-no-such-share', {
		waitUntil: 'domcontentloaded',
	})
	const card = page.locator('.body-login-container').first()
	await expect(card).toBeVisible({ timeout: 30_000 })
	return card.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)
}

test.describe('workplace-layout: the login card', () => {
	test('the wordmark above the card is min(width, 100vw - 32px), contained, in a stretched header', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const { page, close } = await anonymousPage(browser)
			try {
				await page.setViewportSize({ width: 1280, height: 900 })
				await openLoginPage(page)
				const wide = await wordmark(page)
				expect(wide).not.toBeNull()
				const target =
					wide!.logoWidthVar === '' ? 320 : parseFloat(wide!.logoWidthVar)
				expect(
					Math.abs(wide!.width - Math.min(target, 1280 - 32)),
				).toBeLessThanOrEqual(1)
				expect(wide!.backgroundSize).toBe('contain')
				// The header is stretched across its column, not shrunk to its content.
				expect(
					wide!.headerAlign === 'stretch'
						|| Math.abs(wide!.headerWidth - wide!.parentWidth) <= 1,
				).toBe(true)

				// A window narrower than the wordmark: it follows 100vw - 32px, not a percentage.
				await page.setViewportSize({ width: 300, height: 800 })
				await expect
					.poll(async () => (await wordmark(page))!.width)
					.toBeLessThanOrEqual(268 + 1)
				const narrow = await wordmark(page)
				expect(
					Math.abs(narrow!.width - Math.min(target, 300 - 32)),
				).toBeLessThanOrEqual(1)
			} finally {
				await close()
			}
		})
	})

	test("the card reads the set's login card radius token", async ({ browser }) => {
		await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
			const { page, close } = await anonymousPage(browser)
			try {
				expect(await cardRadius(page)).toBe('8px')
			} finally {
				await close()
			}
		})
		// Control: the card follows the token, not a fixed 8px.
		await withThemeState(
			browser,
			{
				tokenSet: 'kvk',
				overrides: {
					'--nldesign-component-login-box-border-radius': '13px',
				},
			},
			async () => {
				const { page, close } = await anonymousPage(browser)
				try {
					expect(await cardRadius(page)).toBe('13px')
				} finally {
					await close()
				}
			},
		)
	})
})
