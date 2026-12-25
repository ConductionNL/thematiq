/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The read-only icon-pack indicator on the admin theming page
 * (openspec/specs/icon-packs/spec.md, Requirement: Icon Pack Indicator), read
 * from the page the server renders: the pack list, the source line and the
 * core-icons note. The token set goes through withThemeState() and the
 * `icon_pack` override through the provisioning API; both are put back in a
 * `finally`.
 */
import {
	test,
	expect,
	request,
	type APIRequestContext,
	type Page,
} from '@playwright/test'

import { withThemeState } from './_theme-state'

const OVERRIDE =
	'/ocs/v2.php/apps/provisioning_api/api/v1/config/apps/thematiq/icon_pack?format=json'
const THEMING = '/index.php/settings/admin/theming'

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

/** Run `fn` with the `icon_pack` override set (or removed for ''), then put the old value back. */
async function withIconPackOverride(
	value: string,
	fn: () => Promise<void>,
): Promise<void> {
	const api = await adminConfigApi()
	const before = await api.get(OVERRIDE)
	const previous: string = before.ok()
		? ((await before.json()).ocs?.data?.data ?? '')
		: ''
	const write = async (v: string) => {
		const res =
			v === ''
				? await api.delete(OVERRIDE)
				: await api.post(OVERRIDE, { form: { value: v } })
		expect(res.ok(), `icon_pack <- '${v}'`).toBe(true)
	}
	try {
		await write(value)
		await fn()
	} finally {
		await write(previous)
		await api.dispose()
	}
}

/** The indicator as the admin reads it on a fresh render of the theming page. */
async function readIndicator(
	page: Page,
): Promise<{ packs: string; source: string; text: string }> {
	await page.goto(THEMING, { waitUntil: 'domcontentloaded' })
	const indicator = page.locator('#nldesign-icon-pack-indicator')
	await indicator.waitFor({ state: 'attached', timeout: 30_000 })
	const words = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim()
	return {
		packs: words(await page.locator('#nldesign-icon-pack-value').textContent()),
		source: words(
			await page.locator('#nldesign-icon-pack-source').textContent(),
		),
		text: words(await indicator.textContent()),
	}
}

test.describe('icon-pack indicator', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e icon-packs::indicator-shows-the-design-system-pack
	test('shows the nldesign packs with the design system as source and the core-icons note', async ({
		browser,
		page,
	}) => {
		await withThemeState(browser, { tokenSet: 'conduction-new' }, async () => {
			await withIconPackOverride('', async () => {
				const ind = await readIndicator(page)
				expect(ind.packs).toBe('rvo, open-gemeenten, den-haag')
				expect(ind.source).toBe('Source: the active design system')
				expect(ind.source).not.toContain('administrator')
				expect(ind.text).toContain("Nextcloud's own icons stay as they are")
			})
		})
	})

	// @e2e icon-packs::indicator-shows-an-active-admin-override
	test('shows dsfr labelled as an admin override when icon_pack is set', async ({
		browser,
		page,
	}) => {
		await withThemeState(browser, { tokenSet: 'conduction-new' }, async () => {
			await withIconPackOverride('dsfr', async () => {
				const ind = await readIndicator(page)
				expect(ind.packs).toBe('dsfr')
				expect(ind.source).toBe(
					'Source: set by an administrator with occ config:app:set thematiq icon_pack',
				)
			})
		})
	})
})
