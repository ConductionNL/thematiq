/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * External apps are checked on the server (apps-menu-settings): a plain http
 * address is refused, a loopback http address and an https address are kept,
 * and an SVG icon with a script element is not stored.
 *
 * The administrator's external apps are put back in afterAll.
 *
 * @spec openspec/specs/apps-menu-settings/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { adminContext, api } from './_fixtures'

const SETTINGS = '/index.php/apps/thematiq/app-menu/settings'
const DEFAULTS = '/index.php/apps/thematiq/app-menu/defaults'
const ICONS = '/index.php/apps/thematiq/app-menu/icons'

const app = (id: string, url: string) => ({
	id,
	title: 'Intranet',
	payoff: 'Wiki',
	url,
	icon: { library: 'link' },
	visible: true,
	order: 0,
})

const save = (page: Page, url: string) =>
	api(page, 'POST', DEFAULTS, {
		settings: { externalApps: [app('intranet', url)] },
	})

/** POST a file to the icon endpoint as the page would, with the request token. */
function upload(page: Page, name: string, type: string, body: string) {
	return page.evaluate(
		async ({ path, name, type, body }) => {
			const form = new FormData()
			form.append('icon', new File([body], name, { type }))
			const res = await fetch(path, {
				method: 'POST',
				headers: { requesttoken: (window as any).OC.requestToken },
				body: form,
			})
			let json: any = null
			try {
				json = await res.json()
			} catch {
				json = null
			}
			return { status: res.status, json }
		},
		{ path: ICONS, name, type, body },
	)
}

test.describe('external apps are checked on the server', () => {
	test.describe.configure({ mode: 'serial' })

	let restore: unknown = []

	test.beforeAll(async ({ browser }) => {
		const ctx = await adminContext(browser)
		try {
			const page = await ctx.newPage()
			await page.goto('/index.php/settings/user', {
				waitUntil: 'domcontentloaded',
			})
			const before = await api(page, 'GET', SETTINGS)
			restore = before.json?.defaults?.externalApps ?? []
		} finally {
			await ctx.close()
		}
	})

	test.afterAll(async ({ browser }) => {
		const ctx = await adminContext(browser)
		try {
			const page = await ctx.newPage()
			await page.goto('/index.php/settings/user', {
				waitUntil: 'domcontentloaded',
			})
			await api(page, 'POST', DEFAULTS, {
				settings: { externalApps: restore },
			})
		} finally {
			await ctx.close()
		}
	})

	test.beforeEach(async ({ page }) => {
		await page.goto('/index.php/settings/user', {
			waitUntil: 'domcontentloaded',
		})
	})

	// @e2e apps-menu-settings::an-http-address-is-refused
	test('an http address is refused with 400 naming externalApps', async ({
		page,
	}) => {
		const refused = await save(page, 'http://intranet.example.org')
		expect(refused.status).toBe(400)
		expect(refused.json.field).toBe('externalApps')

		const after = await api(page, 'GET', SETTINGS)
		const stored = JSON.stringify(after.json.defaults.externalApps)
		expect(stored).not.toContain('intranet.example.org')
	})

	// @e2e apps-menu-settings::an-external-app-needs-an-https-address
	test('an https address is kept and a loopback http address is kept', async ({
		page,
	}) => {
		const https = await save(page, 'https://intranet.example.org')
		expect(https.status).toBe(200)
		const stored = await api(page, 'GET', SETTINGS)
		expect(stored.json.defaults.externalApps.map((a: any) => a.url)).toEqual([
			'https://intranet.example.org',
		])

		const loopback = await save(page, 'http://localhost:9000')
		expect(loopback.status).toBe(200)
	})

	// @e2e apps-menu-settings::an-svg-with-script-is-refused
	test('an SVG with a script element is not stored, a plain SVG is', async ({
		page,
	}) => {
		const hostile =
			'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>alert(1)</script><circle cx="5" cy="5" r="4"/></svg>'
		const refused = await upload(page, 'hostile.svg', 'image/svg+xml', hostile)
		expect(refused.status).toBe(422)
		expect(refused.json.error).toBe('bad_image')

		const plain =
			'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>'
		const accepted = await upload(page, 'plain.svg', 'image/svg+xml', plain)
		expect(accepted.status).toBe(200)
		expect(accepted.json.id).toMatch(/^[0-9a-f]{32}$/)
	})
})
