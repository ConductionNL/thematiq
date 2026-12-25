/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The apply dialog on a live instance when the new set does or does not change
 * the top bar (openspec/specs/token-set-apply-dialog/spec.md, Requirements:
 * Apply Action, The Page Reloads When The New Set Changes The Top Bar).
 *
 * Which sets load the workplace top bar is read from the instance itself
 * (GET /settings/tokenset-stylesheets/<id>, `topBarScripts`), so the test
 * fails loudly instead of passing on a wrong premise when a set changes.
 * A reload is detected by a marker on `window` that only survives a swap.
 * withThemeState() puts the token set back; the target set's overrides file,
 * which Apply writes, is put back in a `finally` as well.
 */
import { test, expect, type Page } from '@playwright/test'

import { activeTokenSet } from './_fixtures'
import { withThemeState } from './_theme-state'

const THEMING_URL = '/settings/admin/theming'
const SELECT = '#nldesign-token-set-select'
const DIALOG = '#nldesign-apply-dialog-overlay'
const SYNC_DIALOG = '#nldesign-theming-dialog-overlay'
const RELOADS_LEAD =
	'This house style has a different top bar, so the page reloads to show it.'
const RELOADED_TOAST = 'The page reloaded to show the new top bar.'

type Layer = { kind?: string; href?: string; id?: string }
type Manifest = {
	layers: Layer[]
	topBarScripts: Array<{ scripts: string[]; loads: boolean }>
}

/** Wait until the page is a Nextcloud page with `OC` (after a reload too). */
async function waitForOc(page: Page): Promise<void> {
	await page.waitForFunction(
		() =>
			typeof (window as unknown as { OC?: { generateUrl?: unknown } }).OC
				?.generateUrl === 'function',
		null,
		{ timeout: 30_000 },
	)
}

/** Close a theming sync offer if one is open; true when there was one. */
async function closeSyncOffer(page: Page, wait = 1500): Promise<boolean> {
	await page.waitForTimeout(wait)
	const offer = page.locator(SYNC_DIALOG)
	if (await offer.isVisible().catch(() => false)) {
		await offer.locator('.nldesign-dialog-cancel').first().click()
		await expect(offer).not.toBeVisible({ timeout: 5_000 })
		return true
	}
	return false
}

/** One set's stylesheet manifest, as the panel reads it. */
async function manifest(page: Page, tokenSet: string): Promise<Manifest> {
	await waitForOc(page)
	return page.evaluate(async (id) => {
		const oc = (
			window as unknown as {
				OC: { generateUrl: (p: string) => string; requestToken: string }
			}
		).OC
		const r = await fetch(
			oc.generateUrl('/apps/thematiq/settings/tokenset-stylesheets/' + id),
			{ headers: { requesttoken: oc.requestToken } },
		)
		if (!r.ok) throw new Error(`manifest ${id} ${r.status}`)
		return (await r.json()) as Manifest
	}, tokenSet)
}

/** Whether a set loads the workplace top bar (`workplace-apps`). */
function hasWorkplaceBar(m: Manifest): boolean {
	return m.topBarScripts.some(
		(g) => g.loads === true && g.scripts.includes('workplace-apps'),
	)
}

/** Read or write one set's overrides through the endpoint the dialog uses. */
async function overrides(
	page: Page,
	tokenSet: string,
	value?: Record<string, string>,
): Promise<Record<string, string>> {
	await waitForOc(page)
	return page.evaluate(
		async ({ tokenSet, value }) => {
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
			if (value !== undefined) {
				const w = await fetch(url, {
					method: 'POST',
					headers,
					body: JSON.stringify({ overrides: value, tokenSet }),
				})
				if (!w.ok) throw new Error(`overrides write ${w.status}`)
			}
			const r = await fetch(
				url + '?tokenSet=' + encodeURIComponent(tokenSet),
				{ headers },
			)
			return ((await r.json()).overrides ?? {}) as Record<string, string>
		},
		{ tokenSet, value },
	)
}

/** Open the theming page on `from` and pick `to`; returns the open dialog. */
async function pick(page: Page, from: string, to: string) {
	await page.goto(THEMING_URL)
	await page.waitForSelector(SELECT, { timeout: 30_000 })
	await closeSyncOffer(page)
	expect(await page.locator(SELECT).inputValue()).toBe(from)
	await page.locator(SELECT).selectOption(to)
	const dialog = page.locator(DIALOG)
	await expect(dialog).toBeVisible({ timeout: 15_000 })
	return dialog
}

/** Mark the window; the mark is gone only when the page reloaded. */
async function markWindow(page: Page): Promise<void> {
	await page.evaluate(() => {
		;(window as unknown as { __noReload?: boolean }).__noReload = true
	})
}

/** Whether the window mark is still there (no reload happened). */
async function stillMarked(page: Page): Promise<boolean> {
	return page
		.evaluate(
			() =>
				(window as unknown as { __noReload?: boolean }).__noReload === true,
		)
		.catch(() => false)
}

/** Run `body` on a page starting from `from`, with `to`'s overrides put back after. */
async function fromTo(
	browser: Parameters<typeof withThemeState>[0],
	page: Page,
	from: string,
	to: string,
	body: () => Promise<void>,
): Promise<void> {
	await withThemeState(browser, { tokenSet: from, overrides: {} }, async () => {
		await page.goto(THEMING_URL)
		await waitForOc(page)
		const before = await overrides(page, to)
		try {
			await body()
		} finally {
			await overrides(page, to, before)
		}
	})
}

test.describe('token-set apply dialog: the top bar decides swap or reload', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e token-set-apply-dialog::leaving-the-workplace-top-bar
	// @e2e token-set-apply-dialog::the-dialog-says-the-page-reloads-for-another-top-bar
	test('leaving the workplace top bar: the lead says it reloads, Apply reloads and says so after', async ({
		browser,
		page,
	}) => {
		await fromTo(browser, page, 'conduction-new', 'nextcloud', async () => {
			expect(hasWorkplaceBar(await manifest(page, 'conduction-new'))).toBe(
				true,
			)
			expect(hasWorkplaceBar(await manifest(page, 'nextcloud'))).toBe(false)

			const dialog = await pick(page, 'conduction-new', 'nextcloud')
			const lead = (
				(await dialog.locator('.thematiq-admin-dialog__lead').textContent())
				?? ''
			).trim()
			expect(lead.endsWith(RELOADS_LEAD)).toBe(true)

			await markWindow(page)
			const before = await page.evaluate(() =>
				Array.from(document.documentElement.style).filter((p) =>
					p.startsWith('--'),
				),
			)
			expect(
				before.length,
				'the live preview writes on <html>',
			).toBeGreaterThan(0)

			await dialog.locator('.nldesign-dialog-confirm').first().click()
			// a theming offer, if the set carries one, comes before the reload
			await closeSyncOffer(page, 3000)
			await page.waitForLoadState('load')
			await waitForOc(page)
			await expect
				.poll(() => stillMarked(page), { timeout: 30_000 })
				.toBe(false)
			await expect(page.getByText(RELOADED_TOAST).first()).toBeVisible({
				timeout: 20_000,
			})
			expect((await activeTokenSet(page)).tokenSet).toBe('nextcloud')
		})
	})

	// @e2e token-set-apply-dialog::arriving-at-the-workplace-top-bar
	test('arriving at the workplace top bar reloads the page', async ({
		browser,
		page,
	}) => {
		await fromTo(browser, page, 'utrecht', 'rijkshuisstijl', async () => {
			expect(hasWorkplaceBar(await manifest(page, 'utrecht'))).toBe(false)
			expect(hasWorkplaceBar(await manifest(page, 'rijkshuisstijl'))).toBe(
				true,
			)

			const dialog = await pick(page, 'utrecht', 'rijkshuisstijl')
			await expect(
				dialog.locator('.thematiq-admin-dialog__lead'),
			).toContainText(RELOADS_LEAD)
			await markWindow(page)
			await dialog.locator('.nldesign-dialog-confirm').first().click()
			await closeSyncOffer(page, 3000)
			await page.waitForLoadState('load')
			await waitForOc(page)
			await expect
				.poll(() => stillMarked(page), { timeout: 30_000 })
				.toBe(false)
			await expect(page.getByText(RELOADED_TOAST).first()).toBeVisible({
				timeout: 20_000,
			})
			expect((await activeTokenSet(page)).tokenSet).toBe('rijkshuisstijl')
		})
	})

	// @e2e token-set-apply-dialog::the-same-top-bar-swaps-in-place
	// @e2e token-set-apply-dialog::the-set-is-on-the-page-when-the-dialog-closes
	test('the same top bar swaps the stylesheet run in place, without a reload', async ({
		browser,
		page,
	}) => {
		await fromTo(browser, page, 'utrecht', 'amsterdam', async () => {
			const from = await manifest(page, 'utrecht')
			const to = await manifest(page, 'amsterdam')
			expect(hasWorkplaceBar(from)).toBe(hasWorkplaceBar(to))

			const hrefs = (m: Manifest) =>
				m.layers
					.filter((l) => typeof l.href === 'string')
					.map((l) => new URL(l.href as string, page.url()).pathname)
			const newFiles = hrefs(to)
			const oldOnly = hrefs(from).filter((h) => !newFiles.includes(h))
			expect(newFiles.length).toBeGreaterThan(0)
			expect(
				oldOnly.length,
				"utrecht has files amsterdam doesn't",
			).toBeGreaterThan(0)

			const dialog = await pick(page, 'utrecht', 'amsterdam')
			await expect(
				dialog.locator('.thematiq-admin-dialog__lead'),
			).not.toContainText(RELOADS_LEAD)
			await markWindow(page)
			const manifestRead = page.waitForRequest(
				(r) => r.url().includes('/settings/tokenset-stylesheets/amsterdam'),
				{ timeout: 20_000 },
			)
			const overridesReload = page.waitForRequest(
				(r) =>
					r.method() === 'GET'
					&& r.url().includes('/thematiq/runtime/css/custom-overrides'),
				{ timeout: 20_000 },
			)
			await dialog.locator('.nldesign-dialog-confirm').first().click()
			await manifestRead
			await overridesReload
			await expect(dialog).not.toBeVisible({ timeout: 20_000 })
			await closeSyncOffer(page)

			const onPage = async () =>
				page.evaluate(() =>
					Array.from(
						document.querySelectorAll<HTMLLinkElement>(
							'link[rel="stylesheet"]',
						),
					).map((l) => new URL(l.href).pathname),
				)
			await expect
				.poll(
					async () => {
						const links = await onPage()
						return newFiles.every((f) => links.includes(f))
					},
					{ timeout: 20_000 },
				)
				.toBe(true)
			const links = await onPage()
			for (const gone of oldOnly) expect(links).not.toContain(gone)

			const inline = await page.evaluate(() =>
				Array.from(document.documentElement.style).filter((p) =>
					p.startsWith('--'),
				),
			)
			expect(
				inline,
				'the live preview variables are taken off <html>',
			).toEqual([])
			expect(await stillMarked(page), 'no reload').toBe(true)
			expect((await activeTokenSet(page)).tokenSet).toBe('amsterdam')
		})
	})
})
