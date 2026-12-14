/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Theming administration page in the browser: no link on it empties the
 * page. The active set goes back through withThemeState().
 *
 * @spec openspec/specs/admin-settings/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { withThemeState } from './_theme-state'

const THEMING = '/index.php/settings/admin/theming'

/** Open the admin page on a fragment and wait for the head. */
async function openAt(page: Page, hash = ''): Promise<void> {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(THEMING + (hash ? '#' + hash : ''), {
		waitUntil: 'domcontentloaded',
	})
	await expect(page.locator('#thematiq-page-title')).toBeVisible({
		timeout: 30_000,
	})
}

/** General is the selected tab and its panel is shown. */
async function expectGeneral(page: Page): Promise<void> {
	await expect(
		page.getByRole('tab', { name: 'General', exact: true }),
	).toHaveAttribute('aria-selected', 'true')
	await expect(page.locator('#thematiq-tab-general')).toBeVisible()
	await expect(page.locator('#thematiq-page-title')).toHaveText('General')
}

test.describe('the Theming admin page', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e admin-settings::no-link-empties-the-page
	test('the breadcrumb, a bare # and the panel links never leave an empty page', async ({
		page,
		browser,
	}) => {
		// Several loads of the admin page, each about ten seconds on a busy instance.
		test.setTimeout(240_000)
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await test.step('"Themes and appearance" in the breadcrumb', async () => {
				await openAt(page, 'layout')
				await expect(page.locator('#thematiq-page-title')).toHaveText(
					'Layout',
				)
				await page
					.locator('nav.thematiq-page-header__crumbs')
					.getByRole('link', { name: 'Themes and appearance' })
					.click()
				await expectGeneral(page)
			})
			await test.step('a link to a bare #', async () => {
				await page
					.getByRole('tab', {
						name: 'Lettering and dark variant',
						exact: true,
					})
					.click()
				await expect(page.locator('#thematiq-page-title')).toHaveText(
					'Lettering and dark variant',
				)
				await page.evaluate(() => {
					const a = document.createElement('a')
					a.href = '#'
					a.id = 'e2e-bare-hash'
					a.textContent = 'bare'
					document.body.prepend(a)
				})
				await page.locator('#e2e-bare-hash').click()
				await expectGeneral(page)
			})
			await test.step('"To the active token set" in Scheduled switches', async () => {
				const toActive = page.locator('a.thematiq-switches-panel__to-active')
				await expect(toActive).toHaveAttribute('href', '#set/zuiddrecht')
				await page.evaluate(() => {
					location.hash = '#switches'
				})
				await expect(toActive).toBeVisible({ timeout: 30_000 })
				await toActive.click()
				await expect(page).toHaveURL(/#set\/zuiddrecht$/)
				await expect(page.locator('#thematiq-page-title')).not.toHaveText('')
			})
			await test.step('"Change default token set" in Groups and apps', async () => {
				await page
					.getByRole('tab', { name: 'Groups and apps', exact: true })
					.click()
				const change = page.getByRole('link', {
					name: 'Change default token set',
				})
				await expect(change).toBeVisible({ timeout: 30_000 })
				await change.click()
				await expectGeneral(page)
				await expect(
					page.locator('#nldesign-token-set-select'),
				).toBeVisible()
			})
		})
	})
})
