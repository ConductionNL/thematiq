/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The light workplace's shared shell, looked at in the browser under the
 * Zuiddrecht set (light layout, workplace header, 264px navigation):
 *
 *   - a 1200px bar puts the search field after the grid button;
 *   - a sidebar title the app focuses shows the ring from the keyboard only;
 *   - an empty folder's icon sits in a 64px circle over a 20px bold title;
 *   - Files declares no fold, so its navigation keeps its width with the
 *     sidebar open;
 *   - the content panel rule matches Files and not Dashboard or Settings;
 *   - the shared rules as the page is served them: the shared section names
 *     no app, and a Files page's layout CSS stays under Mail's old weight.
 *
 * Every test puts the active set back through withThemeState(); the empty
 * folder is removed in a `finally`.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { gzipSync } from 'node:zlib'

import { test, expect, type Page } from '@playwright/test'

import { api } from './_fixtures'
import {
	servedCss,
	stripComments,
	thematiqLayers,
	withThemeState,
} from './_theme-state'

const FILES = '/index.php/apps/files/'
const DASHBOARD = '/index.php/apps/dashboard/'
const PERSONAL = '/index.php/settings/user'

/** The current user's id. */
async function currentUser(page: Page): Promise<string> {
	await page.waitForFunction(
		() => typeof (window as any).OC?.getCurrentUser === 'function',
	)
	return page.evaluate(() => String((window as any).OC.getCurrentUser().uid))
}

/** Open the Files sidebar of the first file through its context menu. */
async function openFilesSidebar(page: Page): Promise<void> {
	const row = page.locator('tr.files-list__row').first()
	await expect(row).toBeVisible({ timeout: 60_000 })
	await row.locator('.files-list__row-name').first().click({ button: 'right' })
	const details = page
		.getByRole('menuitem', { name: /details|open details|details openen/i })
		.first()
	await details.waitFor({ timeout: 15_000 })
	await details.click()
	await expect(
		page.locator('#app-sidebar-vue .app-sidebar-header__mainname').first(),
	).toBeVisible()
}

/**
 * The selectors at the top level of a stylesheet's text (nested rules are
 * inside their parent's braces and not listed), comments removed.
 */
function topLevelSelectors(css: string): string[] {
	const out: string[] = []
	let depth = 0
	let start = 0
	for (let i = 0; i < css.length; i++) {
		const c = css[i]
		if (c === '{') {
			if (depth === 0)
				out.push(css.slice(start, i).replace(/\s+/g, ' ').trim())
			depth++
		} else if (c === '}') {
			depth--
			if (depth === 0) start = i + 1
		} else if (c === ';' && depth === 0) {
			start = i + 1
		}
	}
	return out
}

/** A selector list split at its top-level commas (a comma inside :is() or :not() stays). */
function splitList(list: string): string[] {
	const parts: string[] = []
	let depth = 0
	let start = 0
	for (let i = 0; i < list.length; i++) {
		const c = list[i]
		if (c === '(' || c === '[') depth++
		else if (c === ')' || c === ']') depth--
		else if (c === ',' && depth === 0) {
			parts.push(list.slice(start, i).trim())
			start = i + 1
		}
	}
	parts.push(list.slice(start).trim())
	return parts.filter((p) => p !== '')
}

test.describe('the light workplace shell', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::a-narrow-window
	test('at 1200px the search field follows the grid button instead of being centred', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const place = async (width: number) => {
				await page.setViewportSize({ width, height: 900 })
				await page.goto(DASHBOARD, { waitUntil: 'domcontentloaded' })
				const field = page.locator('#header .unified-search-menu').first()
				await expect(field).toBeVisible({ timeout: 30_000 })
				return page.evaluate(() => {
					const box = (sel: string) =>
						(
							document.querySelector(sel) as Element
						).getBoundingClientRect()
					const header = box('#header')
					const grid = box('#header .app-menu__waffle')
					const search = box('#header .unified-search-menu')
					return {
						gap: search.left - grid.right,
						centreOffset: Math.abs(
							(search.left + search.right) / 2
								- (header.left + header.right) / 2,
						),
					}
				})
			}
			const narrow = await place(1200)
			expect(narrow.gap).toBeGreaterThanOrEqual(0)
			expect(narrow.gap).toBeLessThanOrEqual(24)
			// Counter-case: at 1440px the field stands in the bar's centre, away from the grid button.
			const wide = await place(1440)
			expect(wide.gap).toBeGreaterThan(100)
			expect(wide.centreOffset).toBeLessThanOrEqual(24)
		})
	})

	// @e2e workplace-layout::the-keyboard-keeps-the-ring
	test('the sidebar title the app focuses shows the ring from the keyboard, not after a click', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.setViewportSize({ width: 1440, height: 900 })
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			await openFilesSidebar(page)
			const title = page
				.locator('#app-sidebar-vue .app-sidebar-header__mainname')
				.first()
			const ring = () =>
				title.evaluate((el) => {
					;(el as HTMLElement).setAttribute(
						'tabindex',
						(el as HTMLElement).getAttribute('tabindex') ?? '-1',
					)
					;(el as HTMLElement).focus()
					const s = getComputedStyle(el)
					return {
						focused: document.activeElement === el,
						pointer: document.documentElement.hasAttribute(
							'data-thematiq-pointer',
						),
						outline: s.outlineStyle === 'none' ? 'none' : s.outlineWidth,
					}
				})

			// After the pointer was used, the focused title draws no ring.
			await page.mouse.click(5, 300)
			const byPointer = await ring()
			expect(byPointer.focused).toBe(true)
			expect(byPointer.pointer).toBe(true)
			expect(byPointer.outline).toBe('none')

			// From the keyboard it does.
			await page.keyboard.press('Shift')
			const byKeyboard = await ring()
			expect(byKeyboard.focused).toBe(true)
			expect(byKeyboard.pointer).toBe(false)
			expect(byKeyboard.outline).toBe('2px')
		})
	})

	// @e2e workplace-layout::an-empty-folder
	test('an empty folder shows its icon in a 64px circle over a 20px bold title', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			const user = await currentUser(page)
			const folder = `e2e-leeg-${Date.now()}`
			const made = await page.evaluate(
				async ({ user, folder }) =>
					(
						await fetch(`/remote.php/dav/files/${user}/${folder}`, {
							method: 'MKCOL',
							headers: {
								requesttoken: (window as any).OC.requestToken,
							},
						})
					).status,
				{ user, folder },
			)
			expect(made).toBe(201)
			try {
				await page.goto(`${FILES}files?dir=/${folder}`, {
					waitUntil: 'domcontentloaded',
				})
				const icon = page
					.locator('#app-content-vue .empty-content .empty-content__icon')
					.first()
				await expect(icon).toBeVisible({ timeout: 30_000 })
				const look = await icon.evaluate((el) => {
					const s = getComputedStyle(el)
					const r = el.getBoundingClientRect()
					const name = el.parentElement?.querySelector(
						'.empty-content__name',
					) as Element
					const n = getComputedStyle(name)
					const main = document.createElement('span')
					main.style.setProperty(
						'color',
						'var(--color-main-background)',
						'important',
					)
					document.body.appendChild(main)
					const ground = getComputedStyle(main).color
					main.remove()
					return {
						width: Math.round(r.width),
						height: Math.round(r.height),
						radius: s.borderTopLeftRadius,
						border: s.borderTopWidth,
						background: s.backgroundColor,
						ground,
						iconAboveTitle:
							r.bottom <= name.getBoundingClientRect().top + 1,
						titleSize: n.fontSize,
						titleWeight: n.fontWeight,
					}
				})
				expect(look.width).toBe(64)
				expect(look.height).toBe(64)
				expect(look.radius).toBe('50%')
				expect(look.border).toBe('1px')
				expect(look.background).toBe(look.ground)
				expect(look.iconAboveTitle).toBe(true)
				expect(look.titleSize).toBe('20px')
				expect(look.titleWeight).toBe('700')
			} finally {
				await page.evaluate(
					async ({ user, folder }) => {
						await fetch(`/remote.php/dav/files/${user}/${folder}`, {
							method: 'DELETE',
							headers: {
								requesttoken: (window as any).OC.requestToken,
							},
						})
					},
					{ user, folder },
				)
			}
		})
	})

	// @e2e workplace-layout::an-app-that-declares-nothing-never-folds
	test('Files declares no fold: its navigation keeps its width with the sidebar open', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.setViewportSize({ width: 1440, height: 900 })
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			const nav = page
				.locator('.app-navigation:has(#app-navigation-vue)')
				.first()
			await expect(nav).toBeVisible({ timeout: 30_000 })
			const before = await nav.evaluate((el) => getComputedStyle(el).width)
			expect(before).toBe('264px')
			await openFilesSidebar(page)
			await page.waitForTimeout(400)
			const after = await nav.evaluate((el) => ({
				width: getComputedStyle(el).width,
				fold: getComputedStyle(document.body)
					.getPropertyValue('--thematiq-nav-fold')
					.trim(),
				label: getComputedStyle(
					el.querySelector('.app-navigation-entry__name') as Element,
				).display,
			}))
			expect(after.fold).toBe('')
			expect(after.width).toBe('264px')
			expect(after.label).not.toBe('none')
		})
	})

	// @e2e workplace-layout::dashboard-canvases-and-settings-pages-keep-the-page-ground
	test('the content panel rule matches Files but not Dashboard or the settings pages', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const matches = async (path: string) => {
				await page.goto(path, { waitUntil: 'domcontentloaded' })
				await page
					.locator('#content, #content-vue')
					.first()
					.waitFor({ state: 'attached', timeout: 30_000 })
				await page.waitForLoadState('load')
				return page.evaluate(() => {
					let selector: string | null = null
					for (const sheet of Array.from(document.styleSheets)) {
						if (
							!(sheet.href ?? '').includes('/css/workplace-layout.css')
						)
							continue
						for (const rule of Array.from(sheet.cssRules)) {
							const r = rule as CSSStyleRule
							if (
								r.selectorText?.includes(
									'#app-content-vue:not(.cn-app-root--page-ground *)',
								)
							) {
								selector = r.selectorText
							}
						}
					}
					// Nothing on the page may match it: not the content panel, not anything else.
					const matched =
						selector === null
							? 0
							: document.querySelectorAll(selector).length
					return { selector, matched: matched > 0 }
				})
			}
			const files = await matches(FILES)
			expect(
				files.selector,
				'the shared content panel rule is loaded',
			).not.toBeNull()
			expect(files.matched).toBe(true)
			for (const path of [
				DASHBOARD,
				PERSONAL,
				'/index.php/settings/admin/theming',
			]) {
				const page_ = await matches(path)
				expect(page_.selector, path).not.toBeNull()
				expect(page_.matched, path).toBe(false)
			}
		})
	})
})

test.describe('the shared rules as served', () => {
	// @e2e workplace-layout::the-shared-rules-name-no-app
	test('the standard structures section starts at the content element and names no app', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			expect(await thematiqLayers(page)).toContain('workplace-layout')
			const raw = await servedCss(page, 'workplace-layout')
			const from = raw.indexOf("EVERY APP'S STANDARD STRUCTURES")
			const to = raw.indexOf('The navigation rail, one mechanism')
			expect(from).toBeGreaterThan(-1)
			expect(to).toBeGreaterThan(from)
			const section = stripComments(
				raw.slice(raw.lastIndexOf('/*', from), raw.lastIndexOf('/*', to)),
			)
			const selectors = topLevelSelectors(section).filter((s) => s !== ':root')
			expect(selectors.length).toBeGreaterThan(0)
			for (const group of selectors) {
				for (const sel of splitList(group)) {
					expect(
						sel.startsWith(
							':where(body:not(#body-login)) :is(#content, #content-vue)',
						),
						sel,
					).toBe(true)
				}
			}
			// No app class: every installed app's id, and the boards' own three.
			const apps: string[] =
				(
					await api(
						page,
						'GET',
						'/ocs/v2.php/core/navigation/apps?format=json',
					)
				).json?.ocs?.data?.map((entry: { id: string }) => entry.id) ?? []
			const ids = [
				...new Set([
					...apps,
					'mail',
					'calendar',
					'deck',
					'contacts',
					'spreed',
					'files',
					'dashboard',
					'dossiq',
				]),
			]
			expect(ids.length).toBeGreaterThan(3)
			for (const id of ids) {
				expect(section, `.app-${id}`).not.toMatch(
					new RegExp(`\\.app-${id}(?![\\w-])`),
				)
			}
		})
	})

	// @e2e workplace-layout::files-under-the-cap
	test("a Files page's layout stylesheets weigh at most 94,592 bytes, 24,669 gzipped", async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			const layers = await thematiqLayers(page)
			const layout = layers.filter((name) =>
				/^(workplace-layout|workplace-apps\/|header-(workplace|hairline|bar-logo-)|login-watermark-off|brand-stripe|page-watermark|navigation-(width|active-))/.test(
					name,
				),
			)
			expect(layout).toContain('workplace-layout')
			expect(layout).toContain('header-workplace')
			let raw = ''
			for (const name of layout) raw += await servedCss(page, name)
			const bytes = Buffer.byteLength(raw)
			const gzipped = gzipSync(Buffer.from(raw), { level: 9 }).length
			expect(bytes, layout.join(', ')).toBeLessThanOrEqual(94_592)
			expect(gzipped, layout.join(', ')).toBeLessThanOrEqual(24_669)
		})
	})
})
