/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The workplace bar on a Dossiq page at 1440px, under the Zuiddrecht set
 * (workplace header style): the search field is 560px wide and centred in the
 * bar's content box, so it starts at 437px (14px start padding, 20px end
 * padding), and the bell, the contacts menu, the divider and the person follow
 * it, in that order, at the end of the bar.
 *
 * The active set is put back through withThemeState().
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-lays-the-bar-out-as-dqheader
 */
import { test, expect } from '@playwright/test'

import { withThemeState } from './_theme-state'

const DOSSIQ = '/index.php/apps/dossiq/'

test.describe('the workplace bar on a Dossiq page', () => {
	// @e2e workplace-layout::the-bar-of-dqcases
	test('at 1440px the search starts at 437px and the bell, contacts, divider and person close the bar', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.setViewportSize({ width: 1440, height: 900 })
			await page.goto(DOSSIQ, { waitUntil: 'domcontentloaded' })
			const field = page.locator('#header .unified-search-menu').first()
			await expect(field).toBeVisible({ timeout: 30_000 })
			await expect(page.locator('#header #user-menu')).toBeVisible()

			const bar = await page.evaluate(() => {
				const box = (sel: string) => {
					const el = document.querySelector(sel)
					return el === null ? null : el.getBoundingClientRect()
				}
				const beforePerson = document.querySelector(
					'#header .header-end > :has(+ #user-menu)',
				)
				const divider =
					beforePerson === null
						? null
						: getComputedStyle(beforePerson, '::after')
				return {
					header: box('#header'),
					search: box('#header .unified-search-menu'),
					bell: box('#header #notifications .header-menu__trigger'),
					contacts: box('#header #contactsmenu .header-menu__trigger'),
					person: box('#header #user-menu'),
					dividerWidth: divider?.width ?? null,
					dividerHeight: divider?.height ?? null,
					beforePersonId: beforePerson?.id ?? null,
				}
			})

			expect(bar.search, 'the search field').not.toBeNull()
			// Centred in the flex row, the field lands within a pixel of 437px (437.8px measured).
			expect(Math.abs(bar.search!.left - 437)).toBeLessThan(1)
			expect(Math.round(bar.search!.width)).toBe(560)

			expect(bar.bell, 'the bell').not.toBeNull()
			expect(bar.contacts, 'the contacts menu').not.toBeNull()
			expect(bar.person, 'the person').not.toBeNull()
			// Bell, contacts, divider, person: left to right, all after the field.
			expect(bar.bell!.left).toBeGreaterThan(bar.search!.right)
			expect(bar.contacts!.left).toBeGreaterThan(bar.bell!.right - 1)
			expect(bar.person!.left).toBeGreaterThan(bar.contacts!.right)
			// The divider is drawn after the control that stands before the person.
			expect(bar.beforePersonId).toBe('contactsmenu')
			expect(bar.dividerWidth).toBe('1px')
			expect(bar.dividerHeight).toBe('28px')
			// The person closes the bar: 20px end padding.
			expect(Math.round(bar.header!.right - bar.person!.right)).toBe(20)
		})
	})
})
