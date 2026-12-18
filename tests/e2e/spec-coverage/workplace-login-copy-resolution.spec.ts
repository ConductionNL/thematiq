/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The login copy a page is given (workplace-layout, "A token set may carry
 * the login copy"), read from the initial state `thematiq/login-copy` of the
 * real login page and from the words the page draws:
 *
 *   - Zuiddrecht's Dutch words, and a German request keeping Nextcloud's own;
 *   - an administrator's override winning key by key.
 *
 * The override is the app config key `login_copy`, written through the config
 * API and put back; the token set goes back through withThemeState().
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import {
	test,
	expect,
	request,
	type APIRequestContext,
	type Page,
	type Browser,
} from '@playwright/test'

import { withThemeState } from './_theme-state'

const CONFIG =
	'/ocs/v2.php/apps/provisioning_api/api/v1/config/apps/thematiq/login_copy?format=json'

/** The login page, anonymous, for a reader whose browser names `locale`. */
async function loginIn(
	browser: Browser,
	locale: string,
): Promise<{ page: Page; close: () => Promise<void> }> {
	const ctx = await browser.newContext({
		storageState: { cookies: [], origins: [] },
		locale,
		extraHTTPHeaders: {
			'Accept-Language': `${locale},${locale.slice(0, 2)};q=0.9`,
		},
		viewport: { width: 1440, height: 900 },
	})
	const page = await ctx.newPage()
	await page.goto('/index.php/login', { waitUntil: 'domcontentloaded' })
	await page
		.locator('input[name="user"]')
		.waitFor({ state: 'visible', timeout: 30_000 })
	return { page, close: () => ctx.close() }
}

/** The login copy the page was given, decoded from its initial state. */
async function loginCopy(page: Page): Promise<Record<string, any>> {
	return page.evaluate(() => {
		const el = document.getElementById(
			'initial-state-thematiq-login-copy',
		) as HTMLInputElement | null
		if (el === null) return {}
		const bytes = Uint8Array.from(atob(el.value), (c) => c.charCodeAt(0))
		return JSON.parse(new TextDecoder().decode(bytes))
	})
}

async function adminConfigApi(): Promise<APIRequestContext> {
	return request.newContext({
		baseURL: test.info().project.use.baseURL,
		httpCredentials: {
			username: process.env.NC_ADMIN_USER ?? 'admin',
			password: process.env.NC_ADMIN_PASS ?? 'admin',
		},
		extraHTTPHeaders: { 'OCS-APIRequest': 'true' },
	})
}

/** Run `fn` with the login copy override set, and put the old one back. */
async function withLoginCopy(
	copy: Record<string, unknown>,
	fn: () => Promise<void>,
): Promise<void> {
	const api = await adminConfigApi()
	try {
		const before = String(
			(await (await api.get(CONFIG)).json())?.ocs?.data?.data ?? '',
		)
		const set = await api.post(CONFIG, { form: { value: JSON.stringify(copy) } })
		expect(set.ok(), `login_copy: ${set.status()}`).toBe(true)
		try {
			await fn()
		} finally {
			if (before === '') await api.delete(CONFIG)
			else await api.post(CONFIG, { form: { value: before } })
		}
	} finally {
		await api.dispose()
	}
}

test.describe('the login copy a reader is given', () => {
	test.describe.configure({ mode: 'serial' })
	test.setTimeout(120_000)

	// @e2e workplace-layout::zuiddrecht-ships-the-boards-copy
	test("Zuiddrecht gives a Dutch reader the board's words, and draws them", async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const { page, close } = await loginIn(browser, 'nl-NL')
			try {
				const copy = await loginCopy(page)
				expect(copy.title).toBe('Inloggen bij de werkplek')
				expect(copy.subtitle).toBe(
					'Voor medewerkers van Gemeente Zuiddrecht.',
				)
				expect(copy.ssoLabel).toBe('Inloggen met uw gemeenteaccount')
				expect(copy.footer).toBe(
					'Gemeente Zuiddrecht · werkplek op Nextcloud',
				)
				await expect(
					page.locator('.thematiq-login-intro__title'),
				).toHaveText('Inloggen bij de werkplek', { timeout: 30_000 })
				await expect(
					page.locator('.thematiq-login-intro__subtitle'),
				).toHaveText('Voor medewerkers van Gemeente Zuiddrecht.')
			} finally {
				await close()
			}
		})
	})

	// @e2e workplace-layout::a-language-the-copy-does-not-name-keeps-nextclouds-words
	test('a German reader is given no title: the set names nl and en only', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const { page, close } = await loginIn(browser, 'de-DE')
			try {
				const copy = await loginCopy(page)
				expect(copy.title).toBeUndefined()
				expect(copy.subtitle).toBeUndefined()
				// Without a configured title the intro repeats Nextcloud's own headline.
				const title = page.locator('.thematiq-login-intro__title')
				await expect(title).not.toHaveText(/^\s*$/)
				await expect(title).not.toHaveText('Inloggen bij de werkplek')
				await expect(title).not.toHaveText('Sign in to the workplace')
			} finally {
				await close()
			}
		})
	})

	// @e2e workplace-layout::the-administrators-override-wins-key-by-key
	test("an override's title and footer link win; the set's subtitle stays", async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await withLoginCopy(
				{
					title: 'Welkom bij de proef',
					footer_link_label: 'Hulp nodig?',
					footer_link_url: '/help',
				},
				async () => {
					const { page, close } = await loginIn(browser, 'nl-NL')
					try {
						const copy = await loginCopy(page)
						expect(copy.title).toBe('Welkom bij de proef')
						expect(copy.footerLinkLabel).toBe('Hulp nodig?')
						expect(copy.footerLinkUrl).toBe('/help')
						expect(copy.subtitle).toBe(
							'Voor medewerkers van Gemeente Zuiddrecht.',
						)
						await expect(
							page.locator('.thematiq-login-intro__title'),
						).toHaveText('Welkom bij de proef', { timeout: 30_000 })
					} finally {
						await close()
					}
				},
			)
		})
	})
})
