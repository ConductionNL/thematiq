/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/theming-sync-dialog/spec.md
 *
 * The core theming sync as it reaches the admin after a token set is chosen,
 * on the real admin page: no dialog when core theming already holds the set's
 * values, the sync as a ticked section of the apply dialog when it does not,
 * and nothing sent to core theming when that section is unticked.
 *
 * Core theming's current values, the token preview and the overrides write
 * are answered by the test, so nothing here changes core theming or a saved
 * override; the token set the test switches to is put back afterwards.
 */
import * as fs from 'fs'
import * as path from 'path'
import { expect, test, type Page, type Route } from '@playwright/test'
import {
	getTokenSet,
	offerTokenSets,
	requestToken,
	setTokenSet,
	withdrawTokenSetOffer,
} from '../workflows/_helpers'
import type { ThemingSnapshot } from './_core-theming'

const THEMING_URL = '/settings/admin/theming'

type ManifestEntry = { id: string; theming?: Record<string, string> }
const MANIFEST: ManifestEntry[] = JSON.parse(
	fs.readFileSync(path.resolve(__dirname, '../../../token-sets.json'), 'utf8'),
)

/** A set with a primary colour, a background colour and a logo (token-sets.json). */
const SET = 'amsterdam'
const SET_THEMING = MANIFEST.find((e) => e.id === SET)?.theming ?? {}

/** A token the page does not hold, so the preview always reports one change. */
const PROBE_TOKEN = '--nldesign-color-e2e-theming-section-probe'

const THEMING_ENDPOINT = /\/apps\/thematiq\/settings\/theming(\?.*)?$/
const PREVIEW_ENDPOINT = /\/apps\/thematiq\/settings\/tokenset-preview\//
const OVERRIDES_ENDPOINT = /\/apps\/thematiq\/settings\/overrides(\?.*)?$/

/** Core theming in a state that differs from the set in every value. */
const DIFFERENT: ThemingSnapshot = {
	primary_color: '#123456',
	background_color: '#654321',
	logo_url: '',
	background_url: '',
	has_custom_logo: false,
	has_custom_logoheader: false,
	has_custom_favicon: false,
	has_custom_background: false,
	background_mime: '',
	default_primary_color: '#00679e',
	default_background_color: '#00679e',
	synced_logo: '',
	synced_background: '',
	synced_logoheader: '',
	synced_favicon: '',
}

/** Core theming that already holds the set's colours and the logo Thematiq synced. */
const MATCHING: ThemingSnapshot = {
	...DIFFERENT,
	primary_color: SET_THEMING.primary_color,
	background_color: SET_THEMING.background_color,
	has_custom_logo: true,
	synced_logo: SET_THEMING.logo,
}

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

/**
 * Choose SET with core theming reading `current` and the preview reporting
 * `tokenChanges` changed tokens. Records every POST to the theming endpoint
 * and answers it without writing; puts the previous set back afterwards.
 */
async function chooseSet(
	page: Page,
	current: ThemingSnapshot,
	tokenChanges: boolean,
	body: (ctx: {
		posts: string[]
		writes: string[]
		token: string
	}) => Promise<void>,
	options: { withoutLayerSwap?: boolean } = {},
): Promise<void> {
	await openSettings(page)
	const token = await requestToken(page)
	const previousSet = await getTokenSet(page, token)
	const offer = await offerTokenSets(page, token, [SET])
	const posts: string[] = []
	const writes: string[] = []
	try {
		if (previousSet === SET) {
			await setTokenSet(page, token, 'nextcloud')
		}
		if (options.withoutLayerSwap === true) {
			await page.route(/\/js\/lib\/layerSwap\.js/, (route: Route) =>
				route.abort(),
			)
		}
		await openSettings(page)
		await page.route(PREVIEW_ENDPOINT, (route: Route) =>
			route.fulfill({
				json: { resolved: tokenChanges ? { [PROBE_TOKEN]: '#123123' } : {} },
			}),
		)
		await page.route(OVERRIDES_ENDPOINT, async (route: Route) => {
			if (route.request().method() === 'GET') {
				await route.fulfill({ json: { overrides: {} } })
				return
			}
			writes.push(route.request().postData() ?? '')
			await route.fulfill({ json: { status: 'ok' } })
		})
		await page.route(THEMING_ENDPOINT, async (route: Route) => {
			if (route.request().method() === 'GET') {
				await route.fulfill({ json: current })
				return
			}
			posts.push(route.request().postData() ?? '')
			await route.fulfill({ json: { status: 'ok', updated: [] } })
		})
		const follows = page.locator('#thematiq-core-theming-follows')
		if ((await follows.count()) > 0) {
			expect(
				await follows.isChecked(),
				'core theming follows the switch, so no sync is offered',
			).toBe(false)
		}
		await page.locator('#nldesign-token-set-select').selectOption(SET)
		await body({ posts, writes, token })
	} finally {
		await page.unrouteAll({ behavior: 'ignoreErrors' })
		await setTokenSet(page, token, previousSet)
		await withdrawTokenSetOffer(page, token, offer)
	}
}

test.describe('theming-sync dialog flows', () => {
	test.setTimeout(120_000)

	// @e2e theming-sync-dialog::dialog-not-shown-when-values-already-match
	test('a set whose values core theming already holds is saved with no dialog', async ({
		page,
	}) => {
		await chooseSet(page, MATCHING, false, async ({ posts, token }) => {
			await expect
				.poll(() => getTokenSet(page, token), { timeout: 15_000 })
				.toBe(SET)
			await page.waitForTimeout(2_000)
			await expect(
				page.locator('#nldesign-theming-dialog-overlay'),
			).toHaveCount(0)
			await expect(page.locator('#nldesign-apply-dialog-overlay')).toHaveCount(
				0,
			)
			expect(posts).toEqual([])
		})
	})

	// @e2e theming-sync-dialog::re-applying-a-set-that-is-already-synced
	test('re-applying an already synced set shows no theming section and sends nothing', async ({
		page,
	}) => {
		await chooseSet(page, MATCHING, true, async ({ posts, token }) => {
			const dialog = page.locator('#nldesign-apply-dialog-overlay')
			await expect(dialog).toBeVisible({ timeout: 15_000 })
			await expect(dialog).toContainText(PROBE_TOKEN)
			await expect(dialog.locator('#nldesign-apply-theming')).toHaveCount(0)
			await expect(
				dialog.locator('.thematiq-admin-dialog__subtitle', {
					hasText: 'Nextcloud theme',
				}),
			).toHaveCount(0)
			await dialog.locator('.nldesign-dialog-confirm').click()
			await expect
				.poll(() => getTokenSet(page, token), { timeout: 15_000 })
				.toBe(SET)
			await page.waitForTimeout(2_000)
			await expect(
				page.locator('#nldesign-theming-dialog-overlay'),
			).toHaveCount(0)
			expect(posts).toEqual([])
		})
	})

	// @e2e theming-sync-dialog::switching-sets-with-token-changes
	test('with token changes, the sync is a ticked section and one confirm sends it', async ({
		page,
	}) => {
		await chooseSet(page, DIFFERENT, true, async ({ posts, token }) => {
			const dialog = page.locator('#nldesign-apply-dialog-overlay')
			await expect(dialog).toBeVisible({ timeout: 15_000 })
			await expect(dialog).toContainText(PROBE_TOKEN)
			const check = dialog.locator('#nldesign-apply-theming-check')
			await expect(check).toBeChecked()
			await expect(dialog.locator('#nldesign-apply-theming')).toContainText(
				'Also update the Nextcloud theme',
			)
			const rows = dialog.locator(
				'.thematiq-admin-dialog__subtitle ~ table tbody tr',
			)
			for (const label of ['Primary color', 'Background color', 'Logo']) {
				await expect(rows.filter({ hasText: label }).first()).toBeVisible()
			}
			await dialog.locator('.nldesign-dialog-confirm').click()
			await expect.poll(() => posts.length, { timeout: 15_000 }).toBe(1)
			const sent = new URLSearchParams(posts[0])
			expect(sent.get('primary_color')).toBe(SET_THEMING.primary_color)
			expect(sent.get('background_color')).toBe(SET_THEMING.background_color)
			expect(sent.get('logo')).toBe(SET_THEMING.logo)
			expect(await getTokenSet(page, token)).toBe(SET)
			await page.waitForTimeout(2_000)
			// One confirm: no second, standalone theming dialog follows.
			await expect(
				page.locator('#nldesign-theming-dialog-overlay'),
			).toHaveCount(0)
			expect(posts).toHaveLength(1)
		})
	})

	// @e2e theming-sync-dialog::admin-unticks-the-section
	test('unticking the section applies the set and leaves core theming alone', async ({
		page,
	}) => {
		await chooseSet(page, DIFFERENT, true, async ({ posts, token }) => {
			const dialog = page.locator('#nldesign-apply-dialog-overlay')
			await expect(dialog).toBeVisible({ timeout: 15_000 })
			const check = dialog.locator('#nldesign-apply-theming-check')
			await expect(check).toBeChecked()
			await check.uncheck()
			await dialog.locator('.nldesign-dialog-confirm').click()
			await expect
				.poll(() => getTokenSet(page, token), { timeout: 15_000 })
				.toBe(SET)
			await page.waitForTimeout(2_000)
			await expect(
				page.locator('#nldesign-theming-dialog-overlay'),
			).toHaveCount(0)
			expect(posts).toEqual([])
		})
	})
	// @e2e token-set-apply-dialog::admin-checks-a-row
	// @e2e token-set-apply-dialog::admin-unchecks-a-row-live-preview-in-dialog
	test('a checked row previews its value inline on the page, unchecking reverts it', async ({
		page,
	}) => {
		await chooseSet(page, MATCHING, true, async ({ writes }) => {
			const dialog = page.locator('#nldesign-apply-dialog-overlay')
			await expect(dialog).toBeVisible({ timeout: 15_000 })
			const row = dialog.locator(
				`.nldesign-apply-check[data-token="${PROBE_TOKEN}"]`,
			)
			const inline = () =>
				page.evaluate(
					(name) =>
						document.documentElement.style.getPropertyValue(name).trim(),
					PROBE_TOKEN,
				)
			const computed = () =>
				page.evaluate(
					(name) =>
						getComputedStyle(document.documentElement)
							.getPropertyValue(name)
							.trim(),
					PROBE_TOKEN,
				)
			await expect(row).toBeChecked()
			await expect.poll(inline).toBe('#123123')
			expect(await computed()).toBe('#123123')
			// The preview is inline only: nothing is written to the overrides.
			expect(writes).toEqual([])

			await row.uncheck()
			await expect.poll(inline).toBe('')
			expect(await computed()).toBe('')
			await row.check()
			await expect.poll(inline).toBe('#123123')
			expect(writes).toEqual([])
			await dialog.locator('.nldesign-dialog-cancel').click()
			await expect(dialog).toHaveCount(0)
		})
	})

	// @e2e token-set-apply-dialog::module-absent
	test('without the layer swap module the set is saved and the page asks for a reload', async ({
		page,
	}) => {
		await chooseSet(
			page,
			MATCHING,
			true,
			async ({ writes, token }) => {
				expect(
					await page.evaluate(() => 'NldesignLayerSwap' in window),
				).toBe(false)
				const dialog = page.locator('#nldesign-apply-dialog-overlay')
				await expect(dialog).toBeVisible({ timeout: 15_000 })
				await page.evaluate(() => {
					const w = window as any
					w.__toasts = []
					const original = w.OCP.Toast.message.bind(w.OCP.Toast)
					w.OCP.Toast.message = (text: string, ...rest: unknown[]) => {
						w.__toasts.push(text)
						return original(text, ...rest)
					}
				})
				await dialog.locator('.nldesign-dialog-confirm').click()
				await expect
					.poll(() => getTokenSet(page, token), { timeout: 15_000 })
					.toBe(SET)
				await expect.poll(() => writes.length).toBeGreaterThan(0)
				expect(writes.join('\n')).toContain(PROBE_TOKEN)
				await expect
					.poll(() => page.evaluate(() => (window as any).__toasts), {
						timeout: 15_000,
					})
					.toEqual([
						expect.stringContaining('Reload the page to see changes.'),
					])
			},
			{ withoutLayerSwap: true },
		)
	})

	// @e2e theming-sync-dialog::no-token-changes
	test('with no token changes the standalone sync dialog is the only dialog', async ({
		page,
	}) => {
		await chooseSet(page, DIFFERENT, false, async ({ posts }) => {
			const sync = page.locator('#nldesign-theming-dialog-overlay')
			await expect(sync).toBeVisible({ timeout: 15_000 })
			await expect(page.locator('#nldesign-apply-dialog-overlay')).toHaveCount(
				0,
			)
			await expect(sync).toContainText(SET_THEMING.primary_color)
			await sync.locator('.nldesign-dialog-cancel').click()
			await expect(sync).toHaveCount(0)
			expect(posts).toEqual([])
		})
	})
})
