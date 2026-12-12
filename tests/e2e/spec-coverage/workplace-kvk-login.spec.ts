/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The KVK sign-in page (board kvk/SignIn) in the browser, in Dutch at 1440px:
 * the set's own copy, the footer line with its link, Remember me unticked by
 * default, the two-column page with the aside under the 6px band, the aside's
 * square figures and its 8px feature block, and the footer's device login
 * that presses Nextcloud's own button. Zuiddrecht, a light set without an
 * aside, is the counter-case for the two columns.
 *
 * Every test opens the login page in an anonymous context of its own; the
 * active set goes back through withThemeState().
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect, type Browser, type Page } from '@playwright/test'

import { withThemeState } from './_theme-state'

/** An anonymous Dutch page on the login form at 1440 by 900. */
async function dutchLogin(browser: Browser): Promise<{ page: Page, close: () => Promise<void> }> {
	const ctx = await browser.newContext({
		storageState: { cookies: [], origins: [] },
		locale: 'nl-NL',
		extraHTTPHeaders: { 'Accept-Language': 'nl-NL,nl;q=0.9' },
		viewport: { width: 1440, height: 900 },
	})
	const page = await ctx.newPage()
	await page.goto('/index.php/login', { waitUntil: 'domcontentloaded' })
	await page.locator('input[name="user"]').waitFor({ state: 'visible', timeout: 30_000 })
	return { page, close: () => ctx.close() }
}

/** The login copy the page was given, decoded from its initial state. */
async function loginCopy(page: Page): Promise<Record<string, any>> {
	return page.evaluate(() => {
		const el = document.getElementById('initial-state-thematiq-login-copy') as HTMLInputElement | null
		if (el === null) return {}
		const bytes = Uint8Array.from(atob(el.value), (c) => c.charCodeAt(0))
		return JSON.parse(new TextDecoder().decode(bytes))
	})
}

test.describe('the KVK sign-in page', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::the-dutch-copy-resolves-from-the-set
	test('a Dutch reader gets the set title, SSO label and footer', async ({ browser }) => {
		await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
			const { page, close } = await dutchLogin(browser)
			try {
				const copy = await loginCopy(page)
				expect(copy.title).toBe('Inloggen op de werkplek')
				expect(copy.ssoLabel ?? copy.sso_label).toBe('Inloggen met je KVK-account')
				expect(copy.footer).toBe('KVK · werkplek op Nextcloud')
				await expect(page.getByText('Inloggen op de werkplek', { exact: true }).first()).toBeVisible()
				await expect(page.locator('footer').first()).toContainText('KVK · werkplek op Nextcloud')
			} finally {
				await close()
			}
		})
	})

	// @e2e workplace-layout::kvks-footer
	test('the footer line ends with the link after a middle dot, in one paragraph', async ({ browser }) => {
		await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
			const { page, close } = await dutchLogin(browser)
			try {
				const link = page.locator('footer a.thematiq-login-footer-hint').first()
				await expect(link).toHaveText('Storing en onderhoud')
				await expect(link).toHaveAttribute('href', /\/status\.php$/)
				const line = await link.evaluate((el) => (el.parentElement as HTMLElement).innerText.replace(/\s+/g, ' ').trim())
				expect(line).toBe('KVK · werkplek op Nextcloud · Storing en onderhoud')
			} finally {
				await close()
			}
		})
	})

	// @e2e workplace-layout::kvks-form
	test('Remember me is unticked on arrival and stays ticked once the reader ticks it', async ({ browser }) => {
		await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
			const { page, close } = await dutchLogin(browser)
			try {
				const box = page.locator('.login-form input[type="checkbox"]').first()
				await expect(box).not.toBeChecked()
				await page.locator('.login-form .checkbox-radio-switch').first().click()
				await expect(box).toBeChecked()
				await page.waitForTimeout(1500)
				await expect(box).toBeChecked()
				// Typing in the form does not untick it again.
				await page.locator('input[name="user"]').fill('iemand')
				await expect(box).toBeChecked()
			} finally {
				await close()
			}
		})
	})

	// @e2e workplace-layout::the-page-is-drawn-in-two-columns
	// @e2e workplace-layout::a-set-with-a-6px-band
	test('the aside is the last child of the body, once, beside the form and under the 6px band', async ({ browser }) => {
		await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
			const { page, close } = await dutchLogin(browser)
			try {
				await expect(page.locator('aside.thematiq-login-aside')).toHaveCount(1)
				const layout = await page.evaluate(() => {
					const aside = document.querySelector('aside.thematiq-login-aside') as HTMLElement
					const form = document.querySelector('.login-form') as HTMLElement
					const a = aside.getBoundingClientRect()
					const f = form.getBoundingClientRect()
					return {
						last: document.body.lastElementChild === aside,
						marked: document.body.hasAttribute('data-thematiq-login-aside'),
						band: getComputedStyle(document.body).getPropertyValue('--thematiq-login-band-height').trim(),
						top: Math.round(a.top),
						beside: a.left >= f.right,
						right: Math.round(a.right),
					}
				})
				expect(layout.last).toBe(true)
				expect(layout.marked).toBe(true)
				expect(layout.beside).toBe(true)
				expect(layout.right).toBe(1440)
				expect(layout.top).toBe(6)

				// Below 1024px the aside is not drawn.
				await page.setViewportSize({ width: 900, height: 900 })
				await expect(page.locator('aside.thematiq-login-aside')).toBeHidden()
			} finally {
				await close()
			}
		})
	})

	// @e2e workplace-layout::no-aside-no-change
	test('a set without an aside draws none and leaves the body unmarked', async ({ browser }) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const { page, close } = await dutchLogin(browser)
			try {
				const copy = await loginCopy(page)
				expect(copy.title).toBeTruthy()
				expect(copy.aside ?? null).toBeNull()
				await page.waitForTimeout(1000)
				await expect(page.locator('aside.thematiq-login-aside')).toHaveCount(0)
				expect(await page.evaluate(() => document.body.hasAttribute('data-thematiq-login-aside'))).toBe(false)
			} finally {
				await close()
			}
		})
	})

	// @e2e workplace-layout::kvks-panel
	test('the figure cards are square and the Werkplek block has an 8px corner', async ({ browser }) => {
		await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
			const { page, close } = await dutchLogin(browser)
			try {
				const figures = page.locator('.thematiq-login-aside__figure')
				await expect(figures).toHaveCount(2)
				for (const radius of await figures.evaluateAll((els) => els.map((el) => getComputedStyle(el).borderTopLeftRadius))) {
					expect(radius).toBe('0px')
				}
				const feature = page.locator('.thematiq-login-aside').getByText('Werkplek', { exact: true }).first()
				await expect(feature).toBeVisible()
				const corner = await feature.evaluate((el) => {
					let node: HTMLElement | null = el as HTMLElement
					while (node !== null && !/feature/.test(node.className)) node = node.parentElement
					return node === null ? '' : getComputedStyle(node).borderTopLeftRadius
				})
				expect(corner).toBe('8px')
			} finally {
				await close()
			}
		})
	})

	// @e2e workplace-layout::pressing-the-footer-link
	test("the footer's device login presses Nextcloud's device login button, which the card hides", async ({ browser }) => {
		await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
			const { page, close } = await dutchLogin(browser)
			try {
				const cardButton = page.locator('.guest-box .login-box__wrapper > .button-vue--vue-tertiary:not(#lost-password)').first()
				await expect(cardButton).toBeAttached()
				await expect(cardButton).toBeHidden()
				await cardButton.evaluate((el) => {
					el.addEventListener('click', () => {
						;(window as any).__thematiqDevicePressed = ((window as any).__thematiqDevicePressed ?? 0) + 1
					})
				})
				const link = page.locator('footer a.thematiq-login-device').first()
				await expect(link).toHaveText('Inloggen met een apparaat')
				await link.click()
				await expect.poll(() => page.evaluate(() => (window as any).__thematiqDevicePressed ?? 0)).toBe(1)
			} finally {
				await close()
			}
		})
	})
})
