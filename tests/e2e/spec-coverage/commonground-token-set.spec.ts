/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/commonground-token-set/spec.md
 *
 * Common Ground on a real instance: the palette as a page resolves it, the
 * navy bar with the seam along its top, the selected entry on the rail, the
 * Nunito Sans faces and the licence gate. Every check runs on Nextcloud's own
 * pages (Files, the admin theming page), so it needs no other app.
 *
 * The unit spec (tests/vitest/commongroundTokenSet.spec.js) resolves the
 * shipped files and computes every pair, light and dark. This one asks the
 * browser, so it also catches a layer the server does not emit or a rule a
 * later layer beats.
 *
 * IT CHANGES THE ACTIVE TOKEN SET. `applyThemeState()` records the set it
 * found and `afterAll` puts it back. The set is restricted: the global setup
 * confirms restricted sets before any spec runs (tests/e2e/restricted-sets.ts).
 */
import { test, expect, type Page } from '@playwright/test'

import { adminContext } from './_fixtures'
import {
	PROBE_URL,
	applyThemeState,
	contrastRatio,
	repoFile,
	resolveColor,
	restoreThemeState,
	rootDeclarations,
	rootVar,
	tokenSetManifest,
	type ThemeSnapshot,
} from './_theme-state'

const SET_ID = 'commonground'
const FILES_URL = '/index.php/apps/files/'
const NAVY = 'rgb(20, 52, 98)'
const WHITE = 'rgb(255, 255, 255)'

const manifest = tokenSetManifest().find((s) => s.id === SET_ID) as unknown as {
	name: string
	theming: { primary_color: string; background_color: string }
}
const tokens = rootDeclarations(repoFile('css/tokens/commonground.css'))

let snapshot: ThemeSnapshot | null = null

async function openFiles(page: Page): Promise<void> {
	await page.goto(FILES_URL, { waitUntil: 'domcontentloaded' })
	await expect(page.locator('#header')).toBeVisible({ timeout: 30_000 })
}

/** The colour a token resolves to on the page, as rgb(). */
async function tokenColour(page: Page, name: string): Promise<string> {
	return resolveColor(page, await rootVar(page, name))
}

test.describe('the commonground token set', () => {
	test.setTimeout(120_000)

	test.beforeAll(async ({ browser }) => {
		const context = await adminContext(browser)
		const page = await context.newPage()
		await page.goto(PROBE_URL, { waitUntil: 'domcontentloaded' })
		snapshot = await applyThemeState(page, { tokenSet: SET_ID })
		await context.close()
	})

	test.afterAll(async ({ browser }) => {
		if (snapshot === null) return
		const context = await adminContext(browser)
		const page = await context.newPage()
		await page.goto(PROBE_URL, { waitUntil: 'domcontentloaded' })
		await restoreThemeState(page, snapshot)
		await context.close()
	})

	test(
		// @e2e commonground-token-set::the-manifest-matches-the-file
		'the manifest primary and workspace colour are the ones the page resolves',
		async ({ page }) => {
			await page.goto(PROBE_URL, { waitUntil: 'domcontentloaded' })
			const primary = await tokenColour(page, '--nldesign-color-primary')
			expect(primary).toBe(
				await resolveColor(page, manifest.theming.primary_color),
			)
			expect(primary).toBe(NAVY)
			const surface = await tokenColour(
				page,
				'--nldesign-component-content-surface-background-color',
			)
			expect(surface).toBe(
				await resolveColor(page, manifest.theming.background_color),
			)
			expect(surface).toBe('rgb(245, 247, 250)')
			// The file is the source: the page did not get its navy elsewhere.
			expect(tokens.get('--nldesign-color-primary')).toBe('#143462')
		},
	)

	test(
		// @e2e commonground-token-set::the-seam-on-the-page
		'the bar is navy with white on it, the seam yellow then cyan along its top',
		async ({ page }) => {
			await openFiles(page)
			const bar = await page.locator('#header').evaluate((e) => {
				const cs = getComputedStyle(e)
				const seam = getComputedStyle(e, '::after')
				return {
					bg: cs.backgroundColor,
					seamImage: seam.backgroundImage,
					seamTop: seam.top,
					seamHeight: seam.height,
				}
			})
			const text = await tokenColour(page, '--nldesign-color-header-text')
			expect(bar.bg).toBe(NAVY)
			expect(text).toBe(WHITE)
			expect(contrastRatio(text, bar.bg)).toBeGreaterThanOrEqual(4.5)
			expect(bar.seamImage).toContain('rgb(246, 173, 0)')
			expect(bar.seamImage).toContain('rgb(0, 161, 229)')
			expect(bar.seamImage.indexOf('rgb(246, 173, 0)')).toBeLessThan(
				bar.seamImage.indexOf('rgb(0, 161, 229)'),
			)
			expect(bar.seamTop).toBe('0px')
			expect(bar.seamHeight).toBe('4px')
		},
	)

	test(
		// @e2e commonground-token-set::the-selected-entry-on-the-page
		'the entry you are on carries the navy label on the light blue, at least 4.5:1',
		async ({ page }) => {
			await openFiles(page)
			const active = page
				.locator('#app-navigation-vue .app-navigation-entry.active')
				.first()
			await expect(active).toBeVisible({ timeout: 30_000 })
			const drawn = await active.evaluate((e) => ({
				bg: getComputedStyle(e).backgroundColor,
				rail: getComputedStyle(e).boxShadow,
			}))
			const label = await active
				.locator('.app-navigation-entry-link')
				.evaluate((e) => getComputedStyle(e).color)
			expect(drawn.bg).toBe('rgb(235, 248, 253)')
			expect(drawn.rail).toContain(NAVY)
			expect(label).toBe(NAVY)
			expect(contrastRatio(label, drawn.bg)).toBeGreaterThanOrEqual(4.5)
		},
	)

	test(
		// @e2e commonground-token-set::the-weights-are-served
		'Nunito Sans is the page font and its four weights load from the app',
		async ({ page }) => {
			await openFiles(page)
			const loaded = await page.evaluate(async () => {
				await document.fonts.ready
				return Promise.all(
					[400, 600, 700, 800].map((w) =>
						document.fonts
							.load(`${w} 16px "Nunito Sans"`)
							.then((faces) => faces.length),
					),
				)
			})
			expect(loaded).toEqual([1, 1, 1, 1])
			expect(
				await page.evaluate(
					() => getComputedStyle(document.body).fontFamily,
				),
			).toMatch(/^"?Nunito Sans"?,/)
		},
	)

	test(
		// @e2e commonground-token-set::the-licence-gate-lists-common-ground
		'the licence gate lists Common Ground as a restricted set',
		async ({ page }) => {
			await page.goto('/settings/admin/theming#general', {
				waitUntil: 'domcontentloaded',
			})
			const row = page.locator('details.nldesign-set-licence', {
				has: page.locator('.nldesign-set-licence-name', {
					hasText: manifest.name,
				}),
			})
			await expect(row).toHaveCount(1, { timeout: 30_000 })
		},
	)
})
