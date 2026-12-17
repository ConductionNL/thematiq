/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The personal policy of the pins (apps-menu-settings): with no policy
 * everything is free, a fixed `pinned` refuses a person's pins with 403, an
 * additive `pinned` keeps the administrator's pins in front of the person's
 * own, and a changed policy is written to the audit trail.
 *
 * Anna is the non-admin fixture user. The administrator's defaults and policy
 * are put back in afterAll, Anna's own settings after each test.
 *
 *   @e2e apps-menu-settings::no-policy-leaves-everything-free
 *   @e2e apps-menu-settings::drag-to-pin-is-refused-when-pins-are-fixed
 *   @e2e apps-menu-settings::the-administrators-pins-stay
 *   @e2e apps-menu-settings::a-changed-policy-is-audited
 *
 * @spec openspec/specs/apps-menu-settings/spec.md
 */
import { test, expect, type Browser, type Page } from '@playwright/test'

import {
	adminContext,
	api,
	ensureNonAdminUser,
	loginAs,
	NONADMIN_PASS,
	NONADMIN_USER,
} from './_fixtures'

const SETTINGS = '/index.php/apps/thematiq/app-menu/settings'
const DEFAULTS = '/index.php/apps/thematiq/app-menu/defaults'
const PINS = '/index.php/apps/thematiq/app-menu/pins'
const AUDIT = '/index.php/apps/thematiq/settings/audit?limit=50'
const FILES = '/index.php/apps/files/'

test.describe('the personal policy of the pins', () => {
	test.describe.configure({ mode: 'serial', timeout: 180_000 })

	let admin: Page
	let anna: Page
	let before: { defaults: Record<string, unknown>; policy: Record<string, string> }
	const closers: Array<() => Promise<void>> = []

	test.beforeAll(async ({ browser }: { browser: Browser }) => {
		const ctx = await adminContext(browser)
		admin = await ctx.newPage()
		closers.push(() => ctx.close())
		await admin.goto(FILES, { waitUntil: 'domcontentloaded' })
		const read = await api(admin, 'GET', SETTINGS)
		expect(read.status).toBe(200)
		before = {
			defaults: read.json.defaults ?? {},
			policy: read.json.policy ?? {},
		}
		await ensureNonAdminUser(admin)
		const a = await loginAs(browser, NONADMIN_USER, NONADMIN_PASS)
		anna = a.page
		closers.push(a.close)
	})

	test.afterAll(async () => {
		if (admin && before) {
			await api(admin, 'DELETE', DEFAULTS)
			const kept: Record<string, string> = {}
			for (const [key, value] of Object.entries(before.policy)) {
				if (value !== 'free') {
					kept[key] = value
				}
			}
			await api(admin, 'POST', DEFAULTS, {
				settings: { ...before.defaults, personalPolicy: kept },
			})
		}
		for (const close of closers.reverse()) {
			await close()
		}
	})

	test.beforeEach(async () => {
		await anna.goto(FILES, { waitUntil: 'domcontentloaded' })
		expect((await api(anna, 'DELETE', SETTINGS)).status).toBe(200)
		expect((await api(admin, 'DELETE', DEFAULTS)).status).toBe(200)
	})

	test("with no policy every key is free and a person's pins win", async () => {
		// GIVEN the administrator pinned Files and nobody set a policy,
		const set = await api(admin, 'POST', DEFAULTS, {
			settings: { pinned: ['files'] },
		})
		expect(set.status).toBe(200)

		// THEN every personal key reads as free for Anna,
		const read = await api(anna, 'GET', SETTINGS)
		expect(read.status).toBe(200)
		const values = Object.values(read.json.policy ?? {})
		expect(values.every((value) => value === 'free')).toBe(true)

		// AND her own pins win over the administrator's.
		const saved = await api(anna, 'POST', PINS, { pins: ['activity'] })
		expect(saved.status).toBe(200)
		expect(saved.json.pins).toEqual(['activity'])
	})

	test('a person is refused with 403 when the administrator fixed the pins', async () => {
		// GIVEN Anna has her own pin and the administrator then fixes the pins,
		const own = await api(anna, 'POST', PINS, { pins: ['activity'] })
		expect(own.json.pins).toEqual(['activity'])
		const set = await api(admin, 'POST', DEFAULTS, {
			settings: { pinned: ['files'], personalPolicy: { pinned: 'fixed' } },
		})
		expect(set.status).toBe(200)

		// WHEN Anna drags another app to the pins,
		const refused = await api(anna, 'POST', PINS, { pins: ['activity', 'photos'] })

		// THEN the answer is 403 and the menu still shows the administrator's pins,
		expect(refused.status).toBe(403)
		expect(refused.json.pins).toEqual(['files'])

		// AND her stored pins did not change: free again, they are back.
		await api(admin, 'POST', DEFAULTS, { settings: { personalPolicy: null } })
		const after = await api(anna, 'GET', SETTINGS)
		expect(after.json.effective.pinned).toEqual(['activity'])
	})

	test("the administrator's pins stay in front of the person's own", async () => {
		// GIVEN the administrator pinned Files and Activity and made pinned additive,
		const set = await api(admin, 'POST', DEFAULTS, {
			settings: {
				pinned: ['files', 'activity'],
				personalPolicy: { pinned: 'additive' },
			},
		})
		expect(set.status).toBe(200)

		// WHEN Anna sends the pins Photos and Files,
		const saved = await api(anna, 'POST', PINS, { pins: ['photos', 'files'] })
		expect(saved.status).toBe(200)

		// THEN her menu pins the administrator's, then her own,
		expect(saved.json.pins).toEqual(['files', 'activity', 'photos'])

		// AND only her own entry is stored: the administrator's Files was dropped.
		const read = await api(anna, 'GET', SETTINGS)
		expect(read.json.overrides?.pinned ?? read.json.own?.pinned).toEqual(['photos'])
	})

	test('a changed policy is written to the audit trail', async () => {
		// GIVEN pinned is free,
		expect(
			(await api(admin, 'POST', DEFAULTS, { settings: { personalPolicy: null } }))
				.status,
		).toBe(200)

		// WHEN the administrator makes it additive,
		expect(
			(
				await api(admin, 'POST', DEFAULTS, {
					settings: { personalPolicy: { pinned: 'additive' } },
				})
			).status,
		).toBe(200)

		// THEN the newest audit entries hold the change with its old and new value.
		const log = await api(admin, 'GET', AUDIT)
		expect(log.status).toBe(200)
		const hit = (log.json.entries as any[]).find(
			(entry) =>
				entry.action === 'toggle_changed'
				&& entry.key === 'menu.personalPolicy',
		)
		expect(hit, JSON.stringify(log.json.entries.slice(0, 3))).toBeTruthy()
		expect(hit.old).toBe('{}')
		expect(hit.new).toBe('{"pinned":"additive"}')
	})
})
