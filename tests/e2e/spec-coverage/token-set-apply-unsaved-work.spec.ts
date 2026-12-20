/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/token-set-apply-dialog/spec.md
 *
 * Applying a set with another top bar reloads the page, so the admin is warned about work that
 * is not saved yet: the apply dialog says so, typed Custom CSS counts until its Save was
 * pressed, and a card the page filled on load does not count. Choosing the set that is already
 * active opens nothing. The instance starts on the stock Nextcloud set and is put back on it.
 */
import { test, expect, type Page } from '@playwright/test'

import { api, removeE2eCustomSets } from './_fixtures'

const THEMING = '/settings/admin/theming'
const TOKEN_SET = '/apps/thematiq/settings/tokenset'
// Its workplace header differs from the stock set's, so applying it reloads the page.
const OTHER_TOP_BAR = 'conduction-new'
const WARNING =
	'Changes on this page that are not saved yet are lost when it reloads.'
const PREVIEW = '/apps/thematiq/settings/preview'
const SELECT = '#nldesign-token-set-select'
const APPLY_OVERLAY = '#nldesign-apply-dialog-overlay'
const RELOAD_DIALOG = '#thematiq-reload-dialog'
const CSS = ':root { --color-primary: #123456; }'

/** Put the stock set on the page, as the instance's active set. */
async function onStockSet(page: Page): Promise<void> {
	await page.goto(THEMING, { waitUntil: 'domcontentloaded' })
	// A trial of a set (Preview) lives in the admin's session and puts that set's top bar on the page.
	await api(page, 'DELETE', PREVIEW)
	const res = await api(page, 'POST', TOKEN_SET, { tokenSet: 'nextcloud' })
	expect(res.status).toBe(200)
}

/** Open the Custom CSS page, then go back to the General tab without reloading. */
async function typeCustomCss(page: Page, css: string): Promise<void> {
	await page.goto(THEMING + '#css', { waitUntil: 'domcontentloaded' })
	const input = page.locator('#nldesign-custom-css-input')
	await expect(input).toBeVisible({ timeout: 30_000 })
	await input.fill(css)
}

async function backToGeneral(page: Page): Promise<void> {
	await page.evaluate(() => {
		window.location.hash = '#general'
	})
	await expect(page.locator(SELECT)).toBeVisible()
}

test.describe('token-set-apply-dialog: unsaved work', () => {
	test.beforeEach(async ({ page }) => {
		await onStockSet(page)
	})

	test.afterEach(async ({ page }) => {
		await page.goto(THEMING, { waitUntil: 'domcontentloaded' })
		await api(page, 'DELETE', PREVIEW)
		await api(page, 'POST', TOKEN_SET, { tokenSet: 'nextcloud' })
		await api(page, 'POST', '/apps/thematiq/settings/custom-css', {
			css: '',
			enabled: false,
		})
	})

	test(
		// @e2e openspec/specs/token-set-apply-dialog/spec.md#the-apply-dialog-warns-about-unsaved-work
		'The apply dialog warns that unsaved changes are lost when the page reloads',
		async ({ page }) => {
			await typeCustomCss(page, CSS)
			await backToGeneral(page)
			await page.locator(SELECT).selectOption(OTHER_TOP_BAR)
			const overlay = page.locator(APPLY_OVERLAY)
			await expect(overlay).toBeVisible({ timeout: 15_000 })
			await expect(overlay).toContainText('the page reloads to show it')
			await expect(
				overlay.locator('.nldesign-apply-unsaved-warning'),
			).toHaveText(WARNING)

			// Cancel puts the dropdown back and the typed text stays where it was.
			await overlay.locator('.nldesign-dialog-cancel').first().click()
			await expect(overlay).not.toBeVisible()
			await expect(page.locator(SELECT)).toHaveValue('nextcloud')
			await page.evaluate(() => {
				window.location.hash = '#css'
			})
			await expect(page.locator('#nldesign-custom-css-input')).toHaveValue(CSS)
		},
	)

	test(
		// @e2e openspec/specs/token-set-apply-dialog/spec.md#a-card-the-page-filled-on-load-is-not-unsaved-work
		'A card the page filled on load is not unsaved work',
		async ({ page }) => {
			await page.goto(THEMING + '#css', { waitUntil: 'domcontentloaded' })
			await expect(page.locator('#nldesign-custom-css-input')).toBeVisible({
				timeout: 30_000,
			})
			await backToGeneral(page)
			await page.locator(SELECT).selectOption(OTHER_TOP_BAR)
			const overlay = page.locator(APPLY_OVERLAY)
			await expect(overlay).toBeVisible({ timeout: 15_000 })
			await expect(overlay).toContainText('the page reloads to show it')
			await expect(
				overlay.locator('.nldesign-apply-unsaved-warning'),
			).toHaveCount(0)
			await overlay.locator('.nldesign-dialog-cancel').first().click()
		},
	)

	test(
		// @e2e openspec/specs/token-set-apply-dialog/spec.md#typed-custom-css-counts-until-it-is-saved
		'Typed Custom CSS is asked about until its Save was pressed',
		async ({ page }) => {
			await typeCustomCss(page, CSS)
			await backToGeneral(page)
			// Preview goes through the same question as an apply that opens no dialog.
			await page
				.locator(SELECT)
				.evaluate((el: HTMLSelectElement, value: string) => {
					el.value = value
				}, OTHER_TOP_BAR)
			await page.locator('#nldesign-preview-btn').click()
			const ask = page.locator(RELOAD_DIALOG)
			await expect(ask).toBeVisible({ timeout: 15_000 })
			await expect(ask).toContainText('Reload the page?')
			await expect(ask).toContainText('not saved yet')

			// Cancel goes on with nothing: no reload, the typed text is still there.
			await ask.locator('.nldesign-dialog-cancel').click()
			await expect(ask).not.toBeVisible()
			await page.evaluate(() => {
				window.location.hash = '#css'
			})
			await expect(page.locator('#nldesign-custom-css-input')).toHaveValue(CSS)

			// Once Save custom CSS was pressed the same action does not ask.
			const saved = page.waitForResponse(
				(r) =>
					r.request().method() === 'POST'
					&& r.url().includes('/settings/custom-css'),
			)
			await page.locator('#nldesign-custom-css-save').click()
			expect((await saved).status()).toBe(200)
			await backToGeneral(page)
			await page
				.locator(SELECT)
				.evaluate((el: HTMLSelectElement, value: string) => {
					el.value = value
				}, OTHER_TOP_BAR)
			await page.locator('#nldesign-preview-btn').click()
			await page.waitForTimeout(2_000)
			await expect(page.locator(RELOAD_DIALOG)).toHaveCount(0)
		},
	)

	test(
		// @e2e openspec/specs/token-set-apply-dialog/spec.md#the-apply-dialog-warns-about-unsaved-work
		'Apply reloads the page without asking again',
		async ({ page }) => {
			await typeCustomCss(page, CSS)
			await backToGeneral(page)
			await page.locator(SELECT).selectOption(OTHER_TOP_BAR)
			const overlay = page.locator(APPLY_OVERLAY)
			await expect(overlay).toBeVisible({ timeout: 15_000 })
			await expect(
				overlay.locator('.nldesign-apply-unsaved-warning'),
			).toHaveCount(1)

			// Taking over no value keeps the apply to the set itself: its top bar and its reload.
			await overlay.getByRole('button', { name: 'Select none' }).click()
			const posted = page.waitForResponse(
				(r) =>
					r.request().method() === 'POST'
					&& r.url().endsWith('/settings/tokenset'),
				{ timeout: 30_000 },
			)
			await overlay.locator('.nldesign-dialog-confirm').first().click()
			expect((await posted).status()).toBe(200)
			// The page reloads on the new top bar; nothing asked on the way.
			await page.waitForLoadState('domcontentloaded')
			await expect(page.locator(RELOAD_DIALOG)).toHaveCount(0)
			await expect(page.locator(SELECT)).toHaveValue(OTHER_TOP_BAR, {
				timeout: 30_000,
			})
		},
	)

	test(
		// @e2e openspec/specs/token-set-apply-dialog/spec.md#unsaved-work-is-asked-about-before-anything-is-saved
		'An apply without a dialog asks before anything is saved; Cancel saves nothing',
		async ({ page }) => {
			// The set's preview answers with no values, as when the set's values
			// match the page: no apply dialog opens, so the panel itself asks.
			await page.route(/\/settings\/tokenset-preview\//, (route) =>
				route.fulfill({ json: {} }),
			)
			const posts: string[] = []
			page.on('request', (r) => {
				if (r.method() === 'POST') posts.push(new URL(r.url()).pathname)
			})
			await typeCustomCss(page, CSS)
			await backToGeneral(page)

			await page.locator(SELECT).selectOption(OTHER_TOP_BAR)
			const ask = page.locator(RELOAD_DIALOG)
			await expect(ask).toBeVisible({ timeout: 15_000 })
			await expect(ask).toContainText('Reload the page?')
			await expect(page.locator(APPLY_OVERLAY)).toHaveCount(0)
			expect(
				posts.filter((p) => p.endsWith(TOKEN_SET)),
				'nothing is saved before the answer',
			).toEqual([])

			// Cancel saves nothing and puts the dropdown back.
			await ask.locator('.nldesign-dialog-cancel').click()
			await expect(ask).not.toBeVisible()
			await expect(page.locator(SELECT)).toHaveValue('nextcloud')
			await page.waitForTimeout(1_000)
			expect(posts.filter((p) => p.endsWith(TOKEN_SET))).toEqual([])

			// Reload now applies the set and reloads.
			await page.locator(SELECT).selectOption(OTHER_TOP_BAR)
			await expect(ask).toBeVisible({ timeout: 15_000 })
			const posted = page.waitForResponse(
				(r) =>
					r.request().method() === 'POST'
					&& r.url().endsWith('/settings/tokenset'),
				{ timeout: 30_000 },
			)
			await ask.getByRole('button', { name: 'Reload now' }).click()
			expect((await posted).status()).toBe(200)
			await page.waitForLoadState('domcontentloaded')
			await expect(page.locator(SELECT)).toHaveValue(OTHER_TOP_BAR, {
				timeout: 30_000,
			})
		},
	)

	test(
		// @e2e openspec/specs/token-set-apply-dialog/spec.md#the-upload-tab-counts-until-its-set-is-stored
		'The Upload tab counts as unsaved work until Convert stored its set',
		async ({ browser, page }) => {
			// No apply dialog (the preview answers with no values), so only the
			// panel's own question can stand between the pick and the reload.
			await page.route(/\/settings\/tokenset-preview\//, (route) =>
				route.fulfill({ json: {} }),
			)
			try {
				await page.goto(THEMING + '#own-sets', {
					waitUntil: 'domcontentloaded',
				})
				await page.fill(
					'#nldesign-upload-name',
					'E2E Upload Draft ' + Date.now(),
				)
				await page.fill(
					'#nldesign-upload-content',
					':root { --nldesign-color-primary: #154273; }',
				)
				await backToGeneral(page)

				// Typed but not stored: the panel asks.
				await page.locator(SELECT).selectOption(OTHER_TOP_BAR)
				const ask = page.locator(RELOAD_DIALOG)
				await expect(ask).toBeVisible({ timeout: 15_000 })
				await ask.locator('.nldesign-dialog-cancel').click()
				await expect(page.locator(SELECT)).toHaveValue('nextcloud')

				// Convert stores the set; the same apply then reloads without asking.
				await page.evaluate(() => {
					window.location.hash = '#own-sets'
				})
				const stored = page.waitForResponse(
					(r) =>
						r.request().method() === 'POST'
						&& r.url().includes('/settings/tokensets/upload'),
					{ timeout: 30_000 },
				)
				await page.click('#nldesign-convert-btn')
				expect((await stored).ok()).toBe(true)
				await backToGeneral(page)
				const posted = page.waitForResponse(
					(r) =>
						r.request().method() === 'POST'
						&& r.url().endsWith('/settings/tokenset'),
					{ timeout: 30_000 },
				)
				await page.locator(SELECT).selectOption(OTHER_TOP_BAR)
				expect((await posted).status()).toBe(200)
				await expect(page.locator(RELOAD_DIALOG)).toHaveCount(0)
				await page.waitForLoadState('domcontentloaded')
				await expect(page.locator(SELECT)).toHaveValue(OTHER_TOP_BAR, {
					timeout: 30_000,
				})
			} finally {
				await removeE2eCustomSets(browser)
			}
		},
	)
})
