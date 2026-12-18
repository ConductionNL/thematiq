/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * La Frankendesk's apps menu as board AppMenu draws it, opened from the
 * waffle on Files and measured in the browser:
 *
 *   - every app is a card: a column padded 14px 10px 12px inside a 1px
 *     line with square corners, a 44px square icon ground with a 26px glyph
 *     over the name (15px medium) and the purpose line (12px muted), the
 *     cards 8px apart in a 760px square panel; the open app is light violet
 *     under a violet edge with a white icon ground;
 *   - the user's name in the bar is in the ink and the avatar's initials
 *     bold; the "Apps" title and the section headings are bold, the title in
 *     the ink;
 *   - with Zuiddrecht active the same menu keeps its own tiles and panel.
 *
 * The active set goes back through withThemeState().
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { resolveColor, thematiqLayers, withThemeState } from './_theme-state'

const FILES = '/index.php/apps/files/'
const GRID = '.app-menu__grid[data-thematiq-app-menu]'

/** Open the apps menu on Files at 1440px. */
async function openMenu(page: Page): Promise<void> {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(FILES, { waitUntil: 'domcontentloaded' })
	await page.locator('.app-menu__waffle').click()
	await expect(page.locator(`${GRID} > a.app-item`).first()).toBeVisible({
		timeout: 30_000,
	})
}

/** The panel, the tiles and the titles as the browser computes them. */
async function menu(page: Page) {
	return page.evaluate((GRID) => {
		const grid = document.querySelector(GRID) as HTMLElement
		const panel = grid.closest('.app-menu__popover') as HTMLElement | null
		const tiles = [
			...grid.querySelectorAll(':scope > a.app-item'),
		] as HTMLElement[]
		const shown = tiles.filter((t) => t.getBoundingClientRect().width > 0)
		const tile = (t: HTMLElement) => {
			const s = getComputedStyle(t)
			const circle = t.querySelector('.app-item__circle') as HTMLElement
			const cs = getComputedStyle(circle)
			const glyph = (circle.querySelector('svg') as Element | null) ?? null
			const glyphBox = glyph ? glyph.getBoundingClientRect() : null
			const glyphBefore = getComputedStyle(circle, '::before')
			const label = t.querySelector('.app-item__label') as HTMLElement
			const description = t.querySelector(
				'.thematiq-app-menu__description',
			) as HTMLElement | null
			return {
				active: t.classList.contains('app-item--active'),
				direction: s.flexDirection,
				padding: s.padding,
				border: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`,
				radius: s.borderTopLeftRadius,
				bg: s.backgroundColor,
				circle: {
					w: Math.round(circle.getBoundingClientRect().width),
					h: Math.round(circle.getBoundingClientRect().height),
					radius: cs.borderTopLeftRadius,
					bg: cs.backgroundColor,
				},
				glyph: glyphBox
					? Math.round(glyphBox.width)
					: Math.round(parseFloat(glyphBefore.width) || 0),
				circleAbove:
					circle.getBoundingClientRect().bottom
					<= label.getBoundingClientRect().top,
				label: {
					size: getComputedStyle(label).fontSize,
					weight: getComputedStyle(label).fontWeight,
					align: getComputedStyle(label).textAlign,
				},
				description: description && {
					size: getComputedStyle(description).fontSize,
					colour: getComputedStyle(description).color,
				},
			}
		}
		const title = document.querySelector(
			'.app-menu__popover-base .thematiq-app-menu__apps-title',
		) as HTMLElement | null
		const headings = [
			...document.querySelectorAll(
				'.app-menu__popover-base .thematiq-app-menu__heading .thematiq-app-menu__title',
			),
		] as HTMLElement[]
		const a = shown[0]?.getBoundingClientRect()
		const b = shown[1]?.getBoundingClientRect()
		return {
			panel: panel && {
				width: Math.round(panel.getBoundingClientRect().width),
				radius: getComputedStyle(panel).borderTopLeftRadius,
			},
			gap: getComputedStyle(grid).columnGap,
			step: a && b ? Math.round(b.left - a.right) : null,
			tiles: shown.map(tile),
			title: title && {
				weight: getComputedStyle(title).fontWeight,
				colour: getComputedStyle(title).color,
				text: title.textContent?.trim(),
			},
			headings: headings.map((h) => getComputedStyle(h).fontWeight),
			chip: (() => {
				const name = document.querySelector(
					'#header .thematiq-user-chip__name',
				) as HTMLElement | null
				const avatar = document.querySelector(
					'#header .thematiq-user-chip__avatar',
				) as HTMLElement | null
				return {
					name: name && getComputedStyle(name).color,
					initials: avatar && getComputedStyle(avatar).fontWeight,
				}
			})(),
		}
	}, GRID)
}

/** A custom property resolved to a colour on the page. */
async function colour(page: Page, name: string): Promise<string> {
	return resolveColor(page, `var(${name})`)
}

test.describe('La Frankendesk apps menu cards', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e frankendesk-token-set::apps-are-cards
	test('every app is a card with a 44px square icon ground, the open one light violet', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await openMenu(page)
			const m = await menu(page)
			const line = await colour(page, '--frankendesk-workplace-line')
			expect(m.panel?.width).toBe(760)
			expect(m.panel?.radius).toBe('0px')
			expect(m.gap).toBe('8px')
			expect(m.tiles.length).toBeGreaterThan(1)
			const muted = await colour(page, '--frankendesk-workplace-muted')
			for (const t of m.tiles) {
				expect(t.direction).toBe('column')
				expect(t.padding).toBe('14px 10px 12px')
				expect(t.radius).toBe('0px')
				expect(t.circle.w).toBe(44)
				expect(t.circle.h).toBe(44)
				expect(t.circle.radius).toBe('0px')
				expect(t.glyph).toBe(26)
				expect(t.circleAbove).toBe(true)
				expect(t.label).toEqual({
					size: '15px',
					weight: '500',
					align: 'center',
				})
				if (t.description !== null) {
					expect(t.description).toEqual({ size: '12px', colour: muted })
				}
				if (!t.active) expect(t.border).toBe(`1px solid ${line}`)
			}
			const open = m.tiles.find((t) => t.active)
			expect(open, 'Files is the open app').toBeDefined()
			const link = await colour(page, '--frankendesk-workplace-link')
			expect(open!.border).toBe(`1px solid ${link}`)
			expect(open!.bg).toBe(
				await colour(page, '--frankendesk-workplace-active'),
			)
			expect(open!.circle.bg).toBe(
				await colour(page, '--frankendesk-workplace-card'),
			)
		})
	})

	// @e2e frankendesk-token-set::the-chip-and-the-titles
	test("the user's name is in the ink, the initials bold, the Apps title and section headings bold", async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await openMenu(page)
			const m = await menu(page)
			const ink = await colour(page, '--frankendesk-workplace-ink')
			expect(m.chip.name, 'the bar draws the user chip').not.toBeNull()
			expect(m.chip.name).toBe(ink)
			expect(m.chip.initials).toBe('700')
			expect(m.title, 'the menu draws its Apps title').not.toBeNull()
			expect(m.title!.weight).toBe('700')
			expect(m.title!.colour).toBe(ink)
			expect(
				m.headings.length,
				'the menu draws a section heading',
			).toBeGreaterThan(0)
			for (const weight of m.headings) expect(weight).toBe('700')
		})
	})

	// @e2e frankendesk-token-set::other-sets-keep-their-menu
	test('Zuiddrecht keeps its own tiles and panel', async ({ page, browser }) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await openMenu(page)
			expect(await thematiqLayers(page)).not.toContain(
				'token-overrides/frankendesk',
			)
			const m = await menu(page)
			expect(m.panel?.width).not.toBe(760)
			for (const t of m.tiles) {
				expect(t.padding).not.toBe('14px 10px 12px')
				expect(`${t.circle.w}x${t.circle.h} ${t.circle.radius}`).not.toBe(
					'44x44 0px',
				)
			}
		})
	})
})
