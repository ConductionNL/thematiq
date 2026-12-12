/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The KVK set's sidebar, headings and corners as a real page draws them, with
 * another set as the control (token-sets).
 *
 *   @e2e token-sets::the-selected-entry-has-a-straight-primary-line
 *   @e2e token-sets::the-create-button-wears-the-action-colour
 *   @e2e token-sets::unlabelled-by-default
 *   @e2e token-sets::headings-read-the-sets-heading-tokens
 *   @e2e token-sets::ciutadella-has-a-fallback
 *   @e2e token-sets::other-sets-keep-their-corners
 *
 * Every check reads computed styles on Files or OpenRegister's dashboard (the
 * only app with a navigation create button the stack always has).
 *
 * IT CHANGES THE ACTIVE TOKEN SET. Each test records the set it found and puts
 * it back in `finally`.
 */
import { test, expect, type Page } from '@playwright/test'

import { adminContext } from './_fixtures'
import {
	PROBE_URL,
	applyThemeState,
	bodyVar,
	resolveColor,
	restoreThemeState,
	rootVar,
} from './_theme-state'

const FILES_URL = '/index.php/apps/files/'
const OPENREGISTER_URL = '/index.php/apps/openregister/'

/**
 * Run `body` with `set` active on a page of its own, then restore the set.
 *
 * @param page The page.
 * @param set The token set id.
 * @param body The checks.
 */
async function withSet(
	page: Page,
	set: string,
	body: () => Promise<void>,
): Promise<void> {
	await page.goto(PROBE_URL, { waitUntil: 'domcontentloaded' })
	const snapshot = await applyThemeState(page, { tokenSet: set })
	try {
		await body()
	} finally {
		await page.goto(PROBE_URL, { waitUntil: 'domcontentloaded' })
		await restoreThemeState(page, snapshot)
	}
}

/** Open Files and wait for its selected navigation entry. */
async function openFiles(page: Page): Promise<void> {
	await page.goto(FILES_URL, { waitUntil: 'domcontentloaded' })
	await expect(page.locator('.app-navigation-entry.active').first()).toBeVisible({
		timeout: 30_000,
	})
}

/** The selected entry's background, leading line and the ::before bar's display. */
async function selectedEntry(
	page: Page,
): Promise<{ bg: string; shadow: string; before: string }> {
	return page
		.locator('.app-navigation-entry.active')
		.first()
		.evaluate((el) => {
			const style = getComputedStyle(el)
			const before = getComputedStyle(el, '::before')
			return {
				bg: style.backgroundColor,
				shadow: style.boxShadow,
				before:
					before.content === 'none'
					|| before.display === 'none'
					|| before.width === '0px'
						? 'hidden'
						: 'drawn',
			}
		})
}

/** The quick add button in the top bar. */
const quickAdd = (page: Page) =>
	page.locator('#header .thematiq-quick-add__button').first()

test.describe('the kvk set: sidebar, headings and corners', () => {
	test.setTimeout(150_000)

	test('the selected navigation entry wears the primary tint and a straight 3px primary line; another set does not', async ({
		browser,
	}) => {
		const context = await adminContext(browser)
		const page = await context.newPage()
		try {
			await withSet(page, 'kvk', async () => {
				await openFiles(page)
				const entry = await selectedEntry(page)
				expect(entry.bg).toBe(
					await resolveColor(page, 'var(--nldesign-color-primary-light)'),
				)
				const primary = await resolveColor(
					page,
					'var(--nldesign-color-primary)',
				)
				expect(entry.shadow).toBe(`${primary} 3px 0px 0px 0px inset`)
				expect(entry.before).toBe('hidden')
			})
			// CONTROL: another set draws no inset line on the selected entry.
			await withSet(page, 'zuiddrecht', async () => {
				await openFiles(page)
				expect((await selectedEntry(page)).shadow).not.toContain(
					'3px 0px 0px 0px inset',
				)
			})
		} finally {
			await context.close()
		}
	})

	test("the navigation create button is 42px high in the set's action colour", async ({
		browser,
	}) => {
		const context = await adminContext(browser)
		const page = await context.newPage()
		try {
			await withSet(page, 'kvk', async () => {
				await page.goto(OPENREGISTER_URL, { waitUntil: 'domcontentloaded' })
				const button = page
					.locator('.app-navigation-new .button-vue')
					.first()
				await expect(button).toBeVisible({ timeout: 30_000 })
				const drawn = await button.evaluate((el) => ({
					bg: getComputedStyle(el).backgroundColor,
					height: el.getBoundingClientRect().height,
				}))
				const action = await resolveColor(
					page,
					'var(--nldesign-color-action)',
				)
				expect(drawn.bg).toBe(action)
				expect(drawn.height).toBe(42)
				// The action colour is the set's own, not Nextcloud's primary.
				expect(action).not.toBe(
					await resolveColor(page, 'var(--color-primary-element)'),
				)
			})
		} finally {
			await context.close()
		}
	})

	test('without the labelled property the quick add button is the round, unlabelled "Quick add"; a set that asks gets a written one', async ({
		browser,
	}) => {
		const context = await adminContext(browser)
		const page = await context.newPage()
		try {
			await withSet(page, 'kvk', async () => {
				await openFiles(page)
				expect(
					await rootVar(page, '--thematiq-quick-add-labelled'),
				).not.toBe('1')
				await expect(quickAdd(page)).toHaveCount(1, { timeout: 30_000 })
				await expect(quickAdd(page)).toHaveAttribute(
					'aria-label',
					'Quick add',
				)
				await expect(
					page.locator('#header .thematiq-quick-add__label'),
				).toHaveCount(0)
			})
			// CONTROL: zuidwaard sets the property; its button is written and has no aria-label.
			await withSet(page, 'zuidwaard', async () => {
				await openFiles(page)
				expect(await rootVar(page, '--thematiq-quick-add-labelled')).toBe(
					'1',
				)
				await expect(
					page.locator('#header .thematiq-quick-add__label'),
				).toHaveCount(1, { timeout: 30_000 })
				await expect(
					page.locator('#header .thematiq-quick-add__label'),
				).not.toHaveText('')
				expect(await quickAdd(page).getAttribute('aria-label')).toBeNull()
			})
		} finally {
			await context.close()
		}
	})

	test("headings use the set's heading face, Ciutadella first with a shipped face after it", async ({
		browser,
	}) => {
		const context = await adminContext(browser)
		const page = await context.newPage()
		/** The font family a fresh h2 in the content area computes. */
		const headingFace = () =>
			page.evaluate(() => {
				const host =
					document.querySelector(
						'#app-content-vue, #app-content, #content-vue, #content',
					) ?? document.body
				const h2 = document.createElement('h2')
				h2.textContent = 'Kop'
				host.appendChild(h2)
				const face = getComputedStyle(h2).fontFamily
				h2.remove()
				return face
			})
		try {
			await withSet(page, 'kvk', async () => {
				await openFiles(page)
				const token = await rootVar(
					page,
					'--nldesign-component-heading-font-family',
				)
				const basis = await rootVar(page, '--kvk-basis-heading-font-family')
				expect(token.replace(/\s+/g, ' ')).toBe(basis.replace(/\s+/g, ' '))
				const faces = basis
					.split(',')
					.map((face) => face.trim().replace(/["']/g, ''))
				expect(faces[0]).toBe('Ciutadella')
				expect(faces.length).toBeGreaterThan(1)
				expect(faces[1]).toBe('Roboto')
				const face = (await headingFace())
					.split(',')
					.map((f) => f.trim().replace(/["']/g, ''))
				expect(face[0]).toBe('Ciutadella')
				expect(face).toContain('Roboto')
			})
			// CONTROL: another set's headings do not take Ciutadella.
			await withSet(page, 'zuiddrecht', async () => {
				await openFiles(page)
				expect(await headingFace()).not.toContain('Ciutadella')
			})
		} finally {
			await context.close()
		}
	})

	test('only the kvk set squares the KPI tiles, the detail header card and the content area', async ({
		browser,
	}) => {
		const context = await adminContext(browser)
		const page = await context.newPage()
		const corners = async () => ({
			kpi: await bodyVar(page, '--cn-kpi-radius'),
			header: await bodyVar(page, '--cn-detail-header-card-radius'),
			body: await bodyVar(page, '--body-container-radius'),
		})
		try {
			await withSet(page, 'kvk', async () => {
				await openFiles(page)
				expect(await corners()).toEqual({
					kpi: '0px',
					header: '0px',
					body: '0px',
				})
			})
			// CONTROL: zuidwaard's own override names none of these radii, so the
			// shared sheets must not square them for it.
			await withSet(page, 'zuidwaard', async () => {
				await openFiles(page)
				const other = await corners()
				expect(other.kpi, 'zuidwaard --cn-kpi-radius').not.toBe('0px')
				expect(
					other.header,
					'zuidwaard --cn-detail-header-card-radius',
				).not.toBe('0px')
				expect(other.body, 'zuidwaard --body-container-radius').not.toBe(
					'0px',
				)
			})
		} finally {
			await context.close()
		}
	})
})
