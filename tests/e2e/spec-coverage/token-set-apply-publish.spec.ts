/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The apply dialog's Publish mode on a live instance (openspec/specs/token-set-apply-dialog/spec.md,
 * Requirement: Apply Action). Both start from utrecht and go to amsterdam:
 * the two sets have the same top bar (asserted from the instance, so the page
 * is swapped rather than reloaded).
 * withThemeState() puts the token set back; amsterdam's overrides file, which
 * the apply writes, and the session preview are put back in a `finally`.
 */
import { test, expect, type Page } from '@playwright/test'

import { activeTokenSet, api } from './_fixtures'
import { withThemeState } from './_theme-state'

const THEMING_URL = '/settings/admin/theming'
const APP = '/index.php/apps/thematiq'
const SELECT = '#nldesign-token-set-select'
const DIALOG = '#nldesign-apply-dialog-overlay'
const SYNC_DIALOG = '#nldesign-theming-dialog-overlay'
const PUBLISH_BTN = '#nldesign-preview-publish-btn'
const FROM = 'utrecht'
const TO = 'amsterdam'

/** Close a theming sync offer the page opened on load. */
async function dismissSyncOffer(page: Page): Promise<void> {
	await page.waitForTimeout(1500)
	const offer = page.locator(SYNC_DIALOG)
	if (await offer.isVisible().catch(() => false)) {
		await offer.locator('.nldesign-dialog-cancel').first().click()
		await expect(offer).not.toBeVisible({ timeout: 5_000 })
	}
}

/** Whether a set loads the workplace top bar, read from its manifest. */
async function workplaceBar(page: Page, id: string): Promise<boolean> {
	const res = await api(page, 'GET', `${APP}/settings/tokenset-stylesheets/${id}`)
	expect(res.status).toBe(200)
	const groups = (res.json?.topBarScripts ?? []) as Array<{
		scripts: string[]
		loads: boolean
	}>
	return groups.some((g) => g.loads && g.scripts.includes('workplace-apps'))
}

/** Run `body` from FROM with TO's overrides and the session preview put back after. */
async function fromUtrecht(
	browser: Parameters<typeof withThemeState>[0],
	page: Page,
	body: () => Promise<void>,
): Promise<void> {
	await withThemeState(browser, { tokenSet: FROM, overrides: {} }, async () => {
		await page.goto(THEMING_URL)
		await page.waitForSelector(SELECT, { timeout: 30_000 })
		expect(await workplaceBar(page, FROM)).toBe(await workplaceBar(page, TO))
		const kept = await api(
			page,
			'GET',
			`${APP}/settings/overrides?tokenSet=${TO}`,
		)
		try {
			await body()
		} finally {
			await page.goto(THEMING_URL)
			await page.waitForSelector(SELECT, { timeout: 30_000 })
			await api(page, 'DELETE', `${APP}/settings/preview`)
			await api(page, 'POST', `${APP}/settings/overrides`, {
				tokenSet: TO,
				overrides: kept.json?.overrides ?? {},
			})
		}
	})
}

test.describe('token-set apply dialog: publish mode', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e token-set-apply-dialog::publish-mode
	test('Publish posts to preview/publish, not tokenset, and leaves no preview behind', async ({
		browser,
		page,
	}) => {
		await fromUtrecht(browser, page, async () => {
			const started = await api(page, 'POST', `${APP}/settings/preview`, {
				tokenSet: TO,
			})
			expect(started.status).toBe(200)
			await page.goto(THEMING_URL)
			await page.waitForSelector(SELECT, { timeout: 30_000 })
			await dismissSyncOffer(page)

			const posts: string[] = []
			page.on('request', (r) => {
				if (r.method() === 'POST') posts.push(new URL(r.url()).pathname)
			})
			const publish = page.locator(PUBLISH_BTN)
			await expect(publish).toBeVisible({ timeout: 15_000 })
			const published = page.waitForResponse(
				(r) =>
					r.request().method() === 'POST'
					&& r.url().includes('/settings/preview/publish'),
				{ timeout: 30_000 },
			)
			await publish.click()
			// the page already shows the previewed values, so the dialog only
			// opens when something still differs; confirm it when it does
			const dialog = page.locator(DIALOG)
			if (
				await dialog.waitFor({ state: 'visible', timeout: 5_000 }).then(
					() => true,
					() => false,
				)
			) {
				await dialog.locator('.nldesign-dialog-confirm').first().click()
			}
			expect((await published).ok()).toBe(true)
			await expect(dialog).not.toBeVisible({ timeout: 20_000 })

			// a theming offer, when the set's theming differs, is closed so the page is free
			await dismissSyncOffer(page)

			expect(
				posts.filter((p) => p.endsWith('/apps/thematiq/settings/tokenset')),
				'publish mode never posts the plain token set',
			).toEqual([])
			expect((await activeTokenSet(page)).tokenSet).toBe(TO)

			// no preview state left: the page reopens without the publish action
			// and the banner is gone
			await page.goto(THEMING_URL)
			await page.waitForSelector(SELECT, { timeout: 30_000 })
			await expect(page.locator('#nldesign-preview-banner')).toHaveCount(0)
			expect(await page.locator(SELECT).inputValue()).toBe(TO)
		})
	})
})
