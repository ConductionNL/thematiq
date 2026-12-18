/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The workplace layout's stored choice and the `default` layout, in the
 * browser: the choice the settings endpoint stores, the administrator's
 * `default` switching the light layout off under Zuiddrecht, and the pages
 * that then load none of the light layout's stylesheet or login copy.
 *
 * The token set goes back through withThemeState(), the layout options
 * through the values the admin page showed before the test.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect, type Browser, type Page } from '@playwright/test'

import { adminContext } from './_fixtures'
import { anonymousPage, openLoginPage, withThemeState } from './_theme-state'

const FILES = '/index.php/apps/files/'
const ADMIN_THEMING = '/index.php/settings/admin/theming'
const LAYOUT_SHEET = '/css/workplace-layout.css'

/** The stored layout choice, as the admin page renders it. */
async function storedChoice(page: Page): Promise<string> {
	await page.goto(ADMIN_THEMING, { waitUntil: 'domcontentloaded' })
	const select = page.locator('#thematiq-workplace-layout')
	await select.waitFor({ state: 'attached', timeout: 30_000 })
	return select.evaluate((el) => (el as HTMLSelectElement).value)
}

/** POST the choice to the endpoint the admin page uses; returns the parsed answer. */
async function saveChoice(page: Page, choice: string): Promise<Record<string, any>> {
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
	return JSON.parse(res.text)
}

/** Run `fn` with the layout choice set, and put the stored one back. */
async function withChoice(
	browser: Browser,
	choice: string,
	fn: (answer: Record<string, any>) => Promise<void>,
): Promise<void> {
	const ctx = await adminContext(browser)
	const admin = await ctx.newPage()
	try {
		const before = await storedChoice(admin)
		const answer = await saveChoice(admin, choice)
		try {
			await fn(answer)
		} finally {
			await saveChoice(admin, before)
		}
	} finally {
		await ctx.close()
	}
}

/** Whether the page loaded the light layout's stylesheet. */
function loadsLayoutSheet(page: Page): Promise<boolean> {
	return page.evaluate(
		(sheet) =>
			[...document.querySelectorAll('link[rel="stylesheet"]')].some((l) =>
				(l as HTMLLinkElement).href.includes(sheet),
			),
		LAYOUT_SHEET,
	)
}

test.describe('the workplace layout choice and the default layout', () => {
	test.setTimeout(120_000)
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::the-choice-is-stored
	test('the light choice is stored and the answer carries the resolved layout', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await withChoice(browser, 'light', async (answer) => {
				expect(answer.workplaceLayout).toBe('light')
				expect(answer.resolved.workplaceLayout).toBe('light')
				// Stored: the admin page reads it back.
				const ctx = await adminContext(browser)
				try {
					const page = await ctx.newPage()
					expect(await storedChoice(page)).toBe('light')
				} finally {
					await ctx.close()
				}
			})
		})
	})

	// @e2e workplace-layout::the-administrator-switches-it-off
	test('the default choice switches the light layout off under Zuiddrecht', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await withChoice(browser, 'light', async (light) => {
				expect(light.resolved.workplaceLayout).toBe('light')
			})
			await withChoice(browser, 'default', async (off) => {
				expect(off.workplaceLayout).toBe('default')
				expect(off.resolved.workplaceLayout).toBe('default')
			})
		})
	})

	// @e2e workplace-layout::the-default-layout-loads-nothing
	test('the default layout renders a page without the light layout stylesheet', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const ctx = await adminContext(browser)
			try {
				const page = await ctx.newPage()
				await page.goto(FILES, { waitUntil: 'domcontentloaded' })
				// Control: the light layout does load it on the same page.
				await withChoice(browser, 'light', async () => {
					await page.goto(FILES, { waitUntil: 'domcontentloaded' })
					expect(
						await loadsLayoutSheet(page),
						'the light layout loads its sheet',
					).toBe(true)
				})
				await withChoice(browser, 'default', async () => {
					await page.goto(FILES, { waitUntil: 'domcontentloaded' })
					expect(
						await loadsLayoutSheet(page),
						'the default layout loads none',
					).toBe(false)
				})
			} finally {
				await ctx.close()
			}
		})
	})

	// @e2e workplace-layout::the-default-layout-keeps-nextclouds-login-page
	test('the default layout keeps Nextcloud login page: no login copy state, no script', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const markers = (page: Page) =>
				page.evaluate(() => ({
					state:
						document.getElementById('initial-state-thematiq-login-copy')
						!== null,
					script: [...document.scripts].some(
						(s) =>
							s.src.includes('thematiq')
							&& s.src.includes('login-copy'),
					),
				}))
			// Control: under the light layout Zuiddrecht's login block is emitted.
			await withChoice(browser, 'light', async () => {
				const { page, close } = await anonymousPage(browser)
				try {
					await openLoginPage(page)
					const m = await markers(page)
					expect(
						m.state || m.script,
						'the light layout emits the login copy',
					).toBe(true)
				} finally {
					await close()
				}
			})
			await withChoice(browser, 'default', async () => {
				const { page, close } = await anonymousPage(browser)
				try {
					await openLoginPage(page)
					const m = await markers(page)
					expect(m.state, 'no login copy state').toBe(false)
					expect(m.script, 'no login copy script').toBe(false)
				} finally {
					await close()
				}
			})
		})
	})
})
