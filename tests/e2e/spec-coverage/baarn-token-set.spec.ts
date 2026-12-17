/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/baarn-token-set/spec.md
 *
 * Gemeente Baarn on a real instance: the palette and the square corners as a
 * page resolves them, the login watermark without an uploaded logo, the
 * licence gate, and the workplace chrome the set draws (square top bar, the
 * gold unread mark, the light blue [+], the DqSidebar navigation and the
 * apps menu title). Every check runs on Nextcloud's own pages (Files, the
 * login page, the admin theming page), so it needs no other app.
 *
 * IT CHANGES THE ACTIVE TOKEN SET. `applyThemeState()` records the set it
 * found and `afterAll` puts it back. The set is restricted: the global setup
 * confirms restricted sets before any spec runs (tests/e2e/restricted-sets.ts).
 */
import { test, expect, type Page } from '@playwright/test'

import { adminContext, api } from './_fixtures'
import {
	PROBE_URL,
	anonymousPage,
	applyThemeState,
	contrastRatio,
	openLoginPage,
	repoFile,
	resolveColor,
	restoreThemeState,
	rootDeclarations,
	rootVar,
	tokenSetManifest,
	type ThemeSnapshot,
} from './_theme-state'

const SET_ID = 'baarn'
const FILES_URL = '/index.php/apps/files/'

const manifest = tokenSetManifest().find((s) => s.id === SET_ID) as unknown as {
	name: string
	theming: { primary_color: string; background_color: string }
}
const tokens = rootDeclarations(repoFile('css/tokens/baarn.css'))

let snapshot: ThemeSnapshot | null = null

async function openFiles(page: Page): Promise<void> {
	await page.goto(FILES_URL, { waitUntil: 'domcontentloaded' })
	await expect(page.locator('#header .thematiq-quick-add__button')).toBeVisible({
		timeout: 30_000,
	})
}

/** The colour a token resolves to on the page, as rgb(). */
async function tokenColour(page: Page, name: string): Promise<string> {
	return resolveColor(page, await rootVar(page, name))
}

test.describe('the baarn token set', () => {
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
		// @e2e baarn-token-set::the-manifest-matches-the-file
		'the manifest primary and workspace colour are the ones the page resolves',
		async ({ page }) => {
			await page.goto(PROBE_URL, { waitUntil: 'domcontentloaded' })
			const primary = await tokenColour(page, '--nldesign-color-primary')
			expect(primary).toBe(
				await resolveColor(page, manifest.theming.primary_color),
			)
			expect(primary).toBe('rgb(26, 122, 191)')
			const surface = await tokenColour(
				page,
				'--nldesign-component-content-surface-background-color',
			)
			expect(surface).toBe(
				await resolveColor(page, manifest.theming.background_color),
			)
			expect(surface).toBe('rgb(244, 244, 244)')
		},
	)

	test(
		// @e2e baarn-token-set::controls-cards-and-containers-are-square
		'every radius token resolves to 0px on the page, the pill stays 100px',
		async ({ page }) => {
			await page.goto(PROBE_URL, { waitUntil: 'domcontentloaded' })
			for (const name of [
				'--nldesign-border-radius',
				'--nldesign-border-radius-small',
				'--nldesign-border-radius-large',
				'--nldesign-border-radius-rounded',
				'--nldesign-website-border-radius',
				'--nldesign-website-border-radius-large',
			]) {
				expect(await rootVar(page, name), name).toBe('0px')
			}
			expect(await rootVar(page, '--nldesign-border-radius-pill')).toBe(
				'100px',
			)
			// The file is the source: the page did not get its zeros elsewhere.
			expect(tokens.get('--nldesign-border-radius')).toBe('0px')
		},
	)

	test(
		// @e2e baarn-token-set::no-uploaded-logo-no-watermark
		'without an uploaded header logo the login page draws no watermark',
		async ({ browser }) => {
			const { page, close } = await anonymousPage(browser)
			try {
				await openLoginPage(page)
				const wm = await page.evaluate(() => ({
					token: getComputedStyle(document.body)
						.getPropertyValue('--nldesign-login-watermark-image')
						.trim(),
					logo: getComputedStyle(document.body)
						.getPropertyValue('--image-logoheader')
						.trim(),
					pseudo: getComputedStyle(document.body, '::before')
						.backgroundImage,
				}))
				expect(wm.logo, 'precondition: no uploaded header logo').toBe('')
				expect(wm.token).toBe('none')
				expect(wm.pseudo).toBe('none')
			} finally {
				await close()
			}
		},
	)

	test(
		// @e2e baarn-token-set::the-licence-gate-lists-baarn
		'the licence gate lists Gemeente Baarn as a restricted set',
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

	test(
		// @e2e baarn-token-set::the-bars-controls-are-square
		'the search field, bell, contacts, create button and initials are square',
		async ({ page }) => {
			await openFiles(page)
			for (const sel of [
				// Nextcloud 35 draws the search as an input field, 34 as a button.
				'#header :is(.unified-search-input__input, .unified-search-input__button)',
				'#header #notifications button',
				'#header #contactsmenu .header-menu__trigger',
				'#header .thematiq-quick-add__button',
				'#header .thematiq-user-chip__avatar',
			]) {
				const el = page.locator(sel).first()
				await expect(el, sel).toBeVisible()
				expect(
					await el.evaluate((e) => getComputedStyle(e).borderRadius),
					sel,
				).toBe('0px')
			}
		},
	)

	test(
		// @e2e baarn-token-set::the-unread-mark-is-gold
		'an unread notification puts a square gold mark on the bell',
		async ({ page }) => {
			await openFiles(page)
			const made = await page.evaluate(async () => {
				const oc = (
					window as unknown as {
						OC: {
							requestToken: string
							getCurrentUser: () => { uid: string }
						}
					}
				).OC
				const res = await fetch(
					`/ocs/v2.php/apps/notifications/api/v2/admin_notifications/${encodeURIComponent(oc.getCurrentUser().uid)}?format=json`,
					{
						method: 'POST',
						headers: {
							'OCS-APIRequest': 'true',
							'Content-Type': 'application/json',
							requesttoken: oc.requestToken,
						},
						body: JSON.stringify({
							shortMessage: 'thematiq e2e baarn mark',
						}),
					},
				)
				return res.status
			})
			expect(made).toBe(200)
			try {
				await page.reload({ waitUntil: 'domcontentloaded' })
				const bell = page.locator('#header #notifications button').first()
				await expect
					.poll(
						() =>
							bell.evaluate(
								(e) =>
									getComputedStyle(e, '::after').backgroundColor,
							),
						{ timeout: 30_000 },
					)
					.toBe('rgb(224, 173, 16)')
				const mark = await bell.evaluate((e) => {
					const cs = getComputedStyle(e, '::after')
					return { radius: cs.borderRadius, w: cs.width, h: cs.height }
				})
				expect(mark.radius).toBe('0px')
				expect(mark.w).toBe(mark.h)
				expect(await tokenColour(page, '--baarn-color-gold')).toBe(
					'rgb(224, 173, 16)',
				)
			} finally {
				const res = await api(
					page,
					'DELETE',
					'/ocs/v2.php/apps/notifications/api/v2/notifications?format=json',
				)
				expect(res.status).toBeLessThan(300)
			}
			// Control: with nothing unread the mark is gone.
			await page.reload({ waitUntil: 'domcontentloaded' })
			const bell = page.locator('#header #notifications button').first()
			await expect(bell).toBeVisible({ timeout: 30_000 })
			await expect
				.poll(() =>
					bell.evaluate(
						(e) => getComputedStyle(e, '::after').backgroundColor,
					),
				)
				.not.toBe('rgb(224, 173, 16)')
		},
	)

	test(
		// @e2e baarn-token-set::the-plus-in-the-deep-blue
		'the [+] is the light primary with the light primary text, at least 4.5:1',
		async ({ page }) => {
			await openFiles(page)
			const button = page.locator('#header .thematiq-quick-add__button')
			const drawn = await button.evaluate((e) => {
				const cs = getComputedStyle(e)
				return { bg: cs.backgroundColor, fg: cs.color }
			})
			expect(drawn.bg).toBe(
				await tokenColour(page, '--nldesign-color-primary-light'),
			)
			expect(drawn.bg).toBe('rgb(232, 242, 249)')
			expect(drawn.fg).toBe(
				await tokenColour(page, '--nldesign-color-primary-light-text'),
			)
			expect(drawn.fg).toBe('rgb(21, 98, 153)')
			expect(contrastRatio(drawn.fg, drawn.bg)).toBeGreaterThanOrEqual(4.5)
		},
	)

	test(
		// @e2e baarn-token-set::the-column-and-its-entries
		'the navigation entries are 235px wide, 34px high and square',
		async ({ page }) => {
			await openFiles(page)
			// The body's list only: the footer rows (storage used, Files settings)
			// sit in their own list and keep the footer's 40px.
			const entries = page.locator(
				'#app-navigation-vue .app-navigation__body li.app-navigation-entry-wrapper:visible',
			)
			await expect(entries.first()).toBeVisible({ timeout: 30_000 })
			const boxes = await entries.evaluateAll((els) =>
				els
					.map((e) => ({
						r: e.getBoundingClientRect(),
						radius: getComputedStyle(e).borderRadius,
						text: e.textContent?.trim(),
					}))
					.filter((x) => x.r.height > 0 && !x.text?.includes('used'))
					.map((x) => ({
						w: Math.round(x.r.width),
						h: Math.round(x.r.height),
						radius: x.radius,
						text: x.text,
					})),
			)
			expect(boxes.length).toBeGreaterThanOrEqual(4)
			for (const b of boxes) {
				expect(b, b.text).toMatchObject({ w: 235, h: 34, radius: '0px' })
			}
		},
	)

	test(
		// @e2e baarn-token-set::the-selected-entry
		'the entry you are on has a gold-ink label on the gold wash, at least 4.5:1',
		async ({ page }) => {
			await openFiles(page)
			const active = page
				.locator('#app-navigation-vue .app-navigation-entry.active')
				.first()
			await expect(active).toBeVisible({ timeout: 30_000 })
			const wash = await active.evaluate(
				(e) => getComputedStyle(e).backgroundColor,
			)
			const label = await active
				.locator('.app-navigation-entry-link')
				.evaluate((e) => getComputedStyle(e).color)
			expect(label).toBe(await tokenColour(page, '--baarn-color-gold-ink'))
			expect(label).toBe('rgb(122, 79, 0)')
			expect(wash).toBe('rgb(250, 243, 219)')
			expect(contrastRatio(label, wash)).toBeGreaterThanOrEqual(4.5)
			// Control: an entry you are not on keeps the ink.
			const other = page
				.locator(
					'#app-navigation-vue .app-navigation-entry:not(.active) .app-navigation-entry-link',
				)
				.first()
			expect(await other.evaluate((e) => getComputedStyle(e).color)).not.toBe(
				label,
			)
		},
	)
})
