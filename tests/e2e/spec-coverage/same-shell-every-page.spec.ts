/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/workplace-layout/spec.md
 * @e2e openspec/specs/workplace-header-brand/spec.md
 *
 * No thematiq page differs from another (change same-shell-every-page): on a
 * real Nextcloud with the Zuiddrecht set, which carries the light layout and
 * the workplace bar, every app gets the boards' navigation rows, list rows and
 * sidebar, and the bar starts with the organisation and the page's name, Files
 * and Settings as much as Mail. The token set is put back through
 * withThemeState(). An app the instance does not have is reported as skipped
 * with its name, not passed.
 */
import { test, expect, type Page } from '@playwright/test'

import { api } from './_fixtures'
import { withThemeState } from './_theme-state'

const FILES = '/index.php/apps/files/'
const PERSONAL = '/index.php/settings/user'
const ADMIN = '/index.php/settings/admin'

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

/** The organisation over the page's name at the start of the bar, once the brand block is drawn. */
async function brandStart(
	page: Page,
): Promise<{ caption: string; name: string | null }> {
	const bar = page.locator('#header[data-thematiq-brand] .thematiq-brand').first()
	await expect(bar).toBeVisible()
	return bar.evaluate((link) => ({
		caption: (
			link.querySelector('.thematiq-brand__caption')?.textContent ?? ''
		).trim(),
		name:
			link.querySelector('.thematiq-brand__name')?.textContent?.trim() ?? null,
	}))
}

/** Every navigation entry's text sits inside its entry, and the page does not scroll sideways. */
async function layoutHolds(page: Page): Promise<void> {
	const overflow = await page.evaluate(
		() =>
			document.documentElement.scrollWidth
			- document.documentElement.clientWidth,
	)
	expect(overflow, 'the page scrolls sideways').toBeLessThanOrEqual(1)
	const clipped = await page.evaluate(() =>
		Array.from(
			document.querySelectorAll('#app-navigation-vue .app-navigation-entry'),
		)
			.filter((entry) => (entry as HTMLElement).offsetParent !== null)
			.filter((entry) => {
				const name = entry.querySelector('.app-navigation-entry__name')
				if (name === null) {
					return false
				}
				const outer = entry.getBoundingClientRect()
				const inner = name.getBoundingClientRect()
				return inner.top < outer.top - 1 || inner.bottom > outer.bottom + 1
			})
			.map((entry) => (entry.textContent ?? '').trim()),
	)
	expect(clipped, 'navigation entries whose text falls outside them').toEqual([])
}

test.describe('the same shell on every page', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::files-has-the-boards-navigation
	// @e2e zuiddrecht-token-set::the-case-apps-navigation-in-zuiddrecht
	test("@e2e Files has the boards' navigation", async ({ page, browser }) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.setViewportSize({ width: 1440, height: 900 })
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			const entry = page
				.locator('#app-navigation-vue .app-navigation-entry')
				.first()
			await expect(entry).toBeVisible()
			const row = await entry.evaluate((el) => {
				const link = el.querySelector(
					'.app-navigation-entry-link',
				) as HTMLElement
				const name = el.querySelector(
					'.app-navigation-entry__name',
				) as HTMLElement
				return {
					height: el.getBoundingClientRect().height,
					fontSize: getComputedStyle(name ?? link).fontSize,
				}
			})
			expect(row.height).toBe(34)
			expect(row.fontSize).toBe('14px')
			// Every entry, not only the first: 34 px high, a 14 px label, and
			// no label cut below its baseline (its text box fits inside the entry).
			const rows = await page
				.locator('#app-navigation-vue .app-navigation-entry')
				.evaluateAll((els) =>
					els
						.filter((el) => (el as HTMLElement).offsetParent !== null)
						.map((el) => {
							const name = el.querySelector(
								'.app-navigation-entry__name',
							) as HTMLElement | null
							const box = el.getBoundingClientRect()
							const text = name?.getBoundingClientRect()
							return {
								label: (name?.textContent ?? '').trim(),
								height: Math.round(box.height),
								fontSize:
									name === null
										? ''
										: getComputedStyle(name).fontSize,
								inside:
									text === undefined
									|| (text.bottom <= box.bottom + 0.5
										&& text.top >= box.top - 0.5),
								cut:
									name === null
										? false
										: name.scrollHeight > name.clientHeight + 1,
							}
						}),
				)
			expect(rows.length).toBeGreaterThan(1)
			for (const r of rows) {
				expect(r, r.label).toEqual({
					...r,
					height: 34,
					fontSize: '14px',
					inside: true,
					cut: false,
				})
			}
			const active = page
				.locator(
					'#app-navigation-vue .app-navigation-entry.active .app-navigation-entry__name',
				)
				.first()
			if ((await active.count()) > 0) {
				expect(
					await active.evaluate((el) => getComputedStyle(el).fontWeight),
				).toBe('600')
			}
			const brand = await brandStart(page)
			expect(brand.caption).not.toBe('')
			expect(brand.name).not.toBeNull()
		})
	})

	test("@e2e Contacts' list rows", async ({ page, browser }) => {
		await page.goto(PERSONAL, { waitUntil: 'domcontentloaded' })
		test.skip(
			!(await appEnabled(page, 'contacts')),
			'Contacts is not installed on this instance',
		)
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.goto('/index.php/apps/contacts/', {
				waitUntil: 'domcontentloaded',
			})
			const row = page.locator('#app-content-vue .list-item').first()
			// The list fills after the address books load: wait for it before
			// deciding the instance has no contact.
			await row.waitFor({ timeout: 20000 }).catch(() => {})
			test.skip(
				(await row.count()) === 0,
				'Contacts has no contact to list on this instance',
			)
			await expect(row).toBeVisible()
			const look = await row.evaluate((el) => {
				const style = getComputedStyle(el)
				return {
					radius: style.borderTopLeftRadius,
					edge: style.borderBottomWidth,
				}
			})
			expect(look.radius).toBe('0px')
			expect(look.edge).toBe('1px')
		})
	})

	test('@e2e A help link in Settings keeps its underline', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.goto(ADMIN, { waitUntil: 'domcontentloaded' })
			const help = page
				.locator('#app-content .section a[href^="http"]')
				.first()
			await help.waitFor({ timeout: 15000 }).catch(() => {})
			test.skip(
				(await help.count()) === 0,
				'no help link in the administration settings of this instance',
			)
			const line = await help.evaluate(
				(el) => getComputedStyle(el).textDecorationLine,
			)
			expect(line).toContain('underline')
		})
	})

	// @e2e workplace-layout::the-files-sidebar
	test('@e2e The Files sidebar', async ({ page, browser }) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.setViewportSize({ width: 1440, height: 900 })
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			const row = page.locator('tr.files-list__row').first()
			await expect(row).toBeVisible({ timeout: 60000 })
			await row
				.locator('.files-list__row-name')
				.first()
				.click({ button: 'right' })
			const details = page
				.getByRole('menuitem', {
					name: /details|open details|details openen/i,
				})
				.first()
			// The context menu renders after the click: wait for it before
			// deciding it has no details entry.
			await details.waitFor({ timeout: 15000 }).catch(() => {})
			test.skip(
				(await details.count()) === 0,
				'the file menu offers no details entry on this instance',
			)
			await details.click()
			const title = page
				.locator('#app-sidebar-vue .app-sidebar-header__mainname')
				.first()
			await expect(title).toBeVisible()
			const look = await title.evaluate((el) => {
				const style = getComputedStyle(el)
				return { size: style.fontSize, weight: style.fontWeight }
			})
			expect(look.size).toBe('20px')
			expect(look.weight).toBe('700')
			const tab = page
				.locator('#app-sidebar-vue .app-sidebar-tabs__tab')
				.first()
			if ((await tab.count()) > 0) {
				expect(
					await tab.evaluate((el) => getComputedStyle(el).height),
				).toMatch(/^3[67]px$/)
			}
		})
	})

	test('@e2e Settings names its section', async ({ page, browser }) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.goto(PERSONAL, { waitUntil: 'domcontentloaded' })
			const brand = await brandStart(page)
			expect(brand.caption).not.toBe('')
			const expected = await page.evaluate(() => {
				try {
					const entries = (window as any).OCP.InitialState.loadState(
						'core',
						'settingsNavEntries',
						{},
					)
					const all = Object.values(entries ?? {}) as any[]
					// Nextcloud 34 marks no entry active on the personal settings page; the
					// scenario names the personal settings, which is the `settings` entry.
					const active =
						all.find((entry: any) => entry && entry.active === true)
						?? all.find((entry: any) => entry && entry.id === 'settings')
					return active ? String(active.name).trim() : null
				} catch (e) {
					return null
				}
			})
			expect(
				expected,
				'Nextcloud names the active settings section',
			).not.toBeNull()
			expect(brand.name).toBe(expected)
		})
	})

	// @e2e workplace-layout::the-four-apps-in-the-light-layout
	test('@e2e The four apps in the light layout', async ({ page, browser }) => {
		await page.goto(PERSONAL, { waitUntil: 'domcontentloaded' })
		const pages: Array<[string, string, string | null]> = [
			['Files', FILES, 'files'],
			['Personal settings', PERSONAL, null],
			['Administration settings', ADMIN, null],
			['Talk', '/index.php/apps/spreed/', 'spreed'],
			['Contacts', '/index.php/apps/contacts/', 'contacts'],
		]
		const missing: string[] = []
		for (const [label, , app] of pages) {
			if (app !== null && !(await appEnabled(page, app))) {
				missing.push(label)
			}
		}
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			for (const width of [1440, 390]) {
				await page.setViewportSize({ width, height: 900 })
				for (const [label, url, app] of pages) {
					if (app !== null && missing.includes(label)) {
						continue
					}
					await test.step(`${label} at ${width}px`, async () => {
						await page.goto(url, { waitUntil: 'domcontentloaded' })
						await page.waitForLoadState('load')
						await layoutHolds(page)
						const brand = await brandStart(page)
						expect(brand.caption, label).not.toBe('')
						if (width === 1440) {
							const side = await page.evaluate(() => {
								const nav =
									document.querySelector('#app-navigation-vue')
								const content = document.querySelector(
									'#app-content-vue, #app-content',
								)
								if (nav === null || content === null) {
									return null
								}
								return (
									content.getBoundingClientRect().left
									>= nav.getBoundingClientRect().right - 1
								)
							})
							if (side !== null) {
								expect(
									side,
									`${label}: the content sits beside the navigation`,
								).toBe(true)
							}
						}
					})
				}
			}
		})
		test.info().annotations.push(
			...missing.map((label) => ({
				type: 'skipped',
				description: `${label} is not installed on this instance`,
			})),
		)
	})

	/*
	 * LaunchPad's Marketplace renders the standard app navigation since
	 * launchpad standard-navigation-on-app-pages (REQ-SHELL-020, its task
	 * 4.3): it is measured against Deck's, which no app of ours draws.
	 */
	test("@e2e LaunchPad's Marketplace has Deck's navigation", async ({
		page,
		browser,
	}) => {
		await page.goto(PERSONAL, { waitUntil: 'domcontentloaded' })
		const absent: string[] = []
		for (const app of ['launchpad', 'deck']) {
			if (!(await appEnabled(page, app))) {
				absent.push(app)
			}
		}
		test.skip(
			absent.length > 0,
			`not installed on this instance: ${absent.join(', ')}`,
		)

		/** The navigation's width, an entry's height and the active entry's look. */
		const measure = async (url: string) => {
			await page.goto(url, { waitUntil: 'domcontentloaded' })
			await page.waitForLoadState('load')
			const nav = page.locator('#app-navigation-vue')
			await expect(nav).toBeVisible({ timeout: 30_000 })
			await expect(
				nav.locator('.app-navigation-entry.active').first(),
			).toBeVisible({ timeout: 30_000 })
			await layoutHolds(page)
			return nav.evaluate((el) => {
				const entry = el.querySelector(
					'.app-navigation-entry',
				) as HTMLElement | null
				const active = el.querySelector(
					'.app-navigation-entry.active',
				) as HTMLElement | null
				const style = active ? getComputedStyle(active) : null
				return {
					width: Math.round(el.getBoundingClientRect().width),
					rowHeight: entry
						? Math.round(entry.getBoundingClientRect().height)
						: null,
					activeBackground: style ? style.backgroundColor : null,
					activeRadius: style ? style.borderRadius : null,
				}
			})
		}

		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.setViewportSize({ width: 1440, height: 900 })
			const store = await measure('/index.php/apps/launchpad/store')
			const deck = await measure('/index.php/apps/deck/')
			expect(store.width, 'navigation width').toBe(deck.width)
			expect(store.rowHeight, 'entry height').toBe(deck.rowHeight)
			expect(store.activeBackground, 'selected entry background').toBe(
				deck.activeBackground,
			)
			expect(store.activeRadius, 'selected entry radius').toBe(
				deck.activeRadius,
			)
		})
	})
})
