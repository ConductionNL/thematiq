/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The apply dialog when js/lib/layerSwap.js did not load, on a live instance
 * (openspec/specs/token-set-apply-dialog/spec.md, Requirement: Apply Action,
 * Scenario: Module absent). The script is refused at the network, so the page
 * has no window.NldesignLayerSwap. From utrecht the admin applies amsterdam:
 * the overrides and the set must still be saved, and the notification must ask
 * for a reload instead of claiming the page was updated.
 * withThemeState() puts the token set back; amsterdam's overrides file, which
 * the apply writes, is put back in a `finally`.
 */
import { test, expect } from '@playwright/test'

import { activeTokenSet, api } from './_fixtures'
import { withThemeState } from './_theme-state'

const THEMING_URL = '/settings/admin/theming'
const APP = '/index.php/apps/thematiq'
const SELECT = '#nldesign-token-set-select'
const DIALOG = '#nldesign-apply-dialog-overlay'
const SYNC_DIALOG = '#nldesign-theming-dialog-overlay'
const FROM = 'utrecht'
const TO = 'amsterdam'

test.describe('token-set apply dialog: layerSwap module absent', () => {
	// @e2e token-set-apply-dialog::module-absent
	test('saves the overrides and the set, and asks for a reload', async ({
		browser,
		page,
	}) => {
		await withThemeState(
			browser,
			{ tokenSet: FROM, overrides: {} },
			async () => {
				await page.goto(THEMING_URL)
				await page.waitForSelector(SELECT, { timeout: 30_000 })
				const kept = await api(
					page,
					'GET',
					`${APP}/settings/overrides?tokenSet=${TO}`,
				)
				try {
					let blocked = 0
					await page.route(
						/\/thematiq\/js\/lib\/layerSwap\.js/,
						(route) => {
							blocked++
							return route.abort()
						},
					)
					await page.goto(THEMING_URL)
					await page.waitForSelector(SELECT, { timeout: 30_000 })
					expect(
						blocked,
						'the page asked for layerSwap.js',
					).toBeGreaterThan(0)
					expect(
						await page.evaluate(
							() =>
								(
									window as unknown as {
										NldesignLayerSwap?: unknown
									}
								).NldesignLayerSwap === undefined,
						),
					).toBe(true)
					await page.waitForTimeout(1500)
					const offer = page.locator(SYNC_DIALOG)
					if (await offer.isVisible().catch(() => false)) {
						await offer
							.locator('.nldesign-dialog-cancel')
							.first()
							.click()
					}

					await page.locator(SELECT).selectOption(TO)
					const dialog = page.locator(DIALOG)
					await expect(dialog).toBeVisible({ timeout: 15_000 })
					const ticked = await dialog
						.locator('input[type="checkbox"][data-token]:checked')
						.evaluateAll((els) =>
							els.map(
								(e) =>
									(e as HTMLInputElement).dataset.token as string,
							),
						)
					expect(ticked.length).toBeGreaterThan(0)
					const savedOverrides = page.waitForResponse(
						(r) =>
							r.request().method() === 'POST'
							&& r.url().includes('/apps/thematiq/settings/overrides'),
						{ timeout: 20_000 },
					)
					const savedSet = page.waitForResponse(
						(r) =>
							r.request().method() === 'POST'
							&& /\/apps\/thematiq\/settings\/tokenset$/.test(
								new URL(r.url()).pathname,
							),
						{ timeout: 20_000 },
					)
					await dialog.locator('.nldesign-dialog-confirm').first().click()
					expect((await savedOverrides).ok()).toBe(true)
					expect((await savedSet).ok()).toBe(true)

					await expect(
						page
							.getByText('Applied. Reload the page to see changes.')
							.first(),
					).toBeVisible({ timeout: 20_000 })
					await expect(
						page.getByText('Applied.', { exact: true }),
					).toHaveCount(0)

					expect((await activeTokenSet(page)).tokenSet).toBe(TO)
					const stored = await api(
						page,
						'GET',
						`${APP}/settings/overrides?tokenSet=${TO}`,
					)
					for (const token of ticked) {
						expect(Object.keys(stored.json?.overrides ?? {})).toContain(
							token,
						)
					}
				} finally {
					await page.unroute(/\/thematiq\/js\/lib\/layerSwap\.js/)
					await api(page, 'POST', `${APP}/settings/overrides`, {
						tokenSet: TO,
						overrides: kept.json?.overrides ?? {},
					})
				}
			},
		)
	})
})
