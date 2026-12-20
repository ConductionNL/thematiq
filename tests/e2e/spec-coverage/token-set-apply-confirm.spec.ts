/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The apply dialog's Apply action on a live instance
 * (openspec/specs/token-set-apply-dialog/spec.md, Requirements: Apply Action,
 * Token Set Applied Together With Overrides): from rijkshuisstijl the admin
 * picks utrecht, leaves one row unticked and applies. The ticked values are
 * POSTed to the overrides endpoint, the dialog closes, the stored token set
 * becomes utrecht and the dropdown shows it after a reload. withThemeState()
 * starts from rijkshuisstijl with an empty overrides file and puts the token
 * set and overrides back in a `finally`.
 */
import { test, expect, type Page } from '@playwright/test'

import { activeTokenSet } from './_fixtures'
import { withThemeState } from './_theme-state'

const THEMING_URL = '/settings/admin/theming'
const SELECT = '#nldesign-token-set-select'
const DIALOG = '#nldesign-apply-dialog-overlay'

/** Close the theming sync offer the page may open on load. */
async function dismissSyncOffer(page: Page): Promise<void> {
	await page.waitForTimeout(1500)
	const offer = page.locator('#nldesign-theming-dialog-overlay')
	if (await offer.isVisible().catch(() => false)) {
		await offer.locator('.nldesign-dialog-cancel').first().click()
		await expect(offer).not.toBeVisible({ timeout: 5_000 })
	}
}

/** Read or write one set's overrides through the endpoint the dialog uses. */
async function setOverrides(
	page: Page,
	tokenSet: string,
	overrides?: Record<string, string>,
): Promise<Record<string, string>> {
	// Apply can reload the page (another top bar): wait until it is a Nextcloud page again
	await page.waitForFunction(
		() =>
			typeof (window as unknown as { OC?: { generateUrl?: unknown } }).OC
				?.generateUrl === 'function',
		null,
		{ timeout: 30_000 },
	)
	return page.evaluate(
		async ({ tokenSet, overrides }) => {
			const oc = (
				window as unknown as {
					OC: { generateUrl: (p: string) => string; requestToken: string }
				}
			).OC
			const url = oc.generateUrl('/apps/thematiq/settings/overrides')
			const headers = {
				'Content-Type': 'application/json',
				requesttoken: oc.requestToken,
			}
			if (overrides !== undefined) {
				const w = await fetch(url, {
					method: 'POST',
					headers,
					body: JSON.stringify({ overrides, tokenSet }),
				})
				if (!w.ok) throw new Error(`overrides write ${w.status}`)
			}
			const r = await fetch(
				url + '?tokenSet=' + encodeURIComponent(tokenSet),
				{ headers },
			)
			return ((await r.json()).overrides ?? {}) as Record<string, string>
		},
		{ tokenSet, overrides },
	)
}

test.describe('token-set apply dialog: Apply', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e token-set-apply-dialog::admin-applies-selected-changes
	// @e2e token-set-apply-dialog::active-token-set-in-config-after-apply
	test('applies the ticked values, closes, and stores utrecht as the token set', async ({
		browser,
		page,
	}) => {
		await withThemeState(
			browser,
			{ tokenSet: 'rijkshuisstijl', overrides: {} },
			async () => {
				await page.goto(THEMING_URL)
				await page.waitForSelector(SELECT, { timeout: 30_000 })
				await dismissSyncOffer(page)
				expect(await page.locator(SELECT).inputValue()).toBe(
					'rijkshuisstijl',
				)

				await page.locator(SELECT).selectOption('utrecht')
				const dialog = page.locator(DIALOG)
				await expect(dialog).toBeVisible({ timeout: 15_000 })

				const boxes = dialog.locator('input[type="checkbox"][data-token]')
				const rows = await boxes.count()
				expect(rows, 'utrecht differs from rijkshuisstijl').toBeGreaterThan(
					1,
				)
				const left = await boxes.first().getAttribute('data-token')
				await boxes.first().uncheck()
				const ticked = await dialog
					.locator('input[type="checkbox"][data-token]:checked')
					.evaluateAll((els) =>
						els.map(
							(e) => (e as HTMLInputElement).dataset.token as string,
						),
					)
				expect(ticked).toHaveLength(rows - 1)

				const post = page.waitForRequest(
					(r) =>
						r.method() === 'POST'
						&& r.url().includes('/apps/thematiq/settings/overrides'),
					{ timeout: 20_000 },
				)
				await dialog.locator('.nldesign-dialog-confirm').first().click()
				const body = JSON.parse((await post).postData() ?? '{}')
				const sent = Object.keys(body.overrides ?? {})
				for (const token of ticked) expect(sent).toContain(token)
				expect(sent).not.toContain(left)

				await expect(dialog).not.toBeVisible({ timeout: 20_000 })
				await expect
					.poll(async () => (await activeTokenSet(page)).tokenSet, {
						timeout: 20_000,
					})
					.toBe('utrecht')

				await page.goto(THEMING_URL)
				await page.waitForSelector(SELECT, { timeout: 30_000 })
				expect(await page.locator(SELECT).inputValue()).toBe('utrecht')
			},
		)
	})
	// @e2e token-set-apply-dialog::apply-merges-with-existing-custom-overrides
	test("keeps the target set's existing overrides beside the applied values", async ({
		browser,
		page,
	}) => {
		await withThemeState(
			browser,
			{ tokenSet: 'rijkshuisstijl', overrides: {} },
			async () => {
				await page.goto(THEMING_URL)
				await page.waitForSelector(SELECT, { timeout: 30_000 })
				await dismissSyncOffer(page)
				const before = await setOverrides(page, 'utrecht')
				// the spec's own example; its row is unticked below, so only the merge can keep it
				const kept = { '--color-error': '#b30000' }
				await setOverrides(page, 'utrecht', kept)
				try {
					await page.reload()
					await page.waitForSelector(SELECT, { timeout: 30_000 })
					await dismissSyncOffer(page)
					await page.locator(SELECT).selectOption('utrecht')
					const dialog = page.locator(DIALOG)
					await expect(dialog).toBeVisible({ timeout: 15_000 })
					const errorRow = dialog.locator(
						'input[type="checkbox"][data-token="--color-error"]',
					)
					if (await errorRow.count()) await errorRow.uncheck()
					const ticked = await dialog
						.locator('input[type="checkbox"][data-token]:checked')
						.evaluateAll((els) =>
							els.map(
								(e) =>
									(e as HTMLInputElement).dataset.token as string,
							),
						)
					expect(ticked.length).toBeGreaterThan(0)
					await dialog.locator('.nldesign-dialog-confirm').first().click()
					await expect(dialog).not.toBeVisible({ timeout: 20_000 })

					const after = await setOverrides(page, 'utrecht')
					expect(after['--color-error']).toBe('#b30000')
					for (const token of ticked)
						expect(Object.keys(after)).toContain(token)
				} finally {
					await setOverrides(page, 'utrecht', before)
				}
			},
		)
	})
	// @e2e token-set-apply-dialog::applied-values-appear-in-editor-forms
	test('shows every applied value in its editor row with the custom badge', async ({
		browser,
		page,
	}) => {
		await withThemeState(
			browser,
			{ tokenSet: 'rijkshuisstijl', overrides: {} },
			async () => {
				await page.goto(THEMING_URL)
				await page.waitForSelector(SELECT, { timeout: 30_000 })
				await dismissSyncOffer(page)
				await page.locator(SELECT).selectOption('utrecht')
				const dialog = page.locator(DIALOG)
				await expect(dialog).toBeVisible({ timeout: 15_000 })
				const post = page.waitForRequest(
					(r) =>
						r.method() === 'POST'
						&& r.url().includes('/apps/thematiq/settings/overrides'),
					{ timeout: 20_000 },
				)
				await dialog.locator('.nldesign-dialog-confirm').first().click()
				const sent: Record<string, string> =
					JSON.parse((await post).postData() ?? '{}').overrides ?? {}
				await expect(dialog).not.toBeVisible({ timeout: 20_000 })

				await page.goto(THEMING_URL + '#tokens')
				await page.reload()
				await page.waitForSelector(
					'#nldesign-token-editor .nldesign-token-editor',
					{ state: 'attached', timeout: 30_000 },
				)
				const rows = await page.evaluate((tokens: string[]) => {
					return tokens
						.map((name) => {
							const row = document.querySelector(
								`[data-token-row="${name}"]`,
							)
							if (row === null) return null
							const input = row.querySelector<HTMLInputElement>(
								`input[data-token="${name}"]:not([type="color"]), select[data-token="${name}"]`,
							)
							return {
								name,
								value: (input?.value ?? '').trim().toLowerCase(),
								badge:
									row.querySelector('.nldesign-token-custom-badge')
									!== null,
							}
						})
						.filter((r) => r !== null)
				}, Object.keys(sent))
				expect(
					rows.length,
					'applied tokens drawn in the editor',
				).toBeGreaterThan(0)
				for (const row of rows) {
					expect(row!.value, row!.name).toBe(
						sent[row!.name].trim().toLowerCase(),
					)
					expect(row!.badge, `${row!.name} custom badge`).toBe(true)
				}
			},
		)
	})
})
