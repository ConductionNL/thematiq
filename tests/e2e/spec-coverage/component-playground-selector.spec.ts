/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/component-playground/spec.md
 *
 * The component playground on the Components and tokens panel: the token
 * editor's tabs are the selector above the preview, each tab offers a chip per
 * component filed under it plus a full view, and a chip narrows the editor to
 * that component's rows. Read-only: nothing here saves.
 */
import { expect, test, type Locator } from '@playwright/test'

const PANEL_URL = '/settings/admin/theming#components'

/** The panel, once the instrument has drawn its chips. */
async function openPanel(page: import('@playwright/test').Page): Promise<Locator> {
	await page.goto(PANEL_URL)
	const panel = page.locator('section[data-thematiq-panel="components"]')
	await expect(panel.locator('.nldesign-pg-chip').first()).toBeVisible({
		timeout: 60_000,
	})
	return panel
}

test.describe('the component playground selector', () => {
	test.setTimeout(120_000)

	// @e2e component-playground::an-admin-opens-the-theming-panel
	test('the tabs sit above the preview, and every tab offers a chip per component plus a full view', async ({
		page,
	}) => {
		const panel = await openPanel(page)

		const above = await panel.evaluate((root) => {
			const top = (selector: string) =>
				(root.querySelector(selector) as HTMLElement).getBoundingClientRect()
					.top
			return {
				selector: top('.nldesign-pg-selector'),
				preview: top('#nldesign-preview'),
			}
		})
		expect(above.selector).toBeLessThan(above.preview)

		const tabs = panel.locator(
			'.nldesign-pg-selector .nldesign-tab-btn:not([data-tab="own"])',
		)
		expect(await tabs.count()).toBeGreaterThanOrEqual(4)

		for (let i = 0; i < (await tabs.count()); i++) {
			await tabs.nth(i).click()
			const chips = panel.locator('.nldesign-pg-chip')
			await expect(chips.first()).toHaveText('Full view')
			await expect(chips.first()).toHaveAttribute('aria-pressed', 'true')
			expect(
				await chips.count(),
				'a tab with only a full view',
			).toBeGreaterThan(1)
		}
	})

	test('a chip narrows the editor to that component, and the full view chip brings the tab back', async ({
		page,
	}) => {
		const panel = await openPanel(page)
		const content = panel.locator(
			'.nldesign-pg-selector .nldesign-tab-btn[data-tab="content"]',
		)
		await content.click()

		const tabPanel = panel.locator('.nldesign-tab-panel[data-panel="content"]')
		const wholeTab = await tabPanel.locator('[data-token-row]').count()
		expect(wholeTab).toBeGreaterThan(20)

		const chip = panel.locator('.nldesign-pg-chip').nth(1)
		const component = (await chip.textContent())!.trim()
		await chip.click()

		const narrowed = panel.locator('.nldesign-pg-panel')
		await expect(narrowed).toBeVisible()
		await expect(
			tabPanel.locator('[data-token-row]:not(.nldesign-pg-row)').first(),
		).toBeHidden()
		await expect(narrowed.locator('.nldesign-pg-panel-head')).toContainText(
			component,
		)
		const rows = narrowed.locator('.nldesign-pg-row')
		const shown = await rows.count()
		expect(shown).toBeGreaterThan(0)
		expect(shown).toBeLessThan(wholeTab)
		const paints = await narrowed
			.locator('.nldesign-pg-row .nldesign-pg-paints')
			.allTextContents()
		expect(paints.filter((text) => text.trim() !== '').length).toBeGreaterThan(0)

		await panel.locator('.nldesign-pg-chip').first().click()
		await expect(narrowed).toHaveCount(0)
		await expect(tabPanel.locator('[data-token-row]').first()).toBeVisible()
		expect(await tabPanel.locator('[data-token-row]').count()).toBe(wholeTab)
	})
})
