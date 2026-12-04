/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The tabs of the admin Theming page (REQ-ASET-101, the eight tabs of
 * TqAdminHeader): each tab opens by its URL fragment and shows only its own
 * content; without a fragment General opens with the version card; a panel's
 * hash lands on the tab that holds it; the old #appearance and #more fragments
 * land on their new tab.
 *
 * Read-only: nothing is saved.
 */
import { test, expect, type Page } from '@playwright/test'

const THEMING_URL = '/settings/admin/theming'

/** Each tab: its fragment, its label and an element only it shows. */
const TABS: Array<{ id: string; label: string; content: string }> = [
	{ id: 'general', label: 'General', content: '#thematiq-version-card' },
	{
		id: 'nextcloud',
		label: 'Name, colour and logo',
		content: '#settings-admin-theming',
	},
	{
		id: 'sets',
		label: 'Own sets and gallery',
		content: '[data-thematiq-panel="own-sets"]',
	},
	{
		id: 'layout',
		label: 'Layout',
		content: '[data-thematiq-panel="layout"]',
	},
	{
		id: 'typography',
		label: 'Lettering and dark variant',
		content: '#thematiq-website-lettering',
	},
	{
		id: 'tokens',
		label: 'Components and tokens',
		content: '[data-thematiq-panel="components"]',
	},
	{
		id: 'groups',
		label: 'Groups and apps',
		content: '[data-thematiq-panel="groups"]',
	},
	{ id: 'log', label: 'Changes', content: '[data-thematiq-panel="log"]' },
]

/** A panel's hash and the tab that holds it. */
const PANELS: Array<[string, string]> = [
	['gallery', 'Own sets and gallery'],
	['bundle', 'Own sets and gallery'],
	['environment', 'Layout'],
	['assistant', 'Layout'],
	['fonts', 'Lettering and dark variant'],
	['dark', 'Lettering and dark variant'],
	['contrast', 'Lettering and dark variant'],
	['motion', 'Components and tokens'],
	['own-tokens', 'Components and tokens'],
	['css', 'Components and tokens'],
	['brands', 'Groups and apps'],
	['email', 'Groups and apps'],
]

/** Every tab's box, relative to the strip, so scrolling the page does not count as moving. */
async function tabBoxes(page: Page): Promise<string[]> {
	return page
		.locator('[data-thematiq-tab-button]')
		.evaluateAll((buttons: Element[]) => {
			const strip = (
				buttons[0].parentElement as HTMLElement
			).getBoundingClientRect()
			return buttons.map((button) => {
				const box = button.getBoundingClientRect()
				return [
					button.getAttribute('data-thematiq-tab-button'),
					(box.left - strip.left).toFixed(2),
					(box.top - strip.top).toFixed(2),
					box.width.toFixed(2),
					box.height.toFixed(2),
				].join(' ')
			})
		})
}

test.describe('admin-settings: the Theming page in eight tabs', () => {
	test('the strip draws the eight tabs of TqAdminHeader in order', async ({
		page,
	}) => {
		await page.goto(THEMING_URL)
		await expect(
			page.locator('.thematiq-tabs').getByRole('tab').first(),
		).toBeVisible({
			timeout: 30_000,
		})
		await expect(page.locator('.thematiq-tabs').getByRole('tab')).toHaveText(
			TABS.map((tab) => tab.label),
		)
		await expect(page.locator('#thematiq-buildiq-edit')).toHaveCount(0)
		await expect(page.locator('.thematiq-tools')).toHaveCount(0)
	})

	for (const tab of TABS) {
		test(
			// @e2e openspec/specs/admin-settings/spec.md#each-tab-opens-by-its-fragment
			`#${tab.id} opens the ${tab.label} tab`,
			async ({ page }) => {
				await page.goto(THEMING_URL + '#' + tab.id)
				const button = page.locator('.thematiq-tabs').getByRole('tab', {
					name: tab.label,
					exact: true,
				})
				await expect(button).toHaveAttribute('aria-selected', 'true', {
					timeout: 30_000,
				})
				await expect(page.locator(tab.content).first()).toBeVisible()
				for (const other of TABS.filter((entry) => entry.id !== tab.id)) {
					await expect(page.locator(other.content).first()).toBeHidden()
				}
			},
		)
	}

	test(
		// @e2e openspec/specs/admin-settings/spec.md#general-opens-on-arrival
		'General opens without a fragment, and a click puts the tab in the fragment',
		async ({ page }) => {
			await page.goto(THEMING_URL)
			await expect(
				page
					.locator('.thematiq-tabs')
					.getByRole('tab', { name: 'General', exact: true }),
			).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 })
			await expect(page.locator('#thematiq-version-card')).toBeVisible()

			await page
				.getByRole('tab', {
					name: 'Lettering and dark variant',
					exact: true,
				})
				.click()
			await expect(page).toHaveURL(/#typography$/)
			await expect(page.locator('#thematiq-website-lettering')).toBeVisible()
			await expect(page.locator('#thematiq-version-card')).toBeHidden()
		},
	)

	for (const [panel, label] of PANELS) {
		test(
			// @e2e openspec/specs/admin-settings/spec.md#a-panels-hash-lands-on-its-tab
			`#${panel} opens the ${label} tab and the panel inside it`,
			async ({ page }) => {
				await page.goto(THEMING_URL + '#' + panel)
				await expect(
					page
						.locator('.thematiq-tabs')
						.getByRole('tab', { name: label, exact: true }),
				).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 })
				await expect(
					page.locator(`[data-thematiq-panel="${panel}"]`),
				).toBeVisible()
				await expect(page.getByRole('tablist')).toBeVisible()
			},
		)
	}

	test(
		// @e2e openspec/specs/admin-settings/spec.md#a-panels-lead-line-sits-in-the-row-under-the-strip
		"a panel's lead line sits in the row under the strip, the head keeps the scope",
		async ({ page }) => {
			await page.goto(THEMING_URL + '#switches')
			const lead = page.locator('.thematiq-action-row #thematiq-lead-line')
			await expect(lead).toHaveText(/scheduled|Nothing scheduled/, {
				timeout: 30_000,
			})
			await expect(
				page.locator('#thematiq-tab-actions').getByRole('button', {
					name: 'Plan a switch',
				}),
			).toBeVisible()
			await expect(
				page.locator('#thematiq-page-header .thematiq-page-header__intro'),
			).toHaveText(
				'applies to the whole organisation, every card saves on its own',
			)
			await expect(
				page.locator(
					'#thematiq-page-header :is(.thematiq-dark-panel__status, .thematiq-set-panel__status)',
				),
			).toHaveCount(0)
		},
	)

	test(
		// @e2e openspec/specs/admin-settings/spec.md#each-tab-opens-by-its-fragment
		'the head carries Documentation only; the actions sit in the row under it',
		async ({ page }) => {
			const head = page.locator(
				'#thematiq-page-header .thematiq-page-header__actions',
			)
			const row = page.locator('#thematiq-tab-actions')

			await page.goto(THEMING_URL)
			await expect(page.locator('#thematiq-version-card')).toBeVisible({
				timeout: 30_000,
			})
			await expect(head.locator('a, button')).toHaveText([/Documentation/])
			await expect(
				page.locator('#thematiq-general-actions #nldesign-preview-btn'),
			).toBeVisible()
			await expect(row).toBeHidden()

			await page.goto(THEMING_URL + '#layout')
			await expect(row.getByRole('button', { name: 'Save' })).toBeVisible({
				timeout: 30_000,
			})
			await expect(
				row.getByRole('button', { name: 'Everything follows the theme' }),
			).toBeVisible()
			await expect(head.locator('a, button')).toHaveText([/Documentation/])
			await expect(page.locator('#nldesign-preview-btn')).toBeHidden()
		},
	)

	for (const [old, label] of [
		['appearance', 'Layout'],
		['more', 'Components and tokens'],
	]) {
		test(`the old #${old} fragment opens the ${label} tab`, async ({ page }) => {
			await page.goto(THEMING_URL + '#' + old)
			await expect(
				page
					.locator('.thematiq-tabs')
					.getByRole('tab', { name: label, exact: true }),
			).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 })
		})
	}

	for (const width of [1024, 1440, 1920]) {
		test(
			// @e2e openspec/specs/admin-settings/spec.md#the-tab-strip-wraps-and-holds-still
			`at ${width} wide the strip wraps instead of scrolling and no tab moves when one opens`,
			async ({ page }) => {
				await page.setViewportSize({ width, height: 900 })
				await page.goto(THEMING_URL + '#general')
				const strip = page.locator('#thematiq-tabs')
				const tab = (label: string) =>
					strip.getByRole('tab', { name: label, exact: true })
				await expect(tab('General')).toHaveAttribute(
					'aria-selected',
					'true',
					{
						timeout: 30_000,
					},
				)
				const before = await tabBoxes(page)
				expect(before).toHaveLength(TABS.length)
				expect(
					await strip.evaluate((el) => el.scrollWidth <= el.clientWidth),
				).toBe(true)
				if (width === 1024) {
					const rows = new Set(before.map((box) => box.split(' ')[2]))
					expect(rows.size).toBeGreaterThan(1)
				}

				// A click leaves the pointer on the tab, so its hover state counts too.
				for (const { label } of TABS) {
					await tab(label).click()
					await expect(tab(label)).toHaveAttribute('aria-selected', 'true')
					expect(await tabBoxes(page)).toEqual(before)
				}

				// The arrow keys open each tab with keyboard focus on it.
				await tab('General').click()
				await page.mouse.move(0, 0)
				for (const { id, label } of TABS.slice(1)) {
					await page.keyboard.press('ArrowRight')
					await expect(tab(label)).toHaveAttribute('aria-selected', 'true')
					await expect(tab(label)).toBeFocused()
					expect(
						await page.evaluate(() =>
							document.activeElement?.getAttribute(
								'data-thematiq-tab-button',
							),
						),
					).toBe(id)
					expect(await tabBoxes(page)).toEqual(before)
				}
			},
		)
	}
})
