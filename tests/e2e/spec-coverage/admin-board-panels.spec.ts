/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The overview and the panels of the admin Theming page (the Tq page boards
 * of admin-pages-as-the-tq-boards, tasks 1.x and 3.5 to 3.20): each panel
 * opens from its real trigger on the overview, shows its title in the page
 * header, its main control works, and the browser's back button returns to
 * the overview. The token set (3.1) and components panels (3.2, 3.3) have
 * their own specs: token-set-panel.spec.ts and components-panel.spec.ts.
 *
 * Read-only: what a test changes is page state that is never saved.
 */
import { test, expect, type Page, type Locator } from '@playwright/test'

import { DARK_PROBE_SET } from './_dark-probe-set'
import { activateTokenSet } from './_token-css'

const THEMING_URL = '/settings/admin/theming'

/**
 * Open the overview of the Theming page on one of its tabs.
 *
 * @param {Page} page The page.
 * @param {string} tab The tab, its fragment without the #.
 */
async function openOverview(page: Page, tab = 'general'): Promise<void> {
	await page.goto(THEMING_URL + '#' + tab)
	await page.waitForLoadState('domcontentloaded')
	await expect(page.locator('#thematiq-page-header')).toBeVisible({
		timeout: 30_000,
	})
}

/**
 * The section of a panel.
 *
 * @param {Page} page The page.
 * @param {string} hash The panel hash.
 * @return {Locator} The section.
 */
function panel(page: Page, hash: string): Locator {
	return page.locator('section[data-thematiq-panel="' + hash + '"]')
}

/**
 * Each panel: its hash, what opens it (its tab, a card's link or button, or an item of
 * the More menu that `opener` opens first), the tab it is opened from, the fragment it
 * lands on, and its title.
 */
const PANELS: Array<{
	task: string
	hash: string
	opener?: string
	trigger: string
	from: string
	url: string
	title: string
}> = [
	{
		task: '3.5',
		hash: 'layout',
		trigger: '#thematiq-tab-button-layout',
		from: 'general',
		url: 'layout',
		title: 'Layout',
	},
	{
		task: '3.6',
		hash: 'dark',
		// The Dark variant card's button since TqAdminFonts (#2392).
		trigger: '#nldesign-settings a.button[href="#dark"]',
		from: 'typography',
		url: 'dark',
		title: 'Dark variant',
	},
	{
		task: '3.7',
		hash: 'own-sets',
		trigger: '#thematiq-tab-button-sets',
		from: 'general',
		url: 'sets',
		title: 'Own sets and gallery',
	},
	{
		task: '3.8',
		hash: 'own-tokens',
		trigger: '[data-thematiq-panel="components"] a[href="#own-tokens"]',
		from: 'tokens',
		url: 'own-tokens',
		title: 'Own tokens',
	},
	{
		task: '3.9',
		hash: 'brands',
		trigger: '[data-thematiq-panel="groups"] a[href="#brands"]',
		from: 'groups',
		url: 'brands',
		title: 'Brand per app',
	},
	{
		task: '3.10',
		hash: 'groups',
		trigger: '#thematiq-tab-button-groups',
		from: 'general',
		url: 'groups',
		title: 'Groups and apps',
	},
	{
		task: '3.11',
		hash: 'fonts',
		trigger: '#thematiq-tab-typography a.button[href="#fonts"]:not(.primary)',
		from: 'typography',
		url: 'fonts',
		title: 'Typefaces',
	},
	{
		task: '3.12',
		hash: 'email',
		trigger: '[data-thematiq-panel="groups"] a[href="#email"]',
		from: 'groups',
		url: 'email',
		title: 'Email and documents',
	},
	{
		task: '3.13',
		hash: 'css',
		trigger: '[data-thematiq-panel="components"] a[href="#css"]',
		from: 'tokens',
		url: 'css',
		title: 'Custom CSS',
	},
	{
		task: '3.14',
		hash: 'switches',
		trigger: '[data-thematiq-panel="own-sets"] a[href="#switches"]',
		from: 'sets',
		url: 'switches',
		title: 'Scheduled switches',
	},
	{
		task: '3.15',
		hash: 'gallery',
		trigger: '[data-thematiq-panel="own-sets"] a[href="#gallery"]',
		from: 'sets',
		url: 'gallery',
		title: 'Theme gallery and updates',
	},
	{
		task: '3.16',
		hash: 'bundle',
		trigger: '[data-thematiq-panel="own-sets"] a[href="#bundle"]',
		from: 'sets',
		url: 'bundle',
		title: 'Configuration bundle',
	},
	{
		task: '3.17',
		hash: 'contrast',
		trigger: '#thematiq-tab-typography a.button[href="#contrast"]',
		from: 'typography',
		url: 'contrast',
		title: 'Contrast report',
	},
	{
		task: '3.18',
		hash: 'log',
		trigger: '#thematiq-tab-button-log',
		from: 'general',
		url: 'log',
		title: 'Changes',
	},
	{
		task: '3.19',
		hash: 'assistant',
		trigger: '[data-thematiq-panel="layout"] a[href="#assistant"]',
		from: 'layout',
		url: 'assistant',
		title: 'AI assistant',
	},
	{
		task: '3.20',
		hash: 'environment',
		trigger: '[data-thematiq-panel="layout"] a[href="#environment"]',
		from: 'layout',
		url: 'environment',
		title: 'Environment marker',
	},
]

/**
 * The main control of a panel, worked without saving. A panel without an
 * entry is checked for its cards only.
 */
const ACTIONS: Record<string, (page: Page, section: Locator) => Promise<void>> = {
	dark: async (page, section) => {
		const rows = section.locator(
			'.thematiq-dark-panel__row:not(.thematiq-dark-panel__row--head)',
		)
		// The rows are drawn from a request after the panel opens: count them
		// once they are there, or `all` is 0 and the last check fails on 15.
		await expect(rows.first()).toBeAttached()
		const all = await rows.count()
		const only = section.locator('.thematiq-dark-panel__only-warnings')
		await only.check()
		expect(await rows.count()).toBeLessThanOrEqual(all)
		await only.uncheck()
		await expect(rows).toHaveCount(all)
	},
	'own-sets': async (page, section) => {
		const colours = section.locator('#nldesign-create-tab-colours')
		await colours.click()
		await expect(colours).toHaveAttribute('aria-selected', 'true')
		await expect(section.locator('#nldesign-brand-primary')).toBeVisible()
		await section.locator('#nldesign-create-tab-upload').click()
		await expect(section.locator('#nldesign-upload-btn')).toBeVisible()
	},
	'own-tokens': async (page, section) => {
		await expect(section.locator('#nldesign-own-token-add')).toBeVisible()
		await expect(section.locator('#nldesign-deprecation-add')).toBeVisible()
	},
	groups: async (page, section) => {
		const rows = section.locator('.nldesign-group-theming-row')
		const add = section.locator('#nldesign-group-theming-add')
		// Add is enabled once the stored mappings have rendered: count after.
		await expect(add).toBeEnabled()
		const before = await rows.count()
		await add.click()
		await expect(rows).toHaveCount(before + 1)
		await expect(rows.last().locator('[data-field="group"]')).toBeFocused()
	},
	css: async (page, section) => {
		await expect(section.locator('#nldesign-custom-css-input')).toBeVisible()
		await expect(section.locator('#nldesign-custom-css-save')).toBeEnabled()
	},
	switches: async (page, section) => {
		expect(
			await section.locator('#nldesign-scheduled-set option').count(),
		).toBeGreaterThan(1)
		await expect(section.locator('#nldesign-scheduled-submit')).toBeVisible()
	},
	contrast: async (page, section) => {
		await expect(section.locator('tbody tr').first()).toBeVisible({
			timeout: 20_000,
		})
	},
	email: async (page, section) => {
		await expect(
			section.locator('#nldesign-email-footer-org-name'),
		).toBeVisible()
		await expect(
			section.locator('#nldesign-documents-footer-line'),
		).toBeVisible()
	},
	assistant: async (page, section) => {
		await expect(
			section.locator('#nldesign-assistant-mark-enabled'),
		).toBeAttached()
		await expect(section.locator('#nldesign-assistant-mark-save')).toBeVisible()
	},
}

test.describe('the overview of the admin Theming page', () => {
	test('1.1 to 1.6: header, active token set tabs, token sets table and its row menu', async ({
		page,
	}) => {
		await openOverview(page)
		const header = page.locator('#thematiq-page-header')
		await expect(header.locator('.thematiq-page-header__title')).not.toBeEmpty()

		const tabs = page.locator('.thematiq-active-set-preview__tabs [role="tab"]')
		await expect(tabs).toHaveCount(2)
		await tabs.nth(1).click()
		await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')
		await tabs.nth(0).click()
		await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true')

		const table = page.locator('#thematiq-token-sets')
		await table.locator('.thematiq-token-sets__search').fill('Zuiddrecht')
		const row = table.locator('tbody tr', { hasText: 'Gemeente Zuiddrecht' })
		await expect(row).toBeVisible()
		const toggle = row.locator('.thematiq-token-sets__toggle')
		await toggle.click()
		const menu = row.locator('[role="menu"]')
		await expect(menu).toBeVisible()
		await expect(menu.getByRole('menuitem').first()).toBeFocused()
		await expect(
			menu.getByRole('menuitem', { name: 'Open token set' }),
		).toHaveAttribute('href', '#set/zuiddrecht')
		await page.keyboard.press('Escape')
		await expect(menu).toBeHidden()
		await expect(toggle).toBeFocused()

		// Every panel a tab lists is one this spec or its own spec covers:
		// components (3.2) and motion (3.4) have specs of their own, and
		// typography is the Lettering and dark variant tab's own cards.
		const covered = new Set(
			PANELS.map((entry) => entry.hash).concat([
				'components',
				'motion',
				'typography',
			]),
		)
		const hashes = await page
			.locator('[data-thematiq-subtabs] [data-thematiq-subtab]')
			.evaluateAll((links) =>
				links.map((link) => link.getAttribute('data-thematiq-subtab') ?? ''),
			)
		expect(
			hashes.filter((hash) => !covered.has(hash) && hash !== 'set'),
		).toEqual([])
	})
})

test.describe('the panels of the admin Theming page', () => {
	for (const entry of PANELS) {
		test(
			// @e2e openspec/specs/admin-settings/spec.md#a-panel-opens-from-the-entry-its-tab-draws
			entry.task
				+ ' #'
				+ entry.hash
				+ ' opens from the overview and goes back',
			async ({ page, browser }) => {
				// The stock set has no dark values: its panel says so instead of
				// drawing an empty table (#2589). The rows and their filter are
				// worked on a set with a generated dark variant.
				const restore =
					entry.hash === 'dark'
						? await activateTokenSet(browser, DARK_PROBE_SET)
						: null
				try {
					await openOverview(page, entry.from)
					if (entry.opener !== undefined) {
						await page.locator(entry.opener).first().click()
					}
					await page.locator(entry.trigger).first().click()
					await expect(page).toHaveURL(new RegExp('#' + entry.url + '$'))
					const section = panel(page, entry.hash)
					await expect(section).toBeVisible()
					await expect(
						page.locator(
							'#thematiq-page-header .thematiq-page-header__title',
						),
					).toHaveText(entry.title)
					await expect(section.locator('h2').first()).toBeVisible()

					const action = ACTIONS[entry.hash]
					if (action !== undefined) {
						await action(page, section)
					}

					// Back lands on the tab the panel was opened from.
					await page.goBack()
					await expect(section).toBeHidden()
					await expect(
						page.locator(entry.opener ?? entry.trigger).first(),
					).toBeVisible()
				} finally {
					if (restore !== null) {
						await restore()
					}
				}
			},
		)
	}
})
