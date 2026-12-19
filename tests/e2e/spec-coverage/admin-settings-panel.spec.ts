/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/admin-settings/spec.md
 *
 * The Thematiq section of Administration, Theming, on the real page: hidden
 * from someone who is not an administrator, its token editor built from the
 * overrides endpoint, the stock badge for the Nextcloud set, and the preview
 * repainted in place when another set is chosen.
 */
import { expect, test, type Page, type Route } from '@playwright/test'
import {
	getTokenSet,
	offerTokenSets,
	requestToken,
	setTokenSet,
	withdrawTokenSetOffer,
} from '../workflows/_helpers'
import {
	adminContext,
	ensureNonAdminUser,
	loginAs,
	NONADMIN_PASS,
	NONADMIN_USER,
} from './_fixtures'

const THEMING_URL = '/settings/admin/theming'
const OVERRIDES_ENDPOINT = /\/apps\/thematiq\/settings\/overrides(\?.*)?$/

async function openSettings(page: Page): Promise<void> {
	await page.goto(THEMING_URL)
	await page.waitForLoadState('domcontentloaded')
	await expect(page.locator('#nldesign-token-set-select')).toBeVisible({
		timeout: 30_000,
	})
	await page.waitForFunction(
		() => typeof (window as any).OC?.generateUrl === 'function',
		undefined,
		{ timeout: 30_000 },
	)
}

test.describe('admin settings panel', () => {
	test.setTimeout(120_000)

	// @e2e admin-settings::settings-panel-restricted-to-admin
	test('someone who is not an administrator does not get the section', async ({
		browser,
	}) => {
		const admin = await adminContext(browser)
		const adminPage = await admin.newPage()
		await openSettings(adminPage)
		await ensureNonAdminUser(adminPage)
		await adminPage.goto(THEMING_URL)
		await expect(adminPage.locator('#nldesign-settings')).toBeAttached({
			timeout: 30_000,
		})
		await admin.close()

		const user = await loginAs(browser, NONADMIN_USER, NONADMIN_PASS)
		try {
			await user.page.goto(THEMING_URL)
			await user.page.waitForLoadState('domcontentloaded')
			await expect(user.page.locator('#nldesign-settings')).toHaveCount(0)
			await expect(
				user.page.locator('#nldesign-token-set-select'),
			).toHaveCount(0)
		} finally {
			await user.close()
		}
	})

	// @e2e admin-settings::token-editor-loads-override-data-from-api
	test('the token editor is built from the overrides endpoint, in tabs', async ({
		page,
	}) => {
		const reads: string[] = []
		page.on('request', (request) => {
			if (
				OVERRIDES_ENDPOINT.test(request.url())
				&& request.method() === 'GET'
			) {
				reads.push(request.url())
			}
		})
		// Without the render's answers, so the read reaches the network.
		await page.addInitScript(() => {
			;(window as any).ThematiqBootReadsOff = true
		})
		// The editor is built at once when the address names a section.
		await page.goto(THEMING_URL + '#tokens')
		await expect(
			page.locator('.nldesign-tab-btn[data-tab]').first(),
		).toBeAttached({ timeout: 30_000 })
		expect(reads.length).toBeGreaterThan(0)

		// One panel of token rows per tab; js/playground.js may lift the tab
		// strip out of the editor, so the buttons are looked up on the page.
		const panels = page.locator('#nldesign-token-editor .nldesign-tab-panel')
		expect(await panels.count()).toBeGreaterThan(1)
		const ids = await panels.evaluateAll((els) =>
			els.map((el) => el.getAttribute('data-panel')),
		)
		for (const id of ids) {
			await expect(
				page.locator(`.nldesign-tab-btn[data-tab="${id}"]`),
			).toHaveCount(1)
			expect(
				await page
					.locator(
						`#nldesign-token-editor .nldesign-tab-panel[data-panel="${id}"] .nldesign-token-row`,
					)
					.count(),
			).toBeGreaterThan(0)
		}
	})

	// @e2e admin-settings::token-set-with-stock-nextcloud-design-system
	test('the Nextcloud set loads no design system and carries the stock badge', async ({
		page,
	}) => {
		await openSettings(page)
		const token = await requestToken(page)
		const previous = await getTokenSet(page, token)
		try {
			await setTokenSet(page, token, 'nextcloud')
			await openSettings(page)
			await expect(page.locator('#nldesign-token-set-select')).toHaveValue(
				'nextcloud',
			)
			const badge = page.locator('#nldesign-design-system-badge')
			await expect(badge).toHaveText('Stock Nextcloud')
			await expect(badge).toHaveClass(/nldesign-badge--stock/)
			const systemSheets = await page
				.locator('link[rel="stylesheet"]')
				.evaluateAll((links) =>
					links
						.map((l) => l.getAttribute('href') ?? '')
						.filter((href) => href.includes('/thematiq/css/systems/')),
				)
			expect(systemSheets).toEqual([])
		} finally {
			await setTokenSet(page, token, previous)
		}
	})

	// @e2e admin-settings::preview-updates-on-token-set-change
	test('choosing another set repaints the preview without a reload', async ({
		page,
	}) => {
		const set = 'amsterdam'
		await openSettings(page)
		const token = await requestToken(page)
		const previous = await getTokenSet(page, token)
		const offer = await offerTokenSets(page, token, [set])
		try {
			if (previous === set) {
				await setTokenSet(page, token, 'nextcloud')
			}
			await openSettings(page)
			// Nothing reaches the server: the apply dialog is cancelled.
			await page.route(OVERRIDES_ENDPOINT, (route: Route) =>
				route.request().method() === 'GET'
					? route.continue()
					: route.abort(),
			)
			const preview = page.locator('#nldesign-preview')
			const read = () =>
				preview.evaluate((el) =>
					(el as HTMLElement).style
						.getPropertyValue('--prev-primary')
						.trim(),
				)
			await page.evaluate(() => {
				;(window as any).__samePage = true
			})
			const before = await read()
			await page.locator('#nldesign-token-set-select').selectOption(set)
			await expect.poll(read).toBe('#004699')
			expect(before).not.toBe('#004699')
			expect(await page.evaluate(() => (window as any).__samePage)).toBe(true)
			const dialog = page.locator('#nldesign-apply-dialog-overlay')
			await expect(dialog).toBeVisible({ timeout: 15_000 })
			await dialog.locator('.nldesign-dialog-cancel').click()
		} finally {
			await page.unrouteAll({ behavior: 'ignoreErrors' })
			await setTokenSet(page, token, previous)
			await withdrawTokenSetOffer(page, token, offer)
		}
	})

	// @e2e admin-settings::a-choice-waits-in-the-preview
	test('switching the Create row off waits in the preview until Save', async ({
		page,
	}) => {
		const writes: string[] = []
		page.on('request', (request) => {
			if (
				request.method() !== 'GET'
				&& /\/apps\/thematiq\//.test(request.url())
			) {
				writes.push(request.method() + ' ' + request.url())
			}
		})
		await page.goto(THEMING_URL + '#layout')
		const row = page.locator('#thematiq-showCreateRow')
		await expect(row).toBeVisible({ timeout: 30_000 })
		await expect(row, 'the Create row starts switched on').toBeChecked()
		const panel = page.locator('[data-thematiq-panel="layout"]')
		const save = page.locator(
			'#thematiq-tab-actions .thematiq-layout-panel__save',
		)
		await expect(panel.locator('.thematiq-layout-panel__summary')).toHaveText(
			'No choices waiting to be saved.',
		)
		await expect(save).toBeDisabled()

		await row.uncheck()
		await expect(panel.locator('.thematiq-layout-panel__summary')).toHaveText(
			'1 choice, only in the preview until you save.',
		)
		await expect(save).toBeEnabled()
		await page.waitForTimeout(1_500)
		expect(writes).toEqual([])

		// Leaving without Save keeps the stored value.
		await page.reload()
		await expect(page.locator('#thematiq-showCreateRow')).toBeChecked({
			timeout: 30_000,
		})
		expect(writes).toEqual([])
	})
})
