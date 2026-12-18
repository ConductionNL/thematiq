/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * La Frankendesk's workplace chrome in the browser, on a Files page:
 *
 *   - the bundle's brand ramp resolves to bleu France #000091;
 *   - a control reached with the keyboard draws the 2px card-coloured gap and
 *     the 4px focus blue around it;
 *   - the bar opens with the band: a strip at its top edge, the band's height,
 *     in the band colour, a 68px bar padded by that height;
 *   - the bell's glyph is in the set's text colour.
 *
 * Each is measured on the page as the browser computes it, with Zuiddrecht as
 * the counter-case where another set must not get the look. The active set
 * goes back through withThemeState().
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { resolveColor, withThemeState } from './_theme-state'

const FILES = '/index.php/apps/files/'

/** A custom property as the root computes it, resolved to a colour. */
async function rootColour(page: Page, name: string): Promise<string> {
	return resolveColor(page, `var(${name})`)
}

/** Open Files at 1440px and wait for the bar. */
async function openFiles(page: Page): Promise<void> {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(FILES, { waitUntil: 'domcontentloaded' })
	await expect(page.locator('#header').first()).toBeVisible({ timeout: 30_000 })
}

test.describe('La Frankendesk workplace chrome', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e frankendesk-token-set::the-set-wears-the-tricolore
	test("the bundle's brand ramp resolves to bleu France", async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await openFiles(page)
			const blue = await resolveColor(page, '#000091')
			expect(await rootColour(page, '--lasuite-color-brand-650')).toBe(blue)
			expect(await rootColour(page, '--lasuite-color-brand-550')).toBe(blue)
			expect(await rootColour(page, '--nldesign-color-primary')).toBe(blue)
		})
	})

	// @e2e frankendesk-token-set::the-ring
	test('a control reached with the keyboard draws the 2px card gap and the 4px focus blue', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await openFiles(page)
			let ring: { shadow: string; outline: string } | null = null
			for (let i = 0; i < 20 && ring === null; i++) {
				await page.keyboard.press('Tab')
				ring = await page.evaluate(() => {
					const el = document.activeElement
					if (
						el === null
						|| el === document.body
						|| !el.matches(':focus-visible')
					)
						return null
					const s = getComputedStyle(el)
					return { shadow: s.boxShadow, outline: s.outlineStyle }
				})
			}
			expect(ring, 'a control took keyboard focus').not.toBeNull()
			const card = await rootColour(page, '--frankendesk-workplace-card')
			const focus = await resolveColor(
				page,
				'var(--nldesign-focus-ring-color, #0a76f6)',
			)
			// Computed as "<colour> 0px 0px 0px 2px, <colour> 0px 0px 0px 4px".
			const layers = ring!.shadow.split(/,(?![^(]*\))/).map((l) => l.trim())
			expect(layers).toHaveLength(2)
			expect(layers[0]).toBe(`${card} 0px 0px 0px 2px`)
			expect(layers[1]).toBe(`${focus} 0px 0px 0px 4px`)
		})
	})

	// @e2e frankendesk-token-set::the-bar-opens-with-the-band
	test('the bar opens with the band at its top edge and is 68px high, padded by the band', async ({
		page,
		browser,
	}) => {
		const band = async () =>
			page.evaluate(() => {
				const header = document.querySelector('#header') as Element
				const after = getComputedStyle(header, '::after')
				const own = getComputedStyle(header)
				return {
					content: after.content,
					top: after.top,
					height: after.height,
					ground: after.backgroundImage,
					headerHeight: Math.round(header.getBoundingClientRect().height),
					variable: getComputedStyle(document.body)
						.getPropertyValue('--header-height')
						.trim(),
					paddingTop: own.paddingTop,
					bandHeight: getComputedStyle(document.documentElement)
						.getPropertyValue('--frankendesk-workplace-band-height')
						.trim(),
				}
			})
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await openFiles(page)
			const drawn = await band()
			expect(drawn.content).not.toBe('none')
			expect(drawn.top).toBe('0px')
			const height = drawn.bandHeight === '' ? '4px' : drawn.bandHeight
			expect(drawn.height).toBe(height)
			// The band is the tricolore: blue, the line grey and red in thirds.
			expect(drawn.ground).toMatch(/^linear-gradient\(90deg/)
			expect(drawn.ground).toContain(
				await rootColour(page, '--frankendesk-workplace-band-blue'),
			)
			expect(drawn.ground).toContain(
				await rootColour(page, '--frankendesk-workplace-band-red'),
			)
			expect(drawn.variable).toBe('68px')
			expect(drawn.headerHeight).toBe(68)
			expect(drawn.paddingTop).toBe(height)
		})
		// Counter-case: Zuiddrecht's bar has no such band.
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await openFiles(page)
			const drawn = await band()
			expect(drawn.ground).not.toContain(await resolveColor(page, '#000091'))
			expect(drawn.headerHeight).toBe(68)
		})
	})

	// @e2e frankendesk-token-set::the-bell-glyph-is-in-the-text-colour
	test("the bell's glyph is in the set's text colour", async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await openFiles(page)
			const bell = page
				.locator('#header #notifications .header-menu__trigger')
				.first()
			await expect(bell).toBeAttached({ timeout: 30_000 })
			const colour = await bell.evaluate((el) => {
				const svg = el.querySelector('svg') as SVGElement | null
				return {
					button: getComputedStyle(el).color,
					glyph: svg === null ? '' : getComputedStyle(svg).color,
				}
			})
			const text = await rootColour(page, '--frankendesk-workplace-text')
			expect(colour.button).toBe(text)
			if (colour.glyph !== '') expect(colour.glyph).toBe(text)
			// The grid button next to it is the link blue, not the text colour.
			const grid = await page
				.locator('#header .app-menu__waffle.button-vue')
				.first()
				.evaluate((el) => getComputedStyle(el).color)
			expect(grid).toBe(await rootColour(page, '--frankendesk-workplace-link'))
			expect(grid).not.toBe(text)
		})
	})
})
