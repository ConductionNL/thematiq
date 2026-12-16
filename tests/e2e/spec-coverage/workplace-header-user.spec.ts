/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The name and the role in the workplace bar (workplace-layout, "The
 * workplace header shows the name and the role"), in the browser:
 *
 *   - Pieter Jansen, whose profile role is "Woo-coördinator", sees "PJ", his
 *     name and his role beside the bell, and the menu button's title names both;
 *   - without a profile role the label shows the initials and the name only;
 *   - with role translations `{"en": "Registration officer"}` the English page
 *     shows the translation and the Dutch page the profile's own role.
 *
 * The people are the test's own accounts, made and removed through the
 * provisioning API; display name, role and language go through the same API.
 * The role translations are a user setting with no endpoint, so that test
 * writes it through occ (THEMATIQ_E2E_OCC) and is skipped when occ does not
 * reach the instance. The token set goes back through withThemeState().
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { execFileSync } from 'child_process'
import * as path from 'path'

import { test, expect, type Page } from '@playwright/test'

import { occPrefix } from '../shared-instance'
import { confirmAdminPassword } from '../workflows/_helpers'
import { adminContext, loginAs } from './_fixtures'
import { withThemeState } from './_theme-state'

const FILES = '/index.php/apps/files/'
const CHIP = '#user-menu > .thematiq-user-chip'
const TRIGGER = '#user-menu > .header-menu__trigger'
const PASS = 'thematiq-e2e-header-user-pw'
const REPO_ROOT = path.resolve(__dirname, '../../..')

/** Run occ on the instance under test; null when it does not reach it. */
function occ(args: string[]): string | null {
	const prefix = occPrefix()
	try {
		return execFileSync(prefix[0], [...prefix.slice(1), ...args], {
			cwd: path.resolve(REPO_ROOT, '../..'),
			encoding: 'utf8',
			stdio: 'pipe',
		}).trim()
	} catch {
		return null
	}
}

/** Call the provisioning API as the admin page. */
async function ocs(
	admin: Page,
	method: string,
	url: string,
	form: Record<string, string>,
): Promise<{ http: number; text: string }> {
	return admin.evaluate(
		async ({ method, url, form }) => {
			const res = await fetch(url, {
				method,
				headers: {
					requesttoken: (window as any).OC.requestToken,
					'OCS-APIRequest': 'true',
					'Content-Type': 'application/x-www-form-urlencoded',
				},
				body: new URLSearchParams(form).toString(),
			})
			return { http: res.status, text: await res.text() }
		},
		{ method, url, form },
	)
}

/**
 * Make a person with a display name, a profile role and a language, run `fn`
 * as that person signed in, and always remove the account again.
 */
async function asPerson(
	browser: import('@playwright/test').Browser,
	person: { id: string; name: string; role: string; language?: string },
	fn: (page: Page) => Promise<void>,
): Promise<void> {
	const ctx = await adminContext(browser)
	const admin = await ctx.newPage()
	await admin.goto(FILES, { waitUntil: 'domcontentloaded' })
	await admin.waitForFunction(
		() => typeof (window as any).OC?.requestToken === 'string',
	)
	await confirmAdminPassword(admin)
	const users = '/ocs/v2.php/cloud/users'
	await ocs(admin, 'DELETE', `${users}/${person.id}?format=json`, {})
	try {
		const made = await ocs(admin, 'POST', `${users}?format=json`, {
			userid: person.id,
			password: PASS,
			displayName: person.name,
		})
		expect(made.http, made.text).toBe(200)
		const edits: Record<string, string> = { role: person.role }
		if (person.language !== undefined) edits.language = person.language
		for (const [key, value] of Object.entries(edits)) {
			const edited = await ocs(
				admin,
				'PUT',
				`${users}/${person.id}?format=json`,
				{ key, value },
			)
			expect(edited.http, `${key}: ${edited.text}`).toBe(200)
		}
		const session = await loginAs(browser, person.id, PASS)
		try {
			await fn(session.page)
		} finally {
			await session.close()
		}
	} finally {
		await ocs(admin, 'DELETE', `${users}/${person.id}?format=json`, {})
		await ctx.close()
	}
}

/** The label as drawn: initials, name, role (null without one), and the button's title. */
async function label(page: Page) {
	await expect(page.locator(CHIP)).toBeAttached({ timeout: 30_000 })
	return page.evaluate(
		({ chip, trigger }) => {
			const el = document.querySelector(chip) as HTMLElement
			const role = el.querySelector('.thematiq-user-chip__role')
			return {
				initials:
					el.querySelector('.thematiq-user-chip__avatar')?.textContent
					?? null,
				name:
					el.querySelector('.thematiq-user-chip__name')?.textContent
					?? null,
				role: role === null ? null : role.textContent,
				hidden: el.getAttribute('aria-hidden'),
				visible: el.getBoundingClientRect().width > 0,
				title:
					document.querySelector(trigger)?.getAttribute('title') ?? null,
			}
		},
		{ chip: CHIP, trigger: TRIGGER },
	)
}

test.describe('the name and the role in the workplace bar', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::the-boards-person
	test('Pieter Jansen, Woo-coördinator: PJ, the name and the role in the bar', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await asPerson(
				browser,
				{ id: 'e2e-pieter', name: 'Pieter Jansen', role: 'Woo-coördinator' },
				async (page) => {
					await page.goto(FILES, { waitUntil: 'domcontentloaded' })
					const drawn = await label(page)
					expect(drawn.initials).toBe('PJ')
					expect(drawn.name).toBe('Pieter Jansen')
					expect(drawn.role).toBe('Woo-coördinator')
					expect(drawn.hidden).toBe('true')
					expect(drawn.visible).toBe(true)
					expect(drawn.title).toBe('Pieter Jansen, Woo-coördinator')
					await expect(page.locator('#header')).toHaveAttribute(
						'data-thematiq-user-chip',
						'',
					)
					// Nextcloud's menu button stays and opens the real account menu.
					await page.locator(TRIGGER).click()
					await expect(
						page.locator('#header-menu-user-menu'),
					).toBeVisible()
				},
			)
		})
	})

	// @e2e workplace-layout::no-role
	test('without a profile role: the initials and the name only', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await asPerson(
				browser,
				{ id: 'e2e-norole', name: 'Joost de Wit', role: '' },
				async (page) => {
					await page.goto(FILES, { waitUntil: 'domcontentloaded' })
					const drawn = await label(page)
					expect(drawn.initials).toBe('JW')
					expect(drawn.name).toBe('Joost de Wit')
					expect(drawn.role).toBeNull()
					expect(drawn.title).toBe('Joost de Wit')
				},
			)
		})
	})

	// @e2e workplace-layout::the-role-in-the-pages-language
	test("the role follows the page's language through the role translations", async ({
		browser,
	}) => {
		test.skip(
			occ(['status']) === null,
			'occ does not reach the instance; set THEMATIQ_E2E_OCC (for example "php /path/to/nextcloud/occ")',
		)
		const id = 'e2e-sanne'
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await asPerson(
				browser,
				{
					id,
					name: 'Sanne Verhoeven',
					role: 'Registratiemedewerker',
					language: 'en',
				},
				async (page) => {
					expect(
						occ([
							'user:setting',
							id,
							'thematiq',
							'role_translations',
							'{"en":"Registration officer"}',
						]),
					).not.toBeNull()
					await page.goto(FILES, { waitUntil: 'domcontentloaded' })
					let drawn = await label(page)
					expect(drawn.role).toBe('Registration officer')
					expect(drawn.title).toBe('Sanne Verhoeven, Registration officer')

					expect(
						occ(['user:setting', id, 'core', 'lang', 'nl']),
					).not.toBeNull()
					await page.goto(FILES, { waitUntil: 'domcontentloaded' })
					await expect(page.locator('html')).toHaveAttribute('lang', /^nl/)
					drawn = await label(page)
					expect(drawn.role).toBe('Registratiemedewerker')
					expect(drawn.title).toBe(
						'Sanne Verhoeven, Registratiemedewerker',
					)
				},
			)
		})
	})
	// @e2e workplace-layout::a-long-role
	test('a long role is cut at 150px with an ellipsis and the title keeps it whole', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await asPerson(
				browser,
				{
					id: 'e2e-ellen',
					name: 'Ellen Vink',
					role: 'Kantoor en personeelszaken',
				},
				async (page) => {
					await page.setViewportSize({ width: 1440, height: 900 })
					await page.goto(FILES, { waitUntil: 'domcontentloaded' })
					await label(page)
					const m = await page.evaluate(
						({ chip }) => {
							const el = document.querySelector(chip) as HTMLElement
							const words = el.querySelector(
								'.thematiq-user-chip__role',
							) as HTMLElement
							const name = el.querySelector(
								'.thematiq-user-chip__name',
							) as HTMLElement
							const col = words.parentElement as HTMLElement
							const cs = (n: HTMLElement) => getComputedStyle(n)
							const search = document.querySelector(
								'#header input[type="search"], #header .unified-search, #header [class*="search"]',
							) as HTMLElement | null
							return {
								colWidth: col.getBoundingClientRect().width,
								roleOverflow: cs(words).textOverflow,
								nameOverflow: cs(name).textOverflow,
								roleCut: words.scrollWidth > words.clientWidth,
								searchWidth: search
									? search.getBoundingClientRect().width
									: null,
							}
						},
						{ chip: CHIP },
					)
					expect(m.colWidth).toBeLessThanOrEqual(150.5)
					expect(m.roleOverflow).toBe('ellipsis')
					expect(m.nameOverflow).toBe('ellipsis')
					expect(m.roleCut).toBe(true)
					if (m.searchWidth !== null && m.searchWidth > 0)
						expect(m.searchWidth).toBeGreaterThanOrEqual(160)
					await expect(page.locator(TRIGGER)).toHaveAttribute(
						'title',
						'Ellen Vink, Kantoor en personeelszaken',
					)
				},
			)
		})
	})
})
