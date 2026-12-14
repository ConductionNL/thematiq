/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The organisation's name beside the login logo, and which sets load the
 * page watermark and the hairline bar, in the browser:
 *
 *   - an administrator's login copy with `brand_name` and `brand_tagline`
 *     draws one caption with the two lines beside the logo, under
 *     Rijkshuisstijl, whose own login block names neither;
 *   - without those keys (Rijkshuisstijl, Zuiddrecht) no caption is drawn;
 *   - Zuiddrecht loads no page watermark, KVK loads it as its last layout sheet;
 *   - only La Frankendesk loads the hairline bar.
 *
 * The login copy override is the app config key `login_copy`, written through
 * Nextcloud's provisioning API with the admin's credentials and put back as
 * it was in a `finally`; the active set goes back through withThemeState().
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import {
	test,
	expect,
	request,
	type APIRequestContext,
	type Browser,
} from '@playwright/test'

import {
	anonymousPage,
	openLoginPage,
	thematiqLayers,
	withThemeState,
} from './_theme-state'

const CONFIG =
	'/ocs/v2.php/apps/provisioning_api/api/v1/config/apps/thematiq/login_copy?format=json'
const FILES = '/index.php/apps/files/'

/** An API context signed in with the admin's password (the config API asks for it). */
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

/** Run `fn` with the login copy override set to `copy`, and put the old one back. */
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
			if (before === '') {
				await api.delete(CONFIG)
			} else {
				await api.post(CONFIG, { form: { value: before } })
			}
		}
	} finally {
		await api.dispose()
	}
}

/** The guest header's caption as the login page draws it. */
async function caption(browser: Browser) {
	const { page, close } = await anonymousPage(browser)
	try {
		await openLoginPage(page)
		await page.waitForTimeout(1000)
		return await page.evaluate(() => {
			const header = document.querySelector('#header.header-guest') as Element
			const captions = header.querySelectorAll('.thematiq-login-brand')
			const first = captions[0] as Element | undefined
			return {
				count: captions.length,
				marked: header.hasAttribute('data-thematiq-login-brand'),
				logo: header.querySelector('.logo') !== null,
				afterLogo:
					first !== undefined
					&& (
						header.querySelector('.logo') as Element
					).compareDocumentPosition(first)
						=== Node.DOCUMENT_POSITION_FOLLOWING,
				name:
					first
						?.querySelector('.thematiq-login-brand__name')
						?.textContent?.trim() ?? null,
				tagline:
					first
						?.querySelector('.thematiq-login-brand__tagline')
						?.textContent?.trim() ?? null,
				markup:
					first?.querySelector('.thematiq-login-brand__name *') !== null
					&& first !== undefined,
				aside: document.querySelectorAll('aside.thematiq-login-aside')
					.length,
				light: [...document.querySelectorAll('link[rel="stylesheet"]')].some(
					(l) =>
						(l as HTMLLinkElement).href.includes(
							'/css/workplace-layout.css',
						),
				),
			}
		})
	} finally {
		await close()
	}
}

test.describe('the organisation beside the login logo', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::a-ministry-names-itself-beside-the-lint
	// @e2e workplace-layout::the-rijkshuisstijl-set-carries-the-rijks-words-only
	test("Rijkshuisstijl names no organisation of its own; an override's name and tagline make one caption beside the logo", async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'rijkshuisstijl' }, async () => {
			const plain = await caption(browser)
			expect(plain.light).toBe(true)
			expect(plain.count).toBe(0)
			expect(plain.marked).toBe(false)
			expect(plain.aside).toBe(0)

			await withLoginCopy(
				{
					brand_name: 'Ministerie van <b>Voorbeeldzaken</b>',
					brand_tagline: 'werkplek voor beleid en wetgeving',
				},
				async () => {
					const drawn = await caption(browser)
					expect(drawn.count).toBe(1)
					expect(drawn.marked).toBe(true)
					expect(drawn.logo).toBe(true)
					expect(drawn.afterLogo).toBe(true)
					// Written as text: the tag shows as characters, no element is made.
					expect(drawn.name).toBe('Ministerie van <b>Voorbeeldzaken</b>')
					expect(drawn.markup).toBe(false)
					expect(drawn.tagline).toBe('werkplek voor beleid en wetgeving')
				},
			)
		})
	})

	// @e2e workplace-layout::no-brand-keys-no-change
	test('copy without the brand keys draws no caption and leaves the header unmarked', async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await withLoginCopy({ title: 'Inloggen bij de proef' }, async () => {
				const drawn = await caption(browser)
				expect(drawn.light).toBe(true)
				expect(drawn.count).toBe(0)
				expect(drawn.marked).toBe(false)
			})
		})
	})
})

test.describe('which sets load the page watermark and the hairline bar', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::a-set-that-says-nothing-loads-nothing
	// @e2e workplace-layout::a-set-switches-it-on
	test('Zuiddrecht loads no page watermark; KVK loads it as its last layout sheet', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			const layers = await thematiqLayers(page)
			expect(layers).toContain('workplace-layout')
			expect(layers).not.toContain('page-watermark')
		})
		await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			const layers = await thematiqLayers(page)
			const layout = layers.filter((name) =>
				/^(workplace-layout|header-|login-watermark-off|brand-stripe|page-watermark|navigation-)/.test(
					name,
				),
			)
			expect(layout).toContain('page-watermark')
			expect(layout[layout.length - 1]).toBe('page-watermark')
		})
	})

	// @e2e workplace-layout::another-set
	test('only La Frankendesk loads the hairline bar', async ({ page, browser }) => {
		for (const [set, hairline] of [
			['frankendesk', true],
			['zuiddrecht', false],
			['kvk', false],
		] as const) {
			await withThemeState(browser, { tokenSet: set }, async () => {
				await page.goto(FILES, { waitUntil: 'domcontentloaded' })
				const layers = await thematiqLayers(page)
				expect(layers.includes('header-hairline'), set).toBe(hairline)
				expect(layers.includes('header-workplace'), set).toBe(true)
			})
		}
	})
})
