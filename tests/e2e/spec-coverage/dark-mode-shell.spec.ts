/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/dark-mode/spec.md
 *
 * The shell as a dark user sees it: resolved colours read from the rendered
 * page, not stylesheet injection order.
 *
 * GLOBAL STATE: the dark probe set is made the active set for the file and the
 * previous set is put back afterwards (same as dark-mode.spec.ts).
 */
import { test, expect, type Page } from '@playwright/test'

import { DARK_PROBE_SET } from './_dark-probe-set'
import { contrastRatio } from './_theme-state'
import { activateTokenSet } from './_token-css'

const PROBE_URL = '/settings/user'

type Rgba = [number, number, number, number]

/** Parse `rgb()`, `rgba()` and the `color(srgb r g b / a)` form a browser reports. */
function parseColor(value: string): Rgba {
	const srgb =
		/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)$/.exec(
			value,
		)
	if (srgb !== null) {
		return [
			Math.round(Number(srgb[1]) * 255),
			Math.round(Number(srgb[2]) * 255),
			Math.round(Number(srgb[3]) * 255),
			srgb[4] === undefined ? 1 : Number(srgb[4]),
		]
	}
	const rgb = /^rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/.exec(value)
	if (rgb === null) {
		throw new Error(`unparseable colour: ${value}`)
	}
	return [
		Number(rgb[1]),
		Number(rgb[2]),
		Number(rgb[3]),
		rgb[4] === undefined ? 1 : Number(rgb[4]),
	]
}

function lightness([r, g, b]: Rgba): number {
	return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
}

async function paint(
	page: Page,
	selector: string,
): Promise<{ background: string; color: string }> {
	const locator = page.locator(selector).first()
	await locator.waitFor({ state: 'attached', timeout: 20_000 })
	return locator.evaluate((el) => {
		const cs = getComputedStyle(el)
		return { background: cs.backgroundColor, color: cs.color }
	})
}

let restore: (() => Promise<void>) | null = null

test.beforeAll(async ({ browser }) => {
	restore = await activateTokenSet(browser, DARK_PROBE_SET)
})

test.afterAll(async () => {
	if (restore !== null) {
		await restore()
	}
})

test.describe('the shell in dark mode', () => {
	test.use({ colorScheme: 'dark' })

	test('the header and navigation resolve to dark surfaces with text that reads', async ({
		page,
	}) => {
		await page.goto(PROBE_URL)
		const header = await paint(page, '#header')
		const nav = await paint(
			page,
			'#app-navigation-vue, .app-navigation, #app-navigation',
		)

		for (const [name, surface] of [
			['header', header],
			['navigation', nav],
		] as const) {
			expect(
				lightness(parseColor(surface.background)),
				`${name} surface is dark`,
			).toBeLessThan(0.25)
			expect(
				contrastRatio(surface.color, surface.background),
				`${name} text contrast`,
			).toBeGreaterThanOrEqual(4.5)
		}
	})

	test(
		// @e2e dark-mode::the-active-row-wash-remains-visible-in-dark-mode
		'the active navigation row paints a light wash that differs from the navigation surface',
		async ({ page }) => {
			await page.goto(PROBE_URL)
			const nav = await paint(
				page,
				'#app-navigation-vue, .app-navigation, #app-navigation',
			)
			const row = await paint(page, '.app-navigation-entry.active')

			const surface = parseColor(nav.background)
			const wash = parseColor(row.background)
			expect(
				wash[3],
				'the wash is translucent but not invisible',
			).toBeGreaterThan(0.05)
			expect(wash[3], 'the wash is translucent').toBeLessThan(1)
			expect(lightness(wash), 'the wash is a light wash').toBeGreaterThan(
				lightness(surface),
			)
			// What the row actually shows: the wash composited over the surface.
			const shown = surface.map((c, i) =>
				i < 3 ? wash[i] * wash[3] + c * (1 - wash[3]) : 1,
			) as Rgba
			expect(shown.slice(0, 3)).not.toEqual(surface.slice(0, 3))
			expect(
				lightness(shown),
				'the painted row is lighter than the surface',
			).toBeGreaterThan(lightness(surface) + 0.03)
		},
	)
})
