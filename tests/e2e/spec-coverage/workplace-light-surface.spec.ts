/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The light workplace layout, looked at in the browser: the standard apps as
 * cards on the surface, the top bar of the boards, the login page as a
 * workplace card, the guest page action and the login watermark.
 *
 * The scenarios read "GIVEN css/workplace-layout.css WHEN the rules are read";
 * a rule that is in the file but loses the cascade on the page draws nothing,
 * so each test asserts what the page COMPUTES under a set that carries the
 * light layout (Zuiddrecht, Rijkshuisstijl for a set without a watermark),
 * and checks that the same element loses the look under a set without it.
 * Every test puts the active set back through withThemeState().
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import {
	anonymousPage,
	openLoginPage,
	resolveColor,
	servedCss,
	stripComments,
	withThemeState,
} from './_theme-state'

/** The computed style of the first element a selector finds, as a plain object. */
async function computed(
	page: Page,
	selector: string,
	props: string[],
	pseudo: string | null = null,
): Promise<Record<string, string>> {
	await page
		.locator(selector)
		.first()
		.waitFor({ state: 'attached', timeout: 30_000 })
	return page.evaluate(
		({ selector, props, pseudo }) => {
			const el = document.querySelector(selector) as Element
			const style = getComputedStyle(el, pseudo)
			const out: Record<string, string> = {}
			for (const p of props) out[p] = style.getPropertyValue(p).trim()
			return out
		},
		{ selector, props, pseudo },
	)
}

/** A custom property as the body computes it, resolved to a length in px. */
async function bodyLength(page: Page, value: string): Promise<string> {
	return page.evaluate((v) => {
		const probe = document.createElement('div')
		probe.style.setProperty('width', v, 'important')
		probe.style.setProperty('position', 'absolute', 'important')
		document.body.appendChild(probe)
		const width = getComputedStyle(probe).width
		probe.remove()
		return width
	}, value)
}

/** The box shadow's colour, the part a shadow keeps whatever its offsets. */
function shadowColour(shadow: string): string {
	const m = /rgba?\([^)]*\)/.exec(shadow)
	return m === null ? '' : m[0]
}

const DASHBOARD = '/index.php/apps/dashboard/'
const FILES = '/index.php/apps/files/'
const SETTINGS = '/index.php/settings/user'

test.describe('the light layout draws the standard apps as cards', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::the-dashboards-panels-are-cards
	test('the dashboard panels are cards with the card title size', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.goto(DASHBOARD, { waitUntil: 'domcontentloaded' })
			const panel = '#content.app-dashboard .panel'
			await expect(page.locator(panel).first()).toBeVisible({
				timeout: 30_000,
			})
			const look = await computed(page, panel, [
				'border-top-width',
				'border-top-style',
				'border-top-color',
				'border-top-left-radius',
				'box-shadow',
			])
			expect(look['border-top-width']).toBe('1px')
			expect(look['border-top-style']).toBe('solid')
			expect(look['border-top-color']).toBe(
				await resolveColor(page, 'var(--color-border)'),
			)
			expect(look['border-top-left-radius']).toBe(
				await bodyLength(page, 'var(--border-radius-container-large)'),
			)
			const shadowToken = await resolveColor(
				page,
				'var(--nldesign-component-content-card-shadow-color, transparent)',
			)
			expect(shadowColour(look['box-shadow'])).toBe(shadowToken)

			const title = await computed(page, `${panel} > .panel--header > h2`, [
				'font-size',
			])
			const cardTitle = await bodyLength(
				page,
				'var(--nldesign-component-heading-3-font-size)',
			)
			expect(cardTitle).not.toBe('0px')
			expect(title['font-size']).toBe(cardTitle)
		})
	})

	// @e2e workplace-layout::the-files-list-is-one-card
	test('the Files list is one card with 14px muted header labels', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			const list = '#app-content-vue .files-list'
			await expect(
				page.locator(`${list} .files-list__thead`).first(),
			).toBeVisible({ timeout: 30_000 })
			const main = await resolveColor(page, 'var(--color-main-background)')
			const card = await computed(page, list, [
				'background-color',
				'border-top-width',
				'border-top-left-radius',
			])
			expect(card['background-color']).toBe(main)
			expect(card['border-top-width']).toBe('1px')
			expect(card['border-top-left-radius']).toBe(
				await bodyLength(page, 'var(--border-radius-container-large)'),
			)
			const head = await computed(page, `${list} .files-list__thead`, [
				'background-color',
			])
			expect(head['background-color']).toBe(main)
			const foot = await computed(page, `${list} .files-list__tfoot`, [
				'background-color',
			])
			expect(foot['background-color']).toBe(main)
			const label = await computed(page, `${list} .files-list__thead th`, [
				'font-size',
				'font-weight',
				'color',
			])
			expect(label['font-size']).toBe('14px')
			expect(label['font-weight']).toBe('600')
			expect(label.color).toBe(
				await resolveColor(page, 'var(--color-text-maxcontrast)'),
			)
		})
	})

	// @e2e workplace-layout::settings-sections-are-cards
	test('every settings section is a card', async ({ page, browser }) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.goto(SETTINGS, { waitUntil: 'domcontentloaded' })
			const sections = page.locator(
				'#content.app-settings #app-content-vue .section',
			)
			await expect(sections.first()).toBeVisible({ timeout: 30_000 })
			const main = await resolveColor(page, 'var(--color-main-background)')
			const radius = await bodyLength(
				page,
				'var(--border-radius-container-large)',
			)
			const looks = await sections.evaluateAll((els) =>
				els.map((el) => {
					const s = getComputedStyle(el)
					return {
						bg: s.backgroundColor,
						border: s.borderTopWidth,
						radius: s.borderTopLeftRadius,
					}
				}),
			)
			expect(looks.length).toBeGreaterThan(0)
			for (const look of looks) {
				expect(look).toEqual({ bg: main, border: '1px', radius })
			}
		})
	})

	// Counter-case: without the light layout the dashboard panel keeps Nextcloud's own edge.
	test('the dashboard panels are no cards under a set without the light layout', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'nextcloud' }, async () => {
			await page.goto(DASHBOARD, { waitUntil: 'domcontentloaded' })
			const panel = '#content.app-dashboard .panel'
			await expect(page.locator(panel).first()).toBeVisible({
				timeout: 30_000,
			})
			const layers = await page.evaluate(() =>
				[...document.querySelectorAll('link[rel="stylesheet"]')].map(
					(l) => (l as HTMLLinkElement).href,
				),
			)
			expect(layers.some((h) => h.includes('/css/workplace-layout.css'))).toBe(
				false,
			)
			const look = await computed(page, panel, ['border-top-width'])
			expect(look['border-top-width']).not.toBe('1px')
		})
	})
})

test.describe('the light layout draws the top bar of the boards', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::the-bar-the-grid-button-and-the-search-field
	test('a 68px bar, a 40px grid button and a 44px pill search field', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.setViewportSize({ width: 1440, height: 900 })
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			await expect(page.locator('#header').first()).toBeVisible({
				timeout: 30_000,
			})

			const headerHeight = await page.evaluate(() =>
				getComputedStyle(document.body)
					.getPropertyValue('--header-height')
					.trim(),
			)
			expect(headerHeight).toBe('68px')
			const header = await page.locator('#header').first().boundingBox()
			expect(Math.round(header?.height ?? 0)).toBe(68)

			const grid = page.locator('#header .app-menu__waffle.button-vue').first()
			await expect(grid).toBeVisible()
			const gridBox = await grid.boundingBox()
			expect(Math.round(gridBox?.width ?? 0)).toBe(40)
			expect(Math.round(gridBox?.height ?? 0)).toBe(40)

			const field = page.locator('#header .unified-search-menu button').first()
			await expect(field).toBeVisible()
			const look = await field.evaluate((el) => {
				const s = getComputedStyle(el)
				return {
					height: el.getBoundingClientRect().height,
					radius: s.borderTopLeftRadius,
					border: s.borderTopWidth,
					borderColour: s.borderTopColor,
					weight: s.fontWeight,
					colour: s.color,
				}
			})
			expect(Math.round(look.height)).toBe(44)
			expect(look.radius).toBe('22px')
			expect(look.border).toBe('1px')
			expect(look.borderColour).toBe(
				await resolveColor(page, 'var(--color-border-maxcontrast)'),
			)
			expect(look.weight).toBe('400')
			expect(look.colour).toBe(
				await resolveColor(page, 'var(--color-text-maxcontrast)'),
			)
		})
	})

	// @e2e workplace-layout::the-light-layout-uses-the-schemes-own-colours
	test('the bar reads the scheme main background and text, and the sheet writes no colour literal', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			await expect(page.locator('#header').first()).toBeVisible({
				timeout: 30_000,
			})
			const bar = await computed(page, '#header', [
				'background-color',
				'--nldesign-color-header-text',
			])
			const headerToken = await page.evaluate(() =>
				getComputedStyle(document.querySelector('#header') as Element)
					.getPropertyValue('--nldesign-component-header-background-color')
					.trim(),
			)
			// A set's own header token wins; Zuiddrecht names none, so the bar is the main background.
			expect(headerToken).toBe('')
			expect(bar['background-color']).toBe(
				await resolveColor(page, 'var(--color-main-background)'),
			)
			const text = await page.evaluate(() => {
				const header = document.querySelector('#header') as Element
				const probe = document.createElement('span')
				probe.style.setProperty(
					'color',
					'var(--nldesign-color-header-text)',
					'important',
				)
				header.appendChild(probe)
				const c = getComputedStyle(probe).color
				probe.remove()
				return c
			})
			expect(text).toBe(await resolveColor(page, 'var(--color-main-text)'))

			const css = stripComments(await servedCss(page, 'workplace-layout'))
			const literals =
				css.match(/#[0-9a-fA-F]{3,8}\b(?![\w-])|\b(?:rgb|rgba|hsl|hsla)\(/g)
				?? []
			// Ids in selectors (#header, #content) are not colours: keep only values after a colon.
			const valueLiterals = css
				.split(';')
				.map((decl) => decl.slice(decl.indexOf(':') + 1))
				.filter(
					(v) =>
						/#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{1,5})?\b|\b(?:rgb|rgba|hsl|hsla)\(/.test(
							v,
						) && !/[{}]/.test(v),
				)
			expect(valueLiterals, `colour literals: ${literals.join(' ')}`).toEqual(
				[],
			)
		})
	})
})

test.describe('the light layout draws the login page as a workplace card', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::the-logo-moves-above-the-card
	test('the guest logo stands 56px high above the card with the set logo, the stamp is gone', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const { page, close } = await anonymousPage(browser)
			try {
				await openLoginPage(page)
				const logo = page.locator('#header.header-guest .logo').first()
				await expect(logo).toBeVisible()
				const look = await logo.evaluate((el) => {
					const s = getComputedStyle(el)
					return {
						height: el.getBoundingClientRect().height,
						bottom: el.getBoundingClientRect().bottom,
						image: s.backgroundImage,
						setLogo: getComputedStyle(document.documentElement)
							.getPropertyValue('--nldesign-logo-url')
							.trim(),
					}
				})
				expect(Math.round(look.height)).toBe(56)
				expect(look.setLogo).not.toBe('')
				const setFile =
					/url\(["']?([^"')]+)["']?\)/.exec(look.setLogo)?.[1] ?? ''
				expect(setFile).not.toBe('')
				expect(look.image).toContain(setFile.split('/').pop() as string)

				const card = await page
					.locator('form[name="login"], .login-form')
					.first()
					.boundingBox()
				expect(card).not.toBeNull()
				expect(look.bottom).toBeLessThanOrEqual((card?.y ?? 0) + 1)

				// The in-card stamp the NL Design sheet draws is retired.
				const stamp = await page.evaluate(() => {
					const form = document.querySelector(
						'.guest-box, .login-box, form[name="login"]',
					)
					if (form === null) return 'none'
					return getComputedStyle(form, '::before').backgroundImage
				})
				expect(stamp).toBe('none')
			} finally {
				await close()
			}
		})
	})

	// @e2e workplace-layout::the-card-is-a-workplace-card
	test('the login card is at most 420px wide with a hairline, the container radius and the card shadow', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const { page, close } = await anonymousPage(browser)
			try {
				await page.setViewportSize({ width: 1440, height: 900 })
				await openLoginPage(page)
				const box = page.locator('.guest-box').first()
				await expect(box).toBeVisible()
				const look = await box.evaluate((el) => {
					const s = getComputedStyle(el)
					return {
						// 420px inside the hairline, as the board's card.
						width: (el as HTMLElement).clientWidth,
						border: s.borderTopWidth,
						radius: s.borderTopLeftRadius,
						shadow: s.boxShadow,
						// The top padding also makes room for a brand stripe; the sides are the 32px.
						padding: s.paddingInlineStart,
						paddingEnd: s.paddingInlineEnd,
						paddingBottom: s.paddingBottom,
					}
				})
				expect(look.width).toBeLessThanOrEqual(420)
				expect(look.width).toBeGreaterThan(300)
				expect(look.border).toBe('1px')
				const radius = await page.evaluate(() => {
					const probe = document.createElement('div')
					probe.style.setProperty(
						'border-radius',
						'var(--nldesign-component-login-box-border-radius, var(--border-radius-container-large))',
						'important',
					)
					document.body.appendChild(probe)
					const r = getComputedStyle(probe).borderTopLeftRadius
					probe.remove()
					return r
				})
				expect(look.radius).toBe(radius)
				const shadowToken = await resolveColor(
					page,
					'var(--nldesign-login-card-shadow-color, var(--nldesign-component-content-card-shadow-color, transparent))',
				)
				expect(shadowColour(look.shadow)).toBe(shadowToken)
				expect([look.padding, look.paddingEnd, look.paddingBottom]).toEqual([
					'32px',
					'32px',
					'32px',
				])
			} finally {
				await close()
			}
		})
	})

	// @e2e workplace-layout::a-set-without-a-watermark-draws-nothing
	test('a light set without a watermark image draws no mark on the login page', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'rijkshuisstijl' }, async () => {
			const { page, close } = await anonymousPage(browser)
			try {
				await openLoginPage(page)
				const loaded = await page.evaluate(() =>
					[...document.querySelectorAll('link[rel="stylesheet"]')].some(
						(l) =>
							(l as HTMLLinkElement).href.includes(
								'/css/workplace-layout.css',
							),
					),
				)
				expect(loaded, 'Rijkshuisstijl carries the light layout').toBe(true)
				const mark = await page.evaluate(
					() =>
						getComputedStyle(document.body, '::before').backgroundImage,
				)
				expect(mark).toBe('none')
			} finally {
				await close()
			}
		})
		// Counter-case: Zuiddrecht names its grey shield, so the same rule draws an image.
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const { page, close } = await anonymousPage(browser)
			try {
				await openLoginPage(page)
				const mark = await page.evaluate(
					() =>
						getComputedStyle(document.body, '::before').backgroundImage,
				)
				expect(mark).toContain('zuiddrecht-emblem-grey.svg')
			} finally {
				await close()
			}
		})
	})
})
