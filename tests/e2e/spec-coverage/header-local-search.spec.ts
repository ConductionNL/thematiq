/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/workplace-layout/spec.md
 *
 * An app with its own search (Deck) opens Nextcloud's local search bar over
 * the bar's search field, with a 'Search everywhere' button inside it. With
 * the workplace bar (the Zuiddrecht set) the field used to stand beside the
 * local bar and squeeze it, so the button lay over the input and a normal
 * click did not reach it (REVIEW-THEMATIQ 18). Here the local bar takes the
 * field's place, its button is what a click at its centre hits, and that
 * click opens the global search. The token set is put back through
 * withThemeState(). Without Deck the test is reported as skipped by name.
 */
import { test, expect, type Page } from '@playwright/test'

import { api } from './_fixtures'
import { withThemeState } from './_theme-state'

const DECK = '/index.php/apps/deck/'

/** Whether an app is enabled for the current user, read from its navigation entry. */
async function appEnabled(page: Page, appId: string): Promise<boolean> {
	const res = await api(
		page,
		'GET',
		'/ocs/v2.php/core/navigation/apps?format=json',
	)
	const entries: Array<{ id: string }> = res.json?.ocs?.data ?? []
	return entries.some((entry) => entry.id === appId)
}

test.describe('the local search in the workplace bar', () => {
	for (const width of [1440, 1100]) {
		test(`@e2e 'Search everywhere' on Deck is clickable at ${width} px`, async ({
			page,
			browser,
		}) => {
			await page.goto('/index.php/apps/files/', {
				waitUntil: 'domcontentloaded',
			})
			test.skip(!(await appEnabled(page, 'deck')), 'Deck is not installed')
			await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
				await page.setViewportSize({ width, height: 900 })
				await page.goto(DECK, { waitUntil: 'domcontentloaded' })

				await page.locator('#header .unified-search-input__button').click()
				const local = page.locator('#header .local-unified-search--open')
				await expect(local).toBeVisible()

				// The global field steps aside while the local bar is open.
				await expect(
					page.locator('#header .unified-search-input'),
				).toBeHidden()

				const everywhere = local.locator(
					'.local-unified-search__global-search',
				)
				await expect(everywhere).toBeVisible()

				// The local input keeps room of its own before the button.
				const boxes = await local.evaluate((bar) => {
					const input = bar.querySelector('input') as HTMLElement
					const button = bar.querySelector(
						'.local-unified-search__global-search',
					) as HTMLElement
					const i = input.getBoundingClientRect()
					const b = button.getBoundingClientRect()
					const top = document.elementFromPoint(
						b.left + b.width / 2,
						b.top + b.height / 2,
					)
					return {
						room: b.left - i.left,
						hit: top !== null && button.contains(top),
					}
				})
				expect(
					boxes.room,
					'room for typing before the button',
				).toBeGreaterThan(120)
				expect(boxes.hit, "the button's centre reaches the button").toBe(
					true,
				)

				// A normal click, without force, opens the global search.
				await everywhere.click()
				await expect(page.locator('.unified-search-modal')).toBeVisible()
			})
		})
	}
})
