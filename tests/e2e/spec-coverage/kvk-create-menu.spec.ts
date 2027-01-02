/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The kvk set's create menu as board kvk/CreateMenu draws it, opened on a
 * Dossiq cases page at 1440px: the plus white on the magenta (#aa418c) square,
 * the entries in the body ink (#343434), their icons in the bar's petrol
 * (#00526e), and the menu hanging 3px over the bar's lower edge.
 *
 * The active set is put back through withThemeState().
 *
 * @spec openspec/specs/workplace-quick-add/spec.md#requirement-the-kvk-create-menu-draws-as-its-board
 */
import { test, expect } from '@playwright/test'

import { withThemeState } from './_theme-state'

const CASES = '/index.php/apps/dossiq/cases'
const WHITE = 'rgb(255, 255, 255)'
const MAGENTA = 'rgb(170, 65, 140)'
const INK = 'rgb(52, 52, 52)'
const PETROL = 'rgb(0, 82, 110)'

test.describe('the kvk create menu', () => {
	// @e2e workplace-quick-add::the-open-menu-at-1440px
	test('opened at 1440px it draws the board: white plus on magenta, ink entries, petrol icons, 3px over the bar', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
			await page.setViewportSize({ width: 1440, height: 900 })
			await page.goto(CASES, { waitUntil: 'domcontentloaded' })
			const button = page
				.locator('#header .thematiq-quick-add .thematiq-quick-add__button')
				.first()
			await expect(button).toBeVisible({ timeout: 30_000 })
			// The square at rest: the open button takes the action's hover shade.
			const rest = await button.evaluate((el) => ({
				background: getComputedStyle(el).backgroundColor,
				plus: getComputedStyle(el.querySelector('svg') as SVGElement).color,
			}))
			expect(rest.background).toBe(MAGENTA)
			expect(rest.plus).toBe(WHITE)
			await button.click()
			const menu = page.locator('#header .thematiq-quick-add__menu').first()
			await expect(menu).toBeVisible()
			await expect(
				menu.locator('.thematiq-quick-add__item').first(),
			).toBeVisible()

			const drawn = await page.evaluate(() => {
				const q = (sel: string) => document.querySelector(sel) as HTMLElement
				const button = q(
					'#header .thematiq-quick-add .thematiq-quick-add__button',
				)
				const plus = button.querySelector('svg') as SVGElement
				const items = Array.from(
					document.querySelectorAll(
						'#header .thematiq-quick-add__menu .thematiq-quick-add__item',
					),
				) as HTMLElement[]
				return {
					plusColor: getComputedStyle(plus).color,
					items: items
						.filter((item) => item.offsetParent !== null)
						.map((item) => {
							const icon = item.querySelector(
								'.thematiq-quick-add__mark svg',
							) as SVGElement | null
							return {
								label: (item.textContent ?? '').trim(),
								color: getComputedStyle(item).color,
								iconColor:
									icon === null
										? null
										: getComputedStyle(icon).color,
							}
						}),
					headerBottom: q('#header').getBoundingClientRect().bottom,
					menuTop: q(
						'#header .thematiq-quick-add__menu',
					).getBoundingClientRect().top,
				}
			})

			expect(drawn.plusColor, 'the plus on the open button').toBe(WHITE)
			expect(drawn.items.length).toBeGreaterThan(0)
			for (const item of drawn.items) {
				expect(item.color, item.label).toBe(INK)
				if (item.iconColor !== null) {
					expect(item.iconColor, item.label + ' icon').toBe(PETROL)
				}
			}
			expect(Math.round(drawn.headerBottom - drawn.menuTop)).toBe(3)
		})
	})
})
