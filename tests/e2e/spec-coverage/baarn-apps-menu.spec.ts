/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Gemeente Baarn's apps menu and its entry in token-sets.json, on a real
 * instance: the layout the entry resolves to, the texts of its app_menu block,
 * the square panel, tiles, icons and chips, the light blue "Apps" title with
 * the panel 34px to the left of Nextcloud's place, and the first group's apps
 * in the AppMenu board's order with their descriptions. The menu is opened
 * from the waffle on Files. The active set goes back through withThemeState().
 *
 * @spec openspec/specs/baarn-token-set/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import {
	resolveColor,
	repoFile,
	tokenSetManifest,
	withThemeState,
} from './_theme-state'

const SET_ID = 'baarn'
const FILES = '/index.php/apps/files/'
const GRID = '.app-menu__grid[data-thematiq-app-menu]'

type Text = { nl?: string; en?: string }
type MenuApp = { id: string; description?: Text }
type MenuGroup = {
	title?: Text
	link?: { label?: Text; url?: string }
	apps: MenuApp[]
}
type Baarn = {
	layout?: Record<string, unknown>
	app_menu: {
		groups: MenuGroup[]
		others_title?: Text
		hint?: Text
		manage_label?: Text
	}
}

/** The baarn entry of token-sets.json, as the page's server reads it. */
function entry(): Baarn {
	const sets = JSON.parse(repoFile('token-sets.json')) as
		{ sets?: unknown[] } | unknown[]
	const list = (Array.isArray(sets) ? sets : (sets.sets ?? [])) as Array<{
		id: string
	}>
	const found = list.find((s) => s.id === SET_ID)
	expect(found, 'token-sets.json has a baarn entry').toBeDefined()
	return found as unknown as Baarn
}

/** Every string leaf of a value, with its path. */
function leaves(value: unknown, path = ''): Array<[string, string]> {
	if (typeof value === 'string') return [[path, value]]
	if (Array.isArray(value))
		return value.flatMap((v, i) => leaves(v, `${path}[${i}]`))
	if (value !== null && typeof value === 'object') {
		return Object.entries(value).flatMap(([k, v]) =>
			leaves(v, path === '' ? k : `${path}.${k}`),
		)
	}
	return []
}

/** Open the apps menu on Files at 1440px. */
async function openMenu(page: Page): Promise<void> {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(FILES, { waitUntil: 'domcontentloaded' })
	await page.locator('.app-menu__waffle').click()
	await expect(page.locator(`${GRID} > a.app-item`).first()).toBeVisible({
		timeout: 30_000,
	})
}

test.describe('the baarn apps menu', () => {
	test.describe.configure({ mode: 'serial', timeout: 120_000 })

	// @e2e baarn-token-set::baarn-resolves-its-layout
	test('the baarn entry resolves to the light workplace with the stripe, soft entry, 264px navigation and wordmark logo', async () => {
		const manifest = tokenSetManifest().find((s) => s.id === SET_ID)
		expect(manifest, 'the manifest lists baarn').toBeDefined()
		expect(entry().layout).toEqual({
			workplace_layout: 'light',
			brand_stripe: true,
			navigation_width: 264,
			navigation_active_style: 'soft',
			header_style: 'workplace',
			workplace_bar_logo: 'wordmark',
		})
	})

	// @e2e baarn-token-set::the-texts-name-baarn
	test('no text of the apps menu block names Zuiddrecht and each has a Dutch and an English form', async () => {
		const block = entry().app_menu
		const strings = leaves(block)
		expect(strings.length).toBeGreaterThan(20)
		for (const [path, text] of strings) {
			expect(text, path).not.toMatch(/zuiddrecht/i)
		}
		// Every description, group title and link label is a pair.
		const pairs: Array<[string, Text | undefined]> = [
			['others_title', block.others_title],
			['hint', block.hint],
			['manage_label', block.manage_label],
		]
		for (const group of block.groups) {
			pairs.push([`group ${group.title?.en}`, group.title])
			if (group.link) pairs.push([`link ${group.link.url}`, group.link.label])
			for (const app of group.apps)
				pairs.push([`app ${app.id}`, app.description])
		}
		for (const [name, text] of pairs) {
			if (text === undefined) continue
			expect(text.nl?.trim(), `${name} has a Dutch form`).toBeTruthy()
			expect(text.en?.trim(), `${name} has an English form`).toBeTruthy()
		}
		// The page serves the same block: the apps menu is drawn from it.
	})

	// @e2e baarn-token-set::the-square-menu
	test('the panel, the tiles, the app icons and the Create chips have a 0 radius', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: SET_ID }, async () => {
			await openMenu(page)
			const radii = await page.evaluate((GRID) => {
				const grid = document.querySelector(GRID) as HTMLElement
				const radius = (el: Element) =>
					getComputedStyle(el).borderTopLeftRadius
				const panel = grid.closest('.app-menu__popover') as HTMLElement
				return {
					panel: radius(panel),
					inner: radius(grid.closest('.v-popper__inner') as HTMLElement),
					tiles: [...grid.querySelectorAll(':scope > a.app-item')].map(
						radius,
					),
					icons: [...grid.querySelectorAll('.app-item__circle')].map(
						radius,
					),
					chips: [
						...document.querySelectorAll(
							'.app-menu__popover-base .thematiq-app-menu__create-icon',
						),
					].map(radius),
				}
			}, GRID)
			expect(radii.panel).toBe('0px')
			expect(radii.inner).toBe('0px')
			expect(radii.tiles.length).toBeGreaterThan(1)
			expect(radii.icons.length).toBeGreaterThan(1)
			for (const r of [...radii.tiles, ...radii.icons, ...radii.chips])
				expect(r).toBe('0px')
		})
	})

	// @e2e baarn-token-set::the-title-and-the-place
	test("the Apps title is weight 300 in the primary colour and the panel sits 34px left of Nextcloud's place", async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: SET_ID }, async () => {
			await openMenu(page)
			const title = page.locator(
				'.app-menu__popover-base h2.thematiq-app-menu__apps-title',
			)
			await expect(title).toBeVisible()
			expect(
				await title.evaluate((el) => getComputedStyle(el).fontWeight),
			).toBe('300')
			const primary = await resolveColor(page, 'var(--nldesign-color-primary)')
			expect(await title.evaluate((el) => getComputedStyle(el).color)).toBe(
				primary,
			)
			const shift = await page.evaluate(() => {
				const wrapper = document.querySelector(
					'.app-menu__popover-base .v-popper__wrapper',
				) as HTMLElement
				return getComputedStyle(wrapper).translate
			})
			expect(shift).toMatch(/^-34px( 0px)?$/)
		})
	})

	// @e2e baarn-token-set::the-menu-opens-in-the-board-s-order
	test("the installed apps of each group appear in the board's order with their descriptions", async ({
		page,
		browser,
	}) => {
		const groups = entry().app_menu.groups
		await withThemeState(browser, { tokenSet: SET_ID }, async () => {
			await openMenu(page)
			const tiles = await page.evaluate((GRID) => {
				const grid = document.querySelector(GRID) as HTMLElement
				return [...grid.querySelectorAll(':scope > a.app-item')]
					.filter(
						(a) =>
							!a.hasAttribute('data-thematiq-folded')
							&& a.getBoundingClientRect().width > 0,
					)
					.sort(
						(a, b) =>
							Number((a as HTMLElement).style.order)
							- Number((b as HTMLElement).style.order),
					)
					.map((a) => ({
						id:
							(/\/apps\/([a-z0-9_]+)/.exec(
								a.getAttribute('href') || '',
							) || [])[1] || '',
						description:
							a
								.querySelector('.thematiq-app-menu__description')
								?.textContent?.trim() ?? null,
					}))
			}, GRID)
			const ids = tiles.map((t) => t.id)
			let checked = 0
			for (const group of groups) {
				const board = group.apps.map((a) => a.id)
				const shown = ids.filter((id) => board.includes(id))
				// The ones installed keep the board's relative order.
				expect(shown, `group ${group.title?.en}`).toEqual(
					board.filter((id) => shown.includes(id)),
				)
				if (shown.length > 1) checked++
				for (const t of tiles.filter((t) => shown.includes(t.id))) {
					const want = group.apps.find((a) => a.id === t.id)?.description
						?.en
					expect(t.description, `the ${t.id} tile's description`).toBe(
						want,
					)
				}
			}
			expect(
				checked,
				`a group with two installed apps (saw ${ids.join(', ')})`,
			).toBeGreaterThan(0)
		})
	})
})
