/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Nextcloud's "page not found" page in the light workplace (workplace-layout,
 * "The light workplace draws the not-found page of the board"), in the
 * browser:
 *
 *   - under Zuiddrecht, for a Dutch-speaking person, the card shows "Foutcode 404"
 *     above "Pagina niet gevonden", the explanation, "Of ga verder naar" and
 *     the link "De homepage", the empty icon block is gone and the "Back to …"
 *     button has given way to the link;
 *   - with an administrator's copy whose links list is empty, Nextcloud's
 *     "Back to …" button stays and no links are drawn.
 *
 * The page is seen by the test's own person, made and removed through the
 * provisioning API, because the admin's account names English. The override
 * is the app config key `not_found_copy`, which has no endpoint,
 * so that test writes it through occ (THEMATIQ_E2E_OCC), deletes it again in a
 * `finally`, and is skipped when occ does not reach the instance. The token set
 * goes back through withThemeState().
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { execFileSync } from 'child_process'
import * as path from 'path'

import { test, expect, type Browser, type Page } from '@playwright/test'

import { occPrefix } from '../shared-instance'
import { confirmAdminPassword } from '../workflows/_helpers'
import { adminContext, loginAs } from './_fixtures'
import { withThemeState } from './_theme-state'

const MISSING = '/index.php/apps/thematiq-e2e-no-such-page/'
const CARD = '.guest-content .body-login-container'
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

const USER = 'e2e-notfound-nl'
const PASS = 'thematiq-e2e-not-found-pw'

/** Call the provisioning API from an admin page. */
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
 * Open the missing page in Dutch, signed in as the test's own
 * person, whose language is Dutch (the admin's account names English), and
 * always remove the account again.
 */
async function openMissing(
	browser: Browser,
	fn: (page: Page) => Promise<void>,
): Promise<void> {
	const adminCtx = await adminContext(browser)
	const admin = await adminCtx.newPage()
	await admin.goto('/index.php/apps/files/', { waitUntil: 'domcontentloaded' })
	await admin.waitForFunction(
		() => typeof (window as any).OC?.requestToken === 'string',
	)
	await confirmAdminPassword(admin)
	await ocs(admin, 'DELETE', `/ocs/v2.php/cloud/users/${USER}?format=json`, {})
	let session: { page: Page; close: () => Promise<void> } | null = null
	try {
		const made = await ocs(
			admin,
			'POST',
			'/ocs/v2.php/cloud/users?format=json',
			{ userid: USER, password: PASS },
		)
		expect(made.http, made.text).toBe(200)
		// A new account can take its language from the admin's request; pin it to Dutch.
		const lang = await ocs(
			admin,
			'PUT',
			`/ocs/v2.php/cloud/users/${USER}?format=json`,
			{ key: 'language', value: 'nl' },
		)
		expect(lang.http, lang.text).toBe(200)
		session = await loginAs(browser, USER, PASS)
		const page = session.page
		const res = await page.goto(MISSING, { waitUntil: 'domcontentloaded' })
		expect(res?.status()).toBe(404)
		await fn(page)
	} finally {
		await session?.close()
		await ocs(admin, 'DELETE', `/ocs/v2.php/cloud/users/${USER}?format=json`, {})
		await adminCtx.close()
	}
}

test.describe('the not-found page in the light workplace', () => {
	test.describe.configure({ mode: 'serial' })
	test.setTimeout(120_000)

	// @e2e workplace-layout::zuiddrechts-not-found-page
	// @e2e workplace-layout::zuiddrecht-ships-the-boards-copy-token-set-may-carry-the-not-found-copy
	test("Zuiddrecht's not-found page: the board's words and link, no empty block", async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await openMissing(browser, async (page) => {
				const card = page.locator(CARD)
				await expect(card).toHaveAttribute('data-thematiq-not-found', '', {
					timeout: 30_000,
				})
				await expect(
					card.locator('.thematiq-not-found__eyebrow'),
				).toHaveText('Foutcode 404')
				await expect(card.locator('h2')).toHaveText('Pagina niet gevonden')
				await expect(card.locator('p.infogroup')).toHaveText(
					/^Deze pagina bestaat niet \(meer\)\./,
				)
				await expect(
					card.locator('.thematiq-not-found__heading'),
				).toHaveText('Of ga verder naar')
				const links = card.locator('.thematiq-not-found__link')
				await expect(links).toHaveCount(1)
				await expect(links.first()).toHaveText('De homepage')
				expect(await links.first().getAttribute('href')).toBe('/')
				// The eyebrow stands directly above the title, and no empty block above either.
				const order = await card.evaluate((el) => {
					const kids = Array.from(el.children).filter(
						(c) =>
							getComputedStyle(c).display !== 'none'
							&& (c as HTMLElement).getBoundingClientRect().height > 0,
					)
					return kids.map((c) => c.className || c.tagName.toLowerCase())
				})
				expect(order[0]).toBe('thematiq-not-found__eyebrow')
				expect(order[1]).toBe('h2')
				await expect(card.locator('.icon-big')).toBeHidden()
				// The links take the place of Nextcloud's "Back to …" button.
				await expect(card.locator('a.button.primary')).toBeHidden()
			})
		})
	})

	// @e2e workplace-layout::without-links-the-back-button-stays
	test('a copy without links keeps Nextcloud\'s "Back to …" button', async ({
		browser,
	}) => {
		test.skip(
			occ(['status']) === null,
			'occ does not reach the instance; set THEMATIQ_E2E_OCC (for example "php /path/to/nextcloud/occ")',
		)
		const before = occ(['config:app:get', 'thematiq', 'not_found_copy'])
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			try {
				expect(
					occ([
						'config:app:set',
						'thematiq',
						'not_found_copy',
						'--value',
						'{"links":[]}',
					]),
				).not.toBeNull()
				await openMissing(browser, async (page) => {
					const card = page.locator(CARD)
					await expect(card).toHaveAttribute(
						'data-thematiq-not-found',
						'',
						{ timeout: 30_000 },
					)
					// The rest of the set's copy still applies, key by key.
					await expect(card.locator('h2')).toHaveText(
						'Pagina niet gevonden',
					)
					await expect(
						card.locator('.thematiq-not-found__link'),
					).toHaveCount(0)
					await expect(
						card.locator('.thematiq-not-found__heading'),
					).toHaveCount(0)
					const back = card.locator('a.button.primary')
					await expect(back).toBeVisible()
					await expect(back).toHaveText(/Terug naar/)
				})
			} finally {
				if (before === null || before === '') {
					occ(['config:app:delete', 'thematiq', 'not_found_copy'])
				} else {
					occ([
						'config:app:set',
						'thematiq',
						'not_found_copy',
						'--value',
						before,
					])
				}
			}
		})
	})
})
