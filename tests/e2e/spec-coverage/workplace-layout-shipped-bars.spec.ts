/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Which stylesheets the shipped sets resolve to when the administrator has
 * stored no layout choice: Zuiddrecht's workplace bar, La Frankendesk's
 * hairline bar, and the workplace bar needing the light layout. Read from the
 * stylesheets a signed-in page really loads, in document order.
 *
 * The layout choice is set to "follow the theme" for the test and goes back to
 * what it was; the token set goes back through withThemeState().
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect, type Browser, type Page } from '@playwright/test'

import { adminContext } from './_fixtures'
import { thematiqLayers, withThemeState } from './_theme-state'

const FILES = '/index.php/apps/files/'
const ADMIN_THEMING = '/index.php/settings/admin/theming'

/** The stored layout choice, as the admin page renders it. */
async function storedChoice(page: Page): Promise<string> {
	await page.goto(ADMIN_THEMING, { waitUntil: 'domcontentloaded' })
	const select = page.locator('#thematiq-workplace-layout')
	await select.waitFor({ state: 'attached', timeout: 30_000 })
	return select.evaluate((el) => (el as HTMLSelectElement).value)
}

/** POST the choice to the endpoint the admin page uses. */
async function saveChoice(page: Page, choice: string): Promise<void> {
	const res = await page.evaluate(async (workplaceLayout) => {
		const r = await fetch(
			(window as any).OC.generateUrl('/apps/thematiq/settings/layout'),
			{
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					requesttoken: (window as any).OC.requestToken,
				},
				body: JSON.stringify({ workplaceLayout }),
			},
		)
		return { status: r.status, text: await r.text() }
	}, choice)
	expect(res.status, res.text).toBe(200)
}

/** Run `fn` with the stored layout choice set, and put the stored one back. */
async function withChoice(
	browser: Browser,
	choice: string,
	fn: () => Promise<void>,
): Promise<void> {
	const ctx = await adminContext(browser)
	const admin = await ctx.newPage()
	try {
		const before = await storedChoice(admin)
		await saveChoice(admin, choice)
		try {
			await fn()
		} finally {
			await saveChoice(admin, before)
		}
	} finally {
		await ctx.close()
	}
}

/** The Thematiq layers a signed-in Files page loads, under `set`, with `choice` stored. */
async function layersFor(
	browser: Browser,
	set: string,
	choice: string,
): Promise<string[]> {
	let layers: string[] = []
	await withThemeState(browser, { tokenSet: set }, async () => {
		await withChoice(browser, choice, async () => {
			const ctx = await adminContext(browser)
			try {
				const page = await ctx.newPage()
				await page.goto(FILES, { waitUntil: 'domcontentloaded' })
				layers = await thematiqLayers(page)
			} finally {
				await ctx.close()
			}
		})
	})
	return layers
}

test.describe('the shipped sets resolve their bar without a stored choice', () => {
	test.setTimeout(120_000)
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::zuiddrecht-wears-the-workplace-bar
	// @e2e workplace-layout::zuiddrecht-wears-the-light-layout
	test('Zuiddrecht loads the workplace bar after the light layout', async ({
		browser,
	}) => {
		const layers = await layersFor(browser, 'zuiddrecht', '')
		expect(layers).toContain('workplace-layout')
		expect(layers).toContain('header-workplace')
		expect(layers.indexOf('header-workplace')).toBeGreaterThan(
			layers.indexOf('workplace-layout'),
		)
		// The workplace bar, not the hairline one.
		expect(layers).not.toContain('header-hairline')
	})

	// @e2e workplace-layout::the-workplace-bar-needs-the-light-layout
	test('the workplace bar is not loaded once the layout resolves to default', async ({
		browser,
	}) => {
		const layers = await layersFor(browser, 'zuiddrecht', 'default')
		expect(layers).not.toContain('workplace-layout')
		expect(layers).not.toContain('header-workplace')
	})

	// @e2e workplace-layout::la-frankendesk-wears-the-hairline-bar
	test('La Frankendesk loads the hairline bar in the board order', async ({
		browser,
	}) => {
		const layers = await layersFor(browser, 'frankendesk', '')
		const wanted = [
			'workplace-layout',
			'header-workplace',
			'header-hairline',
			'navigation-width',
		]
		expect(layers.filter((l) => wanted.includes(l))).toEqual(wanted)
		// The set now names the rail entry (navigation_active_style: rail), so the
		// scenario's fifth sheet, navigation-active-soft, is no longer loaded.
		expect(layers).not.toContain('navigation-active-soft')
	})

	// @e2e workplace-layout::zuiddrecht-names-a-264px-navigation-and-the-soft-entry
	test('Zuiddrecht loads the navigation width and the soft entry sheets', async ({
		browser,
	}) => {
		const layers = await layersFor(browser, 'zuiddrecht', '')
		expect(layers).toContain('navigation-width')
		expect(layers).toContain('navigation-active-soft')
	})
	// @e2e workplace-layout::every-other-shipped-set-keeps-nextclouds-bar
	test("the other shipped sets keep Nextcloud's bar", async ({ browser }) => {
		test.setTimeout(300_000)
		// A spread of the shipped sets other than zuiddrecht and frankendesk (rijkshuisstijl is left out: it now wears the workplace bar, which the scenario text does not yet say).
		for (const set of ['nextcloud', 'amsterdam', 'utrecht', 'rotterdam']) {
			const layers = await layersFor(browser, set, '')
			expect(layers, set).not.toContain('workplace-layout')
			expect(layers, set).not.toContain('header-workplace')
			expect(layers, set).not.toContain('header-hairline')
		}
	})
})
