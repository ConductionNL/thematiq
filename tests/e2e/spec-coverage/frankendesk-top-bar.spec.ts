/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * La Frankendesk's top bar as board Header draws it, measured on Files at
 * 1440px with five named pins, the bell and the user chip:
 *
 *   - the search field is the board's field: the field fill, no box but a 2px
 *     underline in the field edge, square, 40px, and 394px wide;
 *   - the bar starts 24px in and the pins are 40px high, square and in the
 *     text colour, which outranks css/header-hairline.css's own pin rules
 *     (the set marks no open pin, so the open pin's rule is not reached);
 *   - the user chip ends 20px from the window's right edge.
 *
 * Pins and top bar titles are set through thematiq's app menu API and put
 * back afterwards; the active set goes back through restoreThemeState().
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { adminContext, api } from './_fixtures'
import {
	applyThemeState,
	resolveColor,
	restoreThemeState,
	type ThemeSnapshot,
} from './_theme-state'

const FILES = '/index.php/apps/files/'
const SETTINGS = '/index.php/apps/thematiq/app-menu/settings'
const DEFAULTS = '/index.php/apps/thematiq/app-menu/defaults'
const PINS = '/index.php/apps/thematiq/app-menu/pins'
const NAMED_PINS = ['files', 'dashboard', 'activity', 'photos', 'office']

/** Open Files at 1440px and wait for the named pins. */
async function openFiles(page: Page): Promise<void> {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(FILES, { waitUntil: 'load' })
	await expect(
		page
			.locator(
				'#header nav.thematiq-app-pins a[data-thematiq-pin] .thematiq-app-pins__name',
			)
			.first(),
	).toBeVisible({ timeout: 30_000 })
}

/** The bar's measured parts. */
async function bar(page: Page) {
	return page.evaluate(() => {
		const shown = (el: Element) => {
			const r = el.getBoundingClientRect()
			return (
				r.width > 0
				&& r.height > 0
				&& getComputedStyle(el).visibility !== 'hidden'
			)
		}
		const header = document.querySelector('#header') as HTMLElement
		const menu = [
			...document.querySelectorAll('#header .unified-search-menu'),
		].find(shown) as HTMLElement | undefined
		const field = menu?.querySelector(
			'.unified-search-input__button, .unified-search-input__field',
		) as HTMLElement | null
		const fs = field ? getComputedStyle(field) : null
		const pins = [
			...document.querySelectorAll(
				'#header .thematiq-app-pins__pin[data-thematiq-pin]',
			),
		].filter(shown) as HTMLElement[]
		const chip = document.querySelector(
			'#header #user-menu',
		) as HTMLElement | null
		return {
			padStart: getComputedStyle(header).paddingInlineStart,
			menuWidth: menu ? Math.round(menu.getBoundingClientRect().width) : null,
			field: fs && {
				height: Math.round(field!.getBoundingClientRect().height),
				bg: fs.backgroundColor,
				top: fs.borderTopWidth,
				bottom: `${fs.borderBottomWidth} ${fs.borderBottomStyle} ${fs.borderBottomColor}`,
				radius: fs.borderTopLeftRadius,
			},
			pinHeights: pins.map((p) =>
				Math.round(p.getBoundingClientRect().height),
			),
			pins: pins.map((p) => {
				const ps = getComputedStyle(p)
				return {
					radius: ps.borderTopLeftRadius,
					color: ps.color,
					current: p.getAttribute('aria-current'),
				}
			}),
			chipRight:
				chip && shown(chip)
					? Math.round(chip.getBoundingClientRect().right)
					: null,
		}
	})
}

/** A custom property resolved to a colour on the page. */
async function colour(page: Page, name: string): Promise<string> {
	return resolveColor(page, `var(${name})`)
}

test.describe('La Frankendesk top bar', () => {
	test.describe.configure({ mode: 'serial' })

	let snapshot: ThemeSnapshot | null = null
	let titlesBefore = false
	let pinsBefore: string[] = []

	test.beforeAll(async ({ browser }) => {
		const ctx = await adminContext(browser)
		try {
			const page = await ctx.newPage()
			snapshot = await applyThemeState(page, { tokenSet: 'frankendesk' })
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			titlesBefore =
				(await api(page, 'GET', SETTINGS)).json.effective.topBarTitles
				=== true
			pinsBefore = await page.evaluate(() => {
				const state = (
					window as unknown as {
						OCP?: {
							InitialState?: {
								loadState: (
									a: string,
									k: string,
									f: unknown,
								) => { pins?: string[] } | null
							}
						}
					}
				).OCP?.InitialState?.loadState('thematiq', 'app-menu', null)
				return Array.isArray(state?.pins) ? state.pins : []
			})
			expect(
				(await api(page, 'POST', PINS, { pins: NAMED_PINS })).status,
			).toBe(200)
			expect(
				(
					await api(page, 'POST', DEFAULTS, {
						settings: { topBarTitles: true },
					})
				).status,
			).toBe(200)
		} finally {
			await ctx.close()
		}
	})

	test.afterAll(async ({ browser }) => {
		const ctx = await adminContext(browser)
		try {
			const page = await ctx.newPage()
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			await api(page, 'POST', DEFAULTS, {
				settings: { topBarTitles: titlesBefore },
			})
			await api(page, 'POST', PINS, { pins: pinsBefore })
			if (snapshot !== null) {
				await restoreThemeState(page, snapshot)
			}
		} finally {
			await ctx.close()
		}
	})

	// @e2e frankendesk-token-set::the-search-field
	test("the search field is the board's field: fill, 2px underline, square, 40px, 394px", async ({
		page,
	}) => {
		await openFiles(page)
		const b = await bar(page)
		expect(b.field, 'the header search field is drawn').not.toBeNull()
		expect(b.field!.height).toBe(40)
		expect(b.field!.bg).toBe(await colour(page, '--frankendesk-workplace-field'))
		expect(b.field!.top).toBe('0px')
		expect(b.field!.bottom).toBe(
			`2px solid ${await colour(page, '--frankendesk-workplace-field-edge')}`,
		)
		expect(b.field!.radius).toBe('0px')
		expect(b.menuWidth).not.toBeNull()
		expect(b.menuWidth!).toBeLessThanOrEqual(394)
	})

	// @e2e frankendesk-token-set::the-bars-start-and-the-pins
	test("the bar starts 24px in and the pins are the set's 40px square pins, over the hairline bar's", async ({
		page,
	}) => {
		await openFiles(page)
		const b = await bar(page)
		expect(b.padStart).toBe('24px')
		expect(b.pinHeights.length).toBeGreaterThan(1)
		for (const h of b.pinHeights) expect(h).toBe(40)
		// The set's boards never mark the open app in the bar
		// (--thematiq-pin-current: none), so every pin is a plain pin here.
		const text = await colour(page, '--frankendesk-workplace-text')
		for (const pin of b.pins) {
			expect(pin.current).toBeNull()
			expect(pin.radius).toBe('0px')
			expect(pin.color).toBe(text)
		}
	})

	// @e2e frankendesk-token-set::the-search-field-reaches-its-board-width
	test('with five named pins the chip ends 20px from the edge and the search is 394px wide', async ({
		page,
	}) => {
		await openFiles(page)
		const b = await bar(page)
		expect(b.pinHeights.length, 'the five named pins are in the bar').toBe(
			NAMED_PINS.length,
		)
		expect(b.chipRight, 'the user chip is drawn').not.toBeNull()
		expect(1440 - b.chipRight!).toBe(20)
		expect(
			Math.abs(b.menuWidth! - 394),
			`search ${b.menuWidth}px`,
		).toBeLessThanOrEqual(2)
	})
})
