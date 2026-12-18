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
 * The caption is 12px/700 uppercase in the subtle colour, and on a Cn app
 * navigation (OpenRegister) the tricolore seam opens the foot list, not the
 * main list. The active set goes back through withThemeState().
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { thematiqLayers, withThemeState } from './_theme-state'

const FILES = '/index.php/apps/files/'
const SETTINGS = '/index.php/settings/user'
/** A Cn app navigation: a create-button top, the main list, then a foot list. */
const OPENREGISTER = '/index.php/apps/openregister/'

/** Open a page at 1440px and wait for its navigation rows. */
async function open(page: Page, url: string): Promise<void> {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(url, { waitUntil: 'domcontentloaded' })
	await expect(
		page.locator('#app-navigation-vue .app-navigation-entry-link').first(),
	).toBeVisible({ timeout: 30_000 })
}

/** The first row's geometry and the navigation's rhythm. */
async function rows(page: Page) {
	return page.evaluate(() => {
		const nav = document.querySelector('#app-navigation-vue') as HTMLElement
		const link = nav.querySelector('.app-navigation-entry-link') as HTMLElement
		const icon = nav.querySelector('.app-navigation-entry-icon') as HTMLElement
		const name = nav.querySelector('.app-navigation-entry__name') as HTMLElement
		const ls = getComputedStyle(link)
		const wrappers = [
			...nav.querySelectorAll('.app-navigation-entry-wrapper'),
		] as HTMLElement[]
		// A wrapper that follows another wrapper in the same list.
		const second = wrappers.find((w) =>
			w.previousElementSibling?.classList.contains(
				'app-navigation-entry-wrapper',
			),
		)
		const captions = [
			...nav.querySelectorAll('.app-navigation-caption'),
		] as HTMLElement[]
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
			firstCaptionOpens:
				captions[0]?.parentElement?.firstElementChild === captions[0],
		}
	})
}

test.describe('La Frankendesk navigation rows', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e frankendesk-token-set::an-entry-follows-the-board
	test('an entry is 40px high, 12px in, 15px words 12px from a 20px icon', async ({
		page,
		browser,
	}) => {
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
	test('rows stand 2px apart and a caption 22px under the group above', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await open(page, SETTINGS)
			const r = await rows(page)
			expect(r.rowGap).toBe('2px')
			expect(
				r.captionGaps.length,
				'the settings page has a caption per group',
			).toBeGreaterThanOrEqual(2)
			expect(r.firstCaptionOpens).toBe(true)
			expect(r.captionGaps[0]).toBe('0px')
			for (const gap of r.captionGaps.slice(1)) expect(gap).toBe('22px')
		})
	})

	// @e2e frankendesk-token-set::a-caption-follows-the-board
	test('a caption is 12px, 700, uppercase, 0.04em apart, in the subtle colour', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await open(page, SETTINGS)
			const c = await page.evaluate(() => {
				const name = document.querySelector(
					'#app-navigation-vue .app-navigation-caption__name',
				) as HTMLElement
				const s = getComputedStyle(name)
				const probe = document.createElement('span')
				probe.style.color = 'var(--frankendesk-workplace-subtle)'
				document.body.appendChild(probe)
				const subtle = getComputedStyle(probe).color
				probe.remove()
				return {
					fontSize: s.fontSize,
					weight: s.fontWeight,
					transform: s.textTransform,
					spacing: s.letterSpacing,
					color: s.color,
					subtle,
				}
			})
			expect(c.fontSize).toBe('12px')
			expect(c.weight).toBe('700')
			expect(c.transform).toBe('uppercase')
			// 0.04em of 12px.
			expect(parseFloat(c.spacing)).toBeCloseTo(0.48, 2)
			expect(
				c.subtle,
				'precondition: the set declares a subtle colour',
			).toMatch(/^rgb/)
			expect(c.color).toBe(c.subtle)
		})
	})

	// @e2e frankendesk-token-set::the-seam-sits-above-the-foot
	// @e2e frankendesk-token-set::the-foot-seam-is-inset-as-the-board
	test('the tricolore seam sits between the list and the foot, 12px 10px in', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await open(page, OPENREGISTER)
			const seam = await page.evaluate(() => {
				const nav = document.querySelector(
					'#app-navigation-vue',
				) as HTMLElement
				const list = nav.querySelector(
					'.app-navigation__list',
				) as HTMLElement
				const foot = list?.nextElementSibling as HTMLElement | null
				const body = nav.querySelector(
					'.app-navigation__body',
				) as HTMLElement | null
				const before = (el: Element | null) =>
					el ? getComputedStyle(el, '::before') : null
				const f = before(foot)
				const probe = document.createElement('div')
				probe.style.height = 'var(--frankendesk-workplace-band-height)'
				document.body.appendChild(probe)
				const bandHeight = getComputedStyle(probe).height
				probe.remove()
				return {
					hasFoot: !!foot && foot.textContent!.trim() !== '',
					content: f?.content,
					height: f?.height,
					margin: f
						? `${f.marginTop} ${f.marginRight} ${f.marginBottom} ${f.marginLeft}`
						: null,
					image: f?.backgroundImage,
					bandHeight,
					// The block after the create button is the list itself: no seam there.
					afterBody: body
						? (before(body.nextElementSibling)?.content ?? null)
						: null,
					listSeam: before(list)?.content,
				}
			})
			expect(seam.hasFoot, 'OpenRegister has a navigation foot').toBe(true)
			expect(seam.content).toBe('""')
			expect(seam.bandHeight).toBe('4px')
			expect(seam.height).toBe(seam.bandHeight)
			expect(seam.margin).toBe('12px 10px 12px 10px')
			expect(seam.image).toContain('linear-gradient')
			expect(seam.listSeam).toBe('none')
			if (seam.afterBody !== null) expect(seam.afterBody).toBe('none')
		})
	})

	// @e2e frankendesk-token-set::other-sets-keep-their-navigation
	test("Zuiddrecht keeps the workplace layout's own rows", async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await open(page, SETTINGS)
			expect(await thematiqLayers(page)).not.toContain(
				'token-overrides/frankendesk',
			)
			const r = await rows(page)
			expect(r.height).toBe(34)
			expect(r.padStart).toBe('10px')
			expect(r.fontSize).toBe('14px')
			expect(r.gap).toBe('10px')
			expect(r.rowGap).toBe('1px')
			expect(r.captionGaps.slice(1)).toEqual(
				r.captionGaps.slice(1).map(() => '18px'),
			)
		})
	})
})
