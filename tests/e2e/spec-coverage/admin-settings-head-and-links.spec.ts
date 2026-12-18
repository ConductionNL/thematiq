/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Theming administration page in the browser: the hide-slogan checkbox
 * shows the stored value, the Documentation link follows the design system
 * of the active set and of the dropdown, every tab draws the same head, the
 * component groups are a tablist, the change log filters by action, and a
 * layout choice left without Save goes back to its saved value.
 *
 * The token set and the toggles go back through withThemeState(); nothing in
 * the layout test is saved.
 *
 * @spec openspec/specs/admin-settings/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { withThemeState } from './_theme-state'

const THEMING = '/index.php/settings/admin/theming'

/** Open the admin page on a tab (its URL fragment) and wait for the head. */
async function openTab(page: Page, hash = ''): Promise<void> {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(THEMING + (hash ? '#' + hash : ''), {
		waitUntil: 'domcontentloaded',
	})
	await expect(page.locator('#thematiq-page-title')).toBeVisible({
		timeout: 30_000,
	})
}

test.describe('the Theming admin page', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e admin-settings::checkbox-reflects-disabled-state
	test('the hide-slogan checkbox shows the stored value', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { hideSlogan: false }, async () => {
			await openTab(page)
			await expect(page.locator('#nldesign-hide-slogan')).not.toBeChecked()
		})
		await withThemeState(browser, { hideSlogan: true }, async () => {
			await openTab(page)
			await expect(page.locator('#nldesign-hide-slogan')).toBeChecked()
		})
	})

	// @e2e admin-settings::the-link-opens-the-docs-of-the-active-design-system
	test("the Documentation link opens the docs of the active set's design system", async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await openTab(page)
			await expect(page.locator('#nldesign-doc-link')).toHaveAttribute(
				'href',
				'https://github.com/suitenumerique/cunningham',
			)
		})
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await openTab(page)
			await expect(page.locator('#nldesign-doc-link')).toHaveAttribute(
				'href',
				/^https:\/\/nldesignsystem\.nl\/?$/,
			)
		})
	})

	// @e2e admin-settings::the-link-follows-the-dropdown
	test('picking a La Suite set in the dropdown moves the link to its docs without a reload', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await openTab(page)
			const link = page.locator('#nldesign-doc-link')
			await expect(link).toHaveAttribute('href', /nldesignsystem\.nl/)
			await page.evaluate(() => {
				;(window as any).__thematiqSamePage = true
			})
			await page
				.locator('#nldesign-token-set-select')
				.selectOption('frankendesk')
			await expect(link).toHaveAttribute(
				'href',
				'https://github.com/suitenumerique/cunningham',
			)
			expect(
				await page.evaluate(
					() => (window as any).__thematiqSamePage === true,
				),
			).toBe(true)
		})
	})

	// @e2e admin-settings::every-tab-draws-the-same-head
	test('General, Lettering, Changes and Name, colour and logo each draw the same head under their own title', async ({
		page,
	}) => {
		await openTab(page)
		const strip = page
			.getByRole('tab', { name: 'General', exact: true })
			.locator('xpath=ancestor::*[@role="tablist"][1]')
		const height = async () =>
			Math.round((await strip.boundingBox())?.height ?? 0)
		const first = await height()
		expect(first).toBeGreaterThan(0)
		for (const label of [
			'General',
			'Lettering and dark variant',
			'Changes',
			'Name, colour and logo',
		]) {
			await page.getByRole('tab', { name: label, exact: true }).click()
			await expect(page.locator('#thematiq-page-title')).toHaveText(label)
			const crumbs = page.locator('nav.thematiq-page-header__crumbs')
			await expect(crumbs).toBeVisible()
			await expect(crumbs.locator('[aria-current="page"]')).toHaveText(label)
			await expect(page.locator('.thematiq-page-header__intro')).toHaveText(
				'applies to the whole organisation',
			)
			expect(await height(), label).toBe(first)
		}
	})

	// @e2e admin-settings::the-component-groups-are-a-tablist
	test('on Components and tokens the right arrow opens the next group and takes the focus', async ({
		page,
	}) => {
		await openTab(page, 'tokens')
		const content = page.getByRole('tab', { name: 'Content area', exact: true })
		await expect(content).toBeVisible({ timeout: 30_000 })
		await content.click()
		await expect(content).toHaveAttribute('aria-selected', 'true')
		await content.focus()
		await page.keyboard.press('ArrowRight')
		const next = page.getByRole('tab', { name: 'Buttons & Status', exact: true })
		await expect(next).toBeFocused()
		await expect(next).toHaveAttribute('aria-selected', 'true')
		await expect(content).toHaveAttribute('aria-selected', 'false')
	})

	// @e2e admin-settings::filtering-the-log-by-action
	test('the change log filters by one action and says the filter is on', async ({
		page,
		browser,
	}) => {
		// Two kinds of change in the log: a token set switch and a toggle.
		await withThemeState(
			browser,
			{ tokenSet: 'zuiddrecht', hideSlogan: true },
			async () => {},
		)
		await openTab(page, 'log')
		const table = page.locator('#thematiq-panel-log table').first()
		await expect(table.locator('tbody tr').first()).toBeVisible({
			timeout: 30_000,
		})
		const actionColumn = await table
			.locator('thead th')
			.evaluateAll((ths) =>
				ths.findIndex((th) => /^\s*action/i.test(th.textContent ?? '')),
			)
		expect(actionColumn).toBeGreaterThanOrEqual(0)
		const actions = async () =>
			table
				.locator('tbody tr:visible')
				.evaluateAll(
					(rows, i) =>
						rows.map((row) =>
							(
								(row as HTMLTableRowElement).cells[i]?.textContent
								?? ''
							).trim(),
						),
					actionColumn,
				)
		const before = await actions()
		expect(new Set(before).size, before.join(' | ')).toBeGreaterThan(1)

		await page
			.getByRole('button', { name: 'Filter by Action', exact: true })
			.click()
		const dialog = page.getByRole('dialog', { name: 'Filter by Action' })
		await expect(dialog).toBeVisible()
		const option = dialog.getByRole('checkbox').first()
		const picked = (
			(await option.locator('xpath=ancestor::label[1]').textContent()) ?? ''
		).trim()
		await option.check()
		await dialog.getByRole('button', { name: 'Apply' }).click()

		const after = await actions()
		expect(after.length).toBeGreaterThan(0)
		expect(after.length).toBeLessThan(before.length)
		// A cell holds the action's words and its key; every row left starts with the words ticked.
		expect(picked).not.toBe('')
		for (const action of after) {
			expect(action.startsWith(picked), action).toBe(true)
		}
		expect(new Set(after).size).toBe(1)
		await expect(
			page.getByRole('button', {
				name: 'Filter by Action (active)',
				exact: true,
			}),
		).toBeVisible()
	})

	// @e2e admin-settings::leaving-unsaved-sets-the-choices-back
	test('a layout choice left without Save goes back to its saved value', async ({
		page,
	}) => {
		await openTab(page, 'layout')
		const select = page.locator('#thematiq-login-watermark')
		await expect(select).toBeVisible({ timeout: 30_000 })
		const saved = await select.inputValue()
		const other = saved === '0' ? '1' : '0'
		await select.selectOption(other)
		await expect(select).toHaveValue(other)

		await page.getByRole('tab', { name: 'General', exact: true }).click()
		await page.getByRole('tab', { name: 'Layout', exact: true }).click()
		await expect(select).toHaveValue(saved)

		// Nothing was stored: a fresh page shows the same saved value.
		await openTab(page, 'layout')
		await expect(page.locator('#thematiq-login-watermark')).toHaveValue(saved)
	})
})
