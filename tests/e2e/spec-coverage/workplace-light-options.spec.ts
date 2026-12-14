/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The light workplace's newer options and its login card, looked at in the
 * browser under the Zuiddrecht set (light layout, 264px navigation, the soft
 * entry, the watermark on):
 *
 *   - a guest page's "Back to …" action keeps the login button's label colour,
 *     from a rule that outranks the NL Design link rule;
 *   - the navigation width follows the inline variable and nothing else;
 *   - the selected entry is the accent on its tint, 7.22:1;
 *   - switching the login watermark off takes the mark off the login page;
 *   - Remember me sits between the password and the login button, and the
 *     device login has a strip of its own at the foot of the card.
 *
 * The scenarios read "WHEN the rules are read"; a rule that loses the cascade
 * draws nothing, so each test asserts what the page computes. The token set
 * goes back through withThemeState(), the layout options through the values
 * the admin page showed before the test.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect, type Browser, type Page } from '@playwright/test'

import { adminContext } from './_fixtures'
import {
	anonymousPage,
	contrastRatio,
	openLoginPage,
	resolveColor,
	servedCss,
	stripComments,
	withThemeState,
} from './_theme-state'

const FILES = '/index.php/apps/files/'
const ADMIN_THEMING = '/index.php/settings/admin/theming'

/** The layout options' request parameters and the admin page control that shows each. */
const LAYOUT_CONTROLS: Record<string, string> = {
	workplaceLayout: 'thematiq-workplace-layout',
	brandStripe: 'thematiq-brand-stripe',
	navigationWidth: 'thematiq-navigation-width-input',
	navigationActiveStyle: 'thematiq-navigation-active-style',
	brandStripePlacement: 'thematiq-brand-stripe-placement',
	loginWatermark: 'thematiq-login-watermark',
	headerStyle: 'thematiq-header-style',
	brandStripeEdge: 'thematiq-brand-stripe-edge',
	workplaceBarLogo: 'thematiq-workplace-bar-logo',
}

/** The stored layout options, as the admin page renders them. */
async function storedLayout(page: Page): Promise<Record<string, string>> {
	await page.goto(ADMIN_THEMING, { waitUntil: 'domcontentloaded' })
	await page
		.locator('#thematiq-login-watermark')
		.waitFor({ state: 'attached', timeout: 30_000 })
	return page.evaluate((controls) => {
		const out: Record<string, string> = {}
		for (const [param, id] of Object.entries(controls)) {
			const el = document.getElementById(id) as
				HTMLInputElement | HTMLSelectElement | null
			out[param] = el === null ? '' : el.value
		}
		return out
	}, LAYOUT_CONTROLS)
}

/** Store the layout options through the endpoint the admin page uses. */
async function saveLayout(
	page: Page,
	options: Record<string, string>,
): Promise<void> {
	const res = await page.evaluate(async (body) => {
		const r = await fetch(
			(window as any).OC.generateUrl('/apps/thematiq/settings/layout'),
			{
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					requesttoken: (window as any).OC.requestToken,
				},
				body: JSON.stringify(body),
			},
		)
		return { status: r.status, text: await r.text() }
	}, options)
	expect(res.status, res.text).toBe(200)
}

/** Run `fn` with some layout options changed, and put the stored ones back. */
async function withLayout(
	browser: Browser,
	change: Record<string, string>,
	fn: () => Promise<void>,
): Promise<void> {
	const ctx = await adminContext(browser)
	const admin = await ctx.newPage()
	try {
		const before = await storedLayout(admin)
		await saveLayout(admin, { ...before, ...change })
		try {
			await fn()
		} finally {
			await saveLayout(admin, before)
		}
	} finally {
		await ctx.close()
	}
}

test.describe('the light workplace: guest action, navigation and watermark', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::the-label-reads-on-the-button
	test('the Back to action of a guest page keeps the login button label colour', async ({
		browser,
	}) => {
		// Rijkshuisstijl: the light layout without a not-found copy, so Nextcloud's
		// own "Back to …" action stays (Zuiddrecht replaces it with its links).
		await withThemeState(browser, { tokenSet: 'rijkshuisstijl' }, async () => {
			const { page, close } = await anonymousPage(browser)
			try {
				const res = await page.goto(
					'/index.php/apps/thematiq-e2e-no-such-app/',
					{ waitUntil: 'domcontentloaded' },
				)
				expect(res?.status()).toBe(404)
				const loaded = await page.evaluate(() =>
					[...document.querySelectorAll('link[rel="stylesheet"]')].some(
						(l) =>
							(l as HTMLLinkElement).href.includes(
								'/css/workplace-layout.css',
							),
					),
				)
				expect(loaded, 'the guest page wears the light layout').toBe(true)
				const action = page
					.locator('.body-login-container a.button.primary')
					.first()
				await expect(action).toBeVisible()
				const colour = await action.evaluate(
					(el) => getComputedStyle(el).color,
				)
				const label = await resolveColor(
					page,
					'var(--nldesign-component-login-button-color, var(--color-primary-element-text))',
				)
				const link = await resolveColor(
					page,
					'var(--nldesign-color-link, var(--color-primary-element))',
				)
				expect(colour).toBe(label)
				expect(colour).not.toBe(link)
				const ground = await action.evaluate(
					(el) => getComputedStyle(el).backgroundColor,
				)
				expect(contrastRatio(colour, ground)).toBeGreaterThanOrEqual(4.5)

				// Every selector of the rule that sets it carries one id and three classes.
				const selectors = await page.evaluate(() => {
					const found: string[] = []
					for (const sheet of Array.from(document.styleSheets)) {
						let rules: CSSRuleList
						try {
							rules = sheet.cssRules
						} catch {
							continue
						}
						if (!(sheet.href ?? '').includes('/thematiq/')) continue
						for (const rule of Array.from(rules)) {
							const r = rule as CSSStyleRule
							if (
								r.selectorText === undefined
								|| !r.selectorText.includes('a.button.primary')
							)
								continue
							if (r.style.getPropertyValue('color') === '') continue
							found.push(r.selectorText)
						}
					}
					return found
				})
				expect(selectors.length).toBeGreaterThan(0)
				for (const group of selectors) {
					for (const sel of group.split(',')) {
						expect(
							(sel.match(/#[\w-]+/g) ?? []).length,
							sel,
						).toBeGreaterThanOrEqual(1)
						expect(
							(sel.match(/\.[\w-]+/g) ?? []).length,
							sel,
						).toBeGreaterThanOrEqual(3)
					}
				}
			} finally {
				await close()
			}
		})
	})

	// @e2e workplace-layout::the-width-stylesheet-reads-the-inline-variable-only
	test('the navigation width follows the inline variable and nothing else', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.setViewportSize({ width: 1440, height: 900 })
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			// The Vue navigation's outer element (`.app-navigation`) carries the width;
			// `#app-navigation-vue` is its content.
			const nav = page
				.locator('.app-navigation:has(#app-navigation-vue)')
				.first()
			await expect(nav).toBeVisible({ timeout: 30_000 })
			const inline = await page.evaluate(
				() =>
					document.getElementById('thematiq-navigation-width')?.textContent
					?? '',
			)
			expect(inline).toContain('--thematiq-navigation-width')
			expect(inline).toContain('264px')
			const width = (): Promise<string> =>
				nav.evaluate((el) => getComputedStyle(el).width)
			await expect.poll(width).toBe('264px')

			// Change only the inline variable: the navigation follows.
			await page.evaluate(() => {
				const style = document.getElementById(
					'thematiq-navigation-width',
				) as HTMLStyleElement
				style.textContent = ':root{--thematiq-navigation-width:312px}'
			})
			await expect.poll(width).toBe('312px')

			// The sheet itself names no width: every value reads the variable.
			const css = stripComments(await servedCss(page, 'navigation-width'))
			const values = [...css.matchAll(/:\s*([^;{}]+);/g)].map((m) =>
				m[1].trim(),
			)
			expect(values.length).toBeGreaterThan(0)
			for (const value of values) {
				expect(value).toContain('var(--thematiq-navigation-width)')
				expect(value).not.toMatch(/\b\d+px\b/)
			}
		})
	})

	// @e2e workplace-layout::the-soft-entry-is-the-accent-on-its-tint-the-primary-otherwise
	test('the selected entry is the accent on its tint, 7.22:1 on Zuiddrecht', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			const entry = page
				.locator('#app-navigation-vue .app-navigation-entry.active')
				.first()
			await expect(entry).toBeVisible({ timeout: 30_000 })
			const ground = await entry.evaluate(
				(el) => getComputedStyle(el).backgroundColor,
			)
			const label = await entry
				.locator('.app-navigation-entry__name')
				.first()
				.evaluate((el) => {
					const s = getComputedStyle(el)
					return { colour: s.color, weight: s.fontWeight }
				})
			expect(ground).toBe('rgb(252, 237, 236)')
			expect(label.colour).toBe('rgb(163, 0, 0)')
			expect(label.weight).toBe('600')
			expect(ground).toBe(
				await resolveColor(page, 'var(--nldesign-color-accent-light)'),
			)
			expect(label.colour).toBe(
				await resolveColor(page, 'var(--nldesign-color-accent-text)'),
			)
			expect(contrastRatio(label.colour, ground)).toBeCloseTo(7.22, 1)

			// The fallback: a set without the accent pair reads the primary tint and the primary.
			const sheet = stripComments(
				await servedCss(page, 'navigation-active-soft'),
			)
			expect(sheet.replace(/\s+/g, '')).toContain(
				'var(--nldesign-color-accent-light,var(--nldesign-color-primary-light',
			)
			expect(sheet).not.toMatch(
				/:\s*[^;{}]*(#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\()/,
			)
		})
	})

	// @e2e workplace-layout::the-watermark-switch-takes-the-mark-off-the-layout-sheets-pseudo-element
	test('switching the login watermark off takes the mark off the login page', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const mark = async (): Promise<{
				content: string
				image: string
				off: boolean
			}> => {
				const { page, close } = await anonymousPage(browser)
				try {
					await openLoginPage(page)
					return await page.evaluate(() => {
						const s = getComputedStyle(document.body, '::before')
						return {
							content: s.content,
							image: s.backgroundImage,
							off: [
								...document.querySelectorAll(
									'link[rel="stylesheet"]',
								),
							].some((l) =>
								(l as HTMLLinkElement).href.includes(
									'/css/login-watermark-off.css',
								),
							),
						}
					})
				} finally {
					await close()
				}
			}

			const on = await mark()
			expect(on.off).toBe(false)
			expect(on.image).toContain('zuiddrecht-emblem-grey.svg')

			await withLayout(browser, { loginWatermark: '0' }, async () => {
				const off = await mark()
				expect(off.off).toBe(true)
				expect(off.content).toBe('none')
				expect(off.image).toBe('none')
			})

			// Put back: the theme's mark is drawn again.
			expect((await mark()).image).toContain('zuiddrecht-emblem-grey.svg')
		})
	})
})

test.describe('the light workplace draws the login card of the board', () => {
	// @e2e workplace-layout::remember-me-and-log-in-with-a-device-stay-on-the-card
	test('Remember me sits under the password, the device login has its own strip at the foot', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const { page, close } = await anonymousPage(browser)
			try {
				await page.setViewportSize({ width: 1440, height: 900 })
				await openLoginPage(page)
				const card = page.locator('.guest-box.login-box').first()
				await expect(card).toHaveAttribute('data-thematiq-login-intro', /.*/)

				const remember = card
					.locator('.login-form .checkbox-radio-switch')
					.first()
				await expect(remember).toBeVisible()
				const password = await card
					.locator('input[name="password"]')
					.first()
					.boundingBox()
				const submit = await card
					.locator('.login-form button[type="submit"]')
					.first()
					.boundingBox()
				const box = await remember
					.locator('.checkbox-content__icon')
					.first()
					.boundingBox()
				const rem = await remember.boundingBox()
				expect(password && submit && box && rem).toBeTruthy()
				expect(rem!.y).toBeGreaterThanOrEqual(password!.y + password!.height)
				expect(rem!.y + rem!.height).toBeLessThanOrEqual(submit!.y)
				// The box on the fields' left edge (its icon draws the box 3px inside a 24px square).
				expect(Math.abs(box!.x + 3 - password!.x)).toBeLessThanOrEqual(1.5)
				const words = await remember
					.locator('.checkbox-content__wrapper')
					.first()
					.evaluate((el) => {
						const s = getComputedStyle(el)
						return { size: s.fontSize, weight: s.fontWeight }
					})
				expect(words).toEqual({ size: '14px', weight: '400' })

				const lost = card
					.locator('.login-box__wrapper > #lost-password')
					.first()
				const device = card
					.locator(
						'.login-box__wrapper > .button-vue--vue-tertiary:not(#lost-password)',
					)
					.first()
				await expect(lost).toBeVisible()
				await expect(device).toBeVisible()
				const lostBox = await lost.boundingBox()
				const deviceBox = await device.boundingBox()
				const cardBox = await card.boundingBox()
				expect(lostBox!.y).toBeLessThan(deviceBox!.y)
				const strip = await device.evaluate((el) => {
					const s = getComputedStyle(el)
					const icon = el.querySelector('.button-vue__wrapper') as Element
					const before = getComputedStyle(icon, '::before')
					return {
						edge: s.borderTopWidth,
						edgeStyle: s.borderTopStyle,
						icon:
							before.content !== 'none'
							&& (before.maskImage !== 'none'
								|| before.backgroundImage !== 'none'
								|| (before as any).webkitMaskImage !== 'none'),
						iconWidth: before.width,
					}
				})
				expect(strip.edge).toBe('1px')
				expect(strip.edgeStyle).toBe('solid')
				expect(strip.icon).toBe(true)
				expect(strip.iconWidth).toBe('18px')
				// The last thing on the card: nothing of the card's own lies under it.
				expect(
					cardBox!.y
						+ cardBox!.height
						- (deviceBox!.y + deviceBox!.height),
				).toBeLessThanOrEqual(40)
			} finally {
				await close()
			}
		})
	})
})
