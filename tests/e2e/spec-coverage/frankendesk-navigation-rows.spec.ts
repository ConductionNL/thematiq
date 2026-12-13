/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * La Frankendesk's app navigation rows as board Sidebar draws them, measured
 * in the browser: on Files (rows only) an entry is 40px high, 12px in, 15px
 * words 12px from a 20px icon; on the personal settings page (two groups,
 * each opened by a caption) a row after a row stands 2px under it and the
 * second caption 22px under the group above, while the caption that opens
 * the list keeps no gap. With Zuiddrecht active the same page keeps the light
 * workplace layout's own rows (34px, 10px, 14px, 1px apart, captions 18px).
 * The active set goes back through withThemeState().
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { thematiqLayers, withThemeState } from './_theme-state'

const FILES = '/index.php/apps/files/'
const SETTINGS = '/index.php/settings/user'

/** Open a page at 1440px and wait for its navigation rows. */
async function open(page: Page, url: string): Promise<void> {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(url, { waitUntil: 'domcontentloaded' })
	await expect(page.locator('#app-navigation-vue .app-navigation-entry-link').first()).toBeVisible({ timeout: 30_000 })
}

/** The first row's geometry and the navigation's rhythm. */
async function rows(page: Page) {
	return page.evaluate(() => {
		const nav = document.querySelector('#app-navigation-vue') as HTMLElement
		const link = nav.querySelector('.app-navigation-entry-link') as HTMLElement
		const icon = nav.querySelector('.app-navigation-entry-icon') as HTMLElement
		const name = nav.querySelector('.app-navigation-entry__name') as HTMLElement
		const ls = getComputedStyle(link)
		const wrappers = [...nav.querySelectorAll('.app-navigation-entry-wrapper')] as HTMLElement[]
		// A wrapper that follows another wrapper in the same list.
		const second = wrappers.find((w) => w.previousElementSibling?.classList.contains('app-navigation-entry-wrapper'))
		const captions = [...nav.querySelectorAll('.app-navigation-caption')] as HTMLElement[]
		const linkBox = link.getBoundingClientRect()
		const nameBox = name.getBoundingClientRect()
		return {
			height: Math.round(linkBox.height),
			padStart: ls.paddingInlineStart,
			fontSize: getComputedStyle(name).fontSize,
			gap: ls.gap,
			icon: Math.round(icon.getBoundingClientRect().width),
			wordsIn: Math.round(nameBox.left - linkBox.left),
			rowGap: second ? getComputedStyle(second).marginTop : null,
			captionGaps: captions.map((c) => getComputedStyle(c).marginTop),
			firstCaptionOpens: captions[0]?.parentElement?.firstElementChild === captions[0],
		}
	})
}

test.describe('La Frankendesk navigation rows', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e frankendesk-token-set::an-entry-follows-the-board
	test('an entry is 40px high, 12px in, 15px words 12px from a 20px icon', async ({ page, browser }) => {
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			for (const url of [FILES, SETTINGS]) {
				await open(page, url)
				const r = await rows(page)
				expect(r.height, url).toBe(40)
				expect(r.padStart, url).toBe('12px')
				expect(r.fontSize, url).toBe('15px')
				expect(r.gap, url).toBe('12px')
				expect(r.icon, url).toBe(20)
				// The words start 12px + 20px + 12px into the row.
				expect(r.wordsIn, url).toBe(44)
			}
		})
	})

	// @e2e frankendesk-token-set::rows-and-captions-are-spaced-as-the-board
	test('rows stand 2px apart and a caption 22px under the group above', async ({ page, browser }) => {
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await open(page, SETTINGS)
			const r = await rows(page)
			expect(r.rowGap).toBe('2px')
			expect(r.captionGaps.length, 'the settings page has a caption per group').toBeGreaterThanOrEqual(2)
			expect(r.firstCaptionOpens).toBe(true)
			expect(r.captionGaps[0]).toBe('0px')
			for (const gap of r.captionGaps.slice(1)) expect(gap).toBe('22px')
		})
	})

	// @e2e frankendesk-token-set::other-sets-keep-their-navigation
	test("Zuiddrecht keeps the workplace layout's own rows", async ({ page, browser }) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await open(page, SETTINGS)
			expect(await thematiqLayers(page)).not.toContain('token-overrides/frankendesk')
			const r = await rows(page)
			expect(r.height).toBe(34)
			expect(r.padStart).toBe('10px')
			expect(r.fontSize).toBe('14px')
			expect(r.gap).toBe('10px')
			expect(r.rowGap).toBe('1px')
			expect(r.captionGaps.slice(1)).toEqual(r.captionGaps.slice(1).map(() => '18px'))
		})
	})
})
