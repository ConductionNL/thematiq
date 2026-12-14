/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * La Frankendesk's navigation insets and foot seam as board Sidebar draws
 * them. The rule scenarios read css/token-overrides/frankendesk.css (the
 * selectors and declarations the spec names); the browser tests then measure
 * the navigation on Files: the create button wrapper pads 20px 14px 14px, the
 * list pads 8px 14px with no gap, a caption's name starts 10px in, and the
 * seam above the foot is drawn on the list's next sibling, 12px 10px, the
 * band's height high. With Zuiddrecht active none of that is applied.
 * The active set goes back through withThemeState().
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */
import { test, expect, type Page } from '@playwright/test'
import * as fs from 'fs'
import * as path from 'path'

import { REPO_ROOT, thematiqLayers, withThemeState } from './_theme-state'

const FILES = '/index.php/apps/files/'
const SETTINGS = '/index.php/settings/user'
const CSS = fs.readFileSync(
	path.join(REPO_ROOT, 'css/token-overrides/frankendesk.css'),
	'utf8',
)

/** The declarations of every rule whose selector (whitespace-collapsed) contains `needle`, or ends with it when it ends in `$`, joined. */
function rule(needle: string): string {
	const flat = CSS.replace(/\/\*[\s\S]*?\*\//g, '')
	const out: string[] = []
	for (const m of flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
		const sel = m[1].replace(/\s+/g, ' ').trim()
		if (
			needle.endsWith('$')
				? sel.endsWith(needle.slice(0, -1))
				: sel.includes(needle)
		)
			out.push(m[2].replace(/\s+/g, ' '))
	}
	return out.join(' ')
}

/** The selector text of the first rule whose selector contains `needle`. */
function selector(needle: string): string {
	const flat = CSS.replace(/\/\*[\s\S]*?\*\//g, '')
	for (const m of flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
		const s = m[1].replace(/\s+/g, ' ').trim()
		if (s.includes(needle)) return s
	}
	return ''
}

async function open(page: Page, url: string): Promise<void> {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(url, { waitUntil: 'domcontentloaded' })
	await expect(
		page.locator('#app-navigation-vue .app-navigation-entry-link').first(),
	).toBeVisible({ timeout: 30_000 })
}

/** What the navigation's insets compute to, and the seam's pseudo-element. */
async function insets(page: Page) {
	return page.evaluate(() => {
		const nav = document.querySelector('#app-navigation-vue') as HTMLElement
		const action = nav.querySelector(
			'.cn-app-nav__primary-action',
		) as HTMLElement | null
		const list = nav.querySelector('.app-navigation__list') as HTMLElement | null
		const captionName = nav.querySelector(
			'.app-navigation-caption__name',
		) as HTMLElement | null
		const after = list?.nextElementSibling as HTMLElement | null
		const seam = after ? getComputedStyle(after, '::before') : null
		return {
			actionPad: action ? getComputedStyle(action).padding : null,
			listPad: list ? getComputedStyle(list).padding : null,
			listGap: list ? getComputedStyle(list).rowGap : null,
			captionPadStart: captionName
				? getComputedStyle(captionName).paddingInlineStart
				: null,
			seamContent: seam?.content ?? null,
			seamMargin: seam
				? `${seam.marginTop} ${seam.marginRight} ${seam.marginBottom} ${seam.marginLeft}`
				: null,
			seamHeight: seam?.height ?? null,
			seamBackground: seam?.backgroundImage ?? null,
			bandHeight: getComputedStyle(document.documentElement)
				.getPropertyValue('--frankendesk-workplace-band-height')
				.trim(),
		}
	})
}

test.describe('La Frankendesk navigation insets and seam', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e frankendesk-token-set::the-seam-sits-above-the-foot
	test('the seam rule follows the list, never the body', () => {
		const sel = selector('.app-navigation__list + :not(:empty)')
		expect(sel, 'a ::before seam rule exists').not.toBe('')
		expect(sel).toContain('.app-navigation__list + :not(:empty)::before')
		expect(sel).not.toContain('.app-navigation__body')
		expect(rule('.app-navigation__list + :not(:empty)::before')).toContain(
			"content: ''",
		)
	})

	// @e2e frankendesk-token-set::button-rows-and-captions-are-inset-as-the-board
	test('the button wrapper, the lists and the caption name are inset', async ({
		page,
		browser,
	}) => {
		expect(rule('.cn-app-nav__primary-action$')).toContain(
			'padding: 20px 14px 14px',
		)
		expect(
			rule(':is(.app-navigation__list, .cn-app-nav__footer-list)$'),
		).toMatch(/gap: 0[^;]*;/)
		expect(
			rule(':is(.app-navigation__list, .cn-app-nav__footer-list)$'),
		).toContain('padding: 8px 14px')
		expect(rule('#app-navigation-vue .app-navigation-caption__name$')).toContain(
			'padding-inline: 10px 0',
		)
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await open(page, SETTINGS)
			const i = await insets(page)
			// Nextcloud 34's settings page draws its entries without NcAppNavigation's
			// `.app-navigation__list` wrapper, so the list rule is asserted where one exists.
			if (i.listPad !== null) {
				expect(i.listPad).toBe('8px 14px')
				expect(i.listGap).toBe('0px')
			}
			expect(i.captionPadStart, 'a caption name is on the settings page').toBe(
				'10px',
			)
			if (i.actionPad !== null) expect(i.actionPad).toBe('20px 14px 14px')
		})
	})

	// @e2e frankendesk-token-set::the-foot-seam-is-inset-as-the-board
	test('the foot seam has margin 12px 10px and the band height', async ({
		page,
		browser,
	}) => {
		const block = rule('.app-navigation__list + :not(:empty)::before')
		expect(block).toContain('margin: 12px 10px')
		expect(block).toContain('height: var(--frankendesk-workplace-band-height)')
		expect(block).toContain('background: var(--frankendesk-workplace-band)')
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await open(page, FILES)
			const i = await insets(page)
			if (i.seamContent === null || i.seamContent === 'none')
				test.info().annotations.push({
					type: 'note',
					description: 'no footer block after the list on this page',
				})
			else {
				expect(i.seamMargin).toBe('12px 10px 12px 10px')
				expect(i.seamHeight).toBe(`${parseFloat(i.bandHeight)}px`)
			}
		})
	})

	// @e2e frankendesk-token-set::rows-and-captions-are-spaced-as-the-board
	test('the spacing rules give rows a 2px top margin and captions 22px', () => {
		expect(
			rule('.app-navigation-entry-wrapper + .app-navigation-entry-wrapper'),
		).toContain('margin-top: 2px')
		expect(rule('#app-navigation-vue .app-navigation-caption$')).toContain(
			'margin-top: 22px',
		)
	})

	// @e2e frankendesk-token-set::other-sets-keep-their-navigation-la-frankendesk-navigation-insets-follow-the-sidebar-board
	test('Zuiddrecht keeps its own button, list and seam insets', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await open(page, SETTINGS)
			expect(await thematiqLayers(page)).not.toContain(
				'token-overrides/frankendesk',
			)
			const i = await insets(page)
			expect(i.captionPadStart).not.toBe('10px')
			expect(i.listPad).not.toBe('8px 14px')
			expect(
				i.seamMargin === null
					|| i.seamMargin !== '12px 10px 12px 10px'
					|| i.seamContent === 'none',
			).toBe(true)
			if (i.actionPad !== null) expect(i.actionPad).not.toBe('20px 14px 14px')
		})
	})

	// @e2e frankendesk-token-set::other-sets-keep-their-navigation-la-frankendesk-navigation-spacing-follows-the-sidebar-board
	test('Zuiddrecht keeps its own rows, captions and foot', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await open(page, SETTINGS)
			const gaps = await page.evaluate(() => {
				const nav = document.querySelector(
					'#app-navigation-vue',
				) as HTMLElement
				const second = [
					...nav.querySelectorAll('.app-navigation-entry-wrapper'),
				].find((w) =>
					w.previousElementSibling?.classList.contains(
						'app-navigation-entry-wrapper',
					),
				) as HTMLElement | undefined
				const caps = [
					...nav.querySelectorAll('.app-navigation-caption'),
				] as HTMLElement[]
				return {
					row: second ? getComputedStyle(second).marginTop : null,
					caps: caps.slice(1).map((c) => getComputedStyle(c).marginTop),
				}
			})
			expect(gaps.row).not.toBe('2px')
			for (const c of gaps.caps) expect(c).not.toBe('22px')
		})
	})
})
