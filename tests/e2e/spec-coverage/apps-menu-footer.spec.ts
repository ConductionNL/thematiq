/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The footer of the apps menu (thematiq#3792, reported in thematiq#3599): as
 * much space above its rows as below them, every create entry with its icon,
 * and the create rows above the footer, which is the last row. Nextcloud's own
 * action row under the grid steps back while the Create row is drawn, so no
 * create entry stands under the footer.
 *
 * On a real Nextcloud with the Zuiddrecht set, which carries the workplace
 * header, at 1440 and 390 pixels wide. The token set goes back in afterAll.
 *
 * @spec openspec/specs/apps-menu-create/spec.md#requirement-the-create-row-offers-what-nextcloud-offers
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { adminContext } from './_fixtures'
import {
	applyThemeState,
	restoreThemeState,
	type ThemeSnapshot,
} from './_theme-state'

const FILES = '/index.php/apps/files/'

type Footer = {
	above: number
	below: number
	order: string[]
	coreRowShown: boolean
	chipsWithoutIcon: string[]
}

/** Open the apps menu on Files and measure its footer and rows. */
async function measure(page: Page): Promise<Footer> {
	await page.goto(FILES, { waitUntil: 'domcontentloaded' })
	await page.locator('.app-menu__waffle').click()
	const grid = page.locator('.app-menu__grid[data-thematiq-app-menu]')
	await expect(grid).toBeVisible({ timeout: 30_000 })
	await expect(grid.locator(':scope > [data-thematiq-row="footer"]')).toBeVisible()
	await expect(grid.locator(':scope > [data-thematiq-row="create"]')).toBeVisible({
		timeout: 15_000,
	})
	return page.evaluate(() => {
		const pop = document.querySelector('.app-menu__popover') as HTMLElement
		const footer = pop.querySelector(
			'[data-thematiq-row="footer"]',
		) as HTMLElement
		const box = footer.getBoundingClientRect()
		const style = getComputedStyle(footer)
		const kids = [...footer.children].map((c) => c.getBoundingClientRect())
		const top = Math.min(...kids.map((k) => k.top))
		const bottom = Math.max(...kids.map((k) => k.bottom))
		const panel = pop.getBoundingClientRect()
		const panelStyle = getComputedStyle(pop)
		const visible = (el: Element): boolean =>
			!(el as HTMLElement).hidden && el.getBoundingClientRect().height > 0
		const order = [
			...pop.querySelectorAll('.app-menu__grid > [data-thematiq-row]'),
		]
			.filter(visible)
			.filter((el) => el.getAttribute('data-thematiq-row') !== 'live')
			.sort(
				(a, b) =>
					a.getBoundingClientRect().top - b.getBoundingClientRect().top,
			)
			.map((el) => el.getAttribute('data-thematiq-row') ?? '')
		const core = pop.querySelector(':scope > .app-menu-actions')
		const chips = [
			...pop.querySelectorAll(
				'[data-thematiq-row="create"] > *, [data-thematiq-row="create-more"] > *',
			),
		]
		return {
			// From under the rule to the first line of the footer.
			above: top - box.top - parseFloat(style.borderTopWidth),
			// From the last line of the footer to the panel's edge.
			below: panel.bottom - parseFloat(panelStyle.borderBottomWidth) - bottom,
			order,
			coreRowShown: core !== null && getComputedStyle(core).display !== 'none',
			chipsWithoutIcon: chips
				.filter((chip) => chip.querySelector('svg, img') === null)
				.map((chip) => (chip.textContent ?? '').trim()),
		}
	})
}

test.describe('the apps menu footer', () => {
	let snapshot: ThemeSnapshot | null = null

	test.beforeAll(async ({ browser }) => {
		const ctx = await adminContext(browser)
		try {
			snapshot = await applyThemeState(await ctx.newPage(), {
				tokenSet: 'zuiddrecht',
			})
		} finally {
			await ctx.close()
		}
	})

	test.afterAll(async ({ browser }) => {
		if (snapshot === null) {
			return
		}
		const ctx = await adminContext(browser)
		try {
			await restoreThemeState(await ctx.newPage(), snapshot)
		} finally {
			await ctx.close()
		}
	})

	for (const width of [1440, 390]) {
		test(`at ${width} wide: even spacing, icons and the footer last`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 900 })
			const footer = await measure(page)

			expect(
				Math.abs(footer.above - footer.below),
				JSON.stringify(footer),
			).toBeLessThanOrEqual(1)
			expect(footer.chipsWithoutIcon).toEqual([])
			expect(footer.coreRowShown).toBe(false)
			expect(footer.order.at(-1)).toBe('footer')
			expect(footer.order.indexOf('create')).toBeLessThan(
				footer.order.indexOf('footer'),
			)
		})
	}
})
