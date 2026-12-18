/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * What the light layout links per page, in the browser: a Files page links
 * none of the per-app `workplace-apps/` sheets, and the default layout loads
 * `js/workplace-apps.js` on no page at all. Each test first proves the
 * control (the light layout does load the page's own layout sheet / script),
 * so a page that never links anything cannot pass.
 *
 * The token set goes back through withThemeState(), the layout choice
 * through the value the admin page showed before the test.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect, type Browser, type Page } from '@playwright/test'

import { adminContext } from './_fixtures'
import { withThemeState } from './_theme-state'

const FILES = '/index.php/apps/files/'
const ADMIN_THEMING = '/index.php/settings/admin/theming'

async function storedChoice(page: Page): Promise<string> {
	await page.goto(ADMIN_THEMING, { waitUntil: 'domcontentloaded' })
	const select = page.locator('#thematiq-workplace-layout')
	await select.waitFor({ state: 'attached', timeout: 30_000 })
	return select.evaluate((el) => (el as HTMLSelectElement).value)
}

async function saveChoice(page: Page, workplaceLayout: string): Promise<void> {
	const res = await page.evaluate(async (choice) => {
		const r = await fetch(
			(window as any).OC.generateUrl('/apps/thematiq/settings/layout'),
			{
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					requesttoken: (window as any).OC.requestToken,
				},
				body: JSON.stringify({ workplaceLayout: choice }),
			},
		)
		return { status: r.status, text: await r.text() }
	}, workplaceLayout)
	expect(res.status, res.text).toBe(200)
}

/** Run `fn` on a logged-in page with the layout choice set, then put the stored choice back. */
async function withChoice(
	browser: Browser,
	choice: string,
	fn: (page: Page) => Promise<void>,
): Promise<void> {
	const ctx = await adminContext(browser)
	const page = await ctx.newPage()
	try {
		const before = await storedChoice(page)
		await saveChoice(page, choice)
		try {
			await fn(page)
		} finally {
			await saveChoice(page, before)
		}
	} finally {
		await ctx.close()
	}
}

const stylesheets = (page: Page): Promise<string[]> =>
	page.evaluate(() =>
		[...document.querySelectorAll('link[rel="stylesheet"]')].map(
			(l) => (l as HTMLLinkElement).href,
		),
	)

const scripts = (page: Page): Promise<string[]> =>
	page.evaluate(() =>
		[...document.scripts].map((s) => s.src).filter((s) => s !== ''),
	)

test.describe('the light layout and the per-app sheets', () => {
	test.setTimeout(120_000)
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::another-app-loads-none
	test('a Files page under the light layout links no workplace-apps sheet', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await withChoice(browser, 'light', async (page) => {
				await page.goto(FILES, { waitUntil: 'domcontentloaded' })
				const sheets = await stylesheets(page)
				expect(
					sheets.some((s) => s.includes('/css/workplace-layout.css')),
					'control: the light layout sheet is linked',
				).toBe(true)
				expect(
					sheets.filter((s) => s.includes('/css/workplace-apps/')),
				).toEqual([])
			})
		})
	})

	// @e2e workplace-layout::without-the-light-layout
	test('the default layout loads js/workplace-apps.js on no page', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await withChoice(browser, 'light', async (page) => {
				await page.goto(FILES, { waitUntil: 'domcontentloaded' })
				expect(
					(await scripts(page)).some((s) => s.includes('workplace-apps')),
					'control: the light layout loads the script',
				).toBe(true)
			})
			await withChoice(browser, 'default', async (page) => {
				await page.goto(FILES, { waitUntil: 'domcontentloaded' })
				expect(
					(await scripts(page)).filter((s) =>
						s.includes('workplace-apps'),
					),
				).toEqual([])
			})
		})
	})
})
