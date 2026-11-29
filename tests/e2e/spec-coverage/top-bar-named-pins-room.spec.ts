/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Named pins keep their room before the search field (REVIEW-THEMATIQ 16,
 * board DqKop). With menu.topBarTitles on, the last named pin ran 36 px under
 * the absolutely centred search field at 1440 px on every page. The field now
 * stays in the flow of the bar's end: at least 16 px after the last pin, and
 * nothing in the top bar overlaps on any page. Run with the Zuiddrecht set,
 * which carries the workplace header; the admin's topBarTitles and pins are
 * put back in afterAll.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { adminContext, api } from './_fixtures'
import {
	applyThemeState,
	restoreThemeState,
	type ThemeSnapshot,
} from './_theme-state'

const SETTINGS = '/index.php/apps/thematiq/app-menu/settings'
const DEFAULTS = '/index.php/apps/thematiq/app-menu/defaults'
const PINS = '/index.php/apps/thematiq/app-menu/pins'
const PAGES = [
	'/index.php/apps/files/',
	'/index.php/apps/dashboard/',
	'/index.php/settings/admin/theming',
	'/index.php/settings/user',
]
/** Four named pins: enough to reach the middle of the bar at 1440 px. */
const NAMED_PINS = ['files', 'dashboard', 'activity', 'photos']

type Box = { name: string, left: number, right: number, top: number, bottom: number }

/** The visible boxes of the top bar's parts, left to right. */
async function barBoxes(page: Page): Promise<{ pins: Box[], search: Box | null, end: Box[] }> {
	return page.evaluate(() => {
		const box = (el: Element, name: string) => {
			const r = el.getBoundingClientRect()
			return { name, left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom) }
		}
		const shown = (el: Element) => {
			const r = el.getBoundingClientRect()
			return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'
		}
		const pins = Array.from(document.querySelectorAll('#header nav.thematiq-app-pins a[data-thematiq-pin]'))
			.filter(shown)
			.map((el) => box(el, 'pin ' + (el.getAttribute('data-thematiq-pin') || '')))
		const field = Array.from(document.querySelectorAll('#header .unified-search-menu')).find(shown) || null
		const end = Array.from(document.querySelectorAll('#header .header-end > *'))
			.filter((el) => shown(el) && !el.classList.contains('unified-search-menu'))
			.map((el) => box(el, 'end ' + (el.id || el.className.toString().split(' ')[0])))
		return { pins, search: field ? box(field, 'search') : null, end }
	})
}

const overlaps = (a: Box, b: Box): boolean =>
	a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

test.describe('named pins keep their room before the search field', () => {
	test.describe.configure({ mode: 'serial' })

	let snapshot: ThemeSnapshot | null = null
	let topBarTitlesBefore = false
	let pinsBefore: string[] = []

	test.beforeAll(async ({ browser }) => {
		const ctx = await adminContext(browser)
		try {
			const page = await ctx.newPage()
			snapshot = await applyThemeState(page, { tokenSet: 'zuiddrecht' })
			await page.goto(PAGES[0], { waitUntil: 'domcontentloaded' })
			topBarTitlesBefore = (await api(page, 'GET', SETTINGS)).json.effective.topBarTitles === true
			pinsBefore = await page.evaluate(() => {
				const state = (window as unknown as { OCP?: { InitialState?: { loadState: (a: string, k: string, f: unknown) => { pins?: string[] } | null } } })
					.OCP?.InitialState?.loadState('thematiq', 'app-menu', null)
				return Array.isArray(state?.pins) ? state.pins : []
			})
			expect((await api(page, 'POST', PINS, { pins: NAMED_PINS })).status).toBe(200)
			expect((await api(page, 'POST', DEFAULTS, { settings: { topBarTitles: true } })).status).toBe(200)
		} finally {
			await ctx.close()
		}
	})

	test.afterAll(async ({ browser }) => {
		const ctx = await adminContext(browser)
		try {
			const page = await ctx.newPage()
			await page.goto(PAGES[0], { waitUntil: 'domcontentloaded' })
			await api(page, 'POST', DEFAULTS, { settings: { topBarTitles: topBarTitlesBefore } })
			await api(page, 'POST', PINS, { pins: pinsBefore })
			if (snapshot !== null) {
				await restoreThemeState(page, snapshot)
			}
		} finally {
			await ctx.close()
		}
	})

	for (const width of [1440, 1280]) {
		for (const path of PAGES) {
			// @e2e workplace-layout::named-pins-keep-their-room
			test(`${width} px ${path}: the search field starts 16 px after the last named pin and nothing overlaps`, async ({ page }) => {
				await page.setViewportSize({ width, height: 900 })
				await page.goto(path, { waitUntil: 'load' })
				await expect(page.locator('#header nav.thematiq-app-pins a[data-thematiq-pin] .thematiq-app-pins__name').first()).toBeVisible()
				const { pins, search, end } = await barBoxes(page)
				expect(pins.length, 'every pin that fits is shown').toBeGreaterThan(0)
				expect(search, 'the search field is in the bar').not.toBeNull()
				const lastPin = pins.reduce((a, b) => (b.right > a.right ? b : a))
				expect(search!.left - lastPin.right, `${lastPin.name} ends ${lastPin.right}, search starts ${search!.left}`).toBeGreaterThanOrEqual(16)
				const parts = [...pins, search!, ...end]
				for (let i = 0; i < parts.length; i++) {
					for (let j = i + 1; j < parts.length; j++) {
						expect(overlaps(parts[i], parts[j]), `${parts[i].name} [${parts[i].left},${parts[i].right}] overlaps ${parts[j].name} [${parts[j].left},${parts[j].right}]`).toBe(false)
					}
				}
			})
		}
	}
})
