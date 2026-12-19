/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * What the personal policy does to a person's pins (apps-menu-settings): with
 * no policy every key is free and a person's pins win, a fixed pin list
 * refuses the drag with 403 and leaves the stored pins alone, and an additive
 * list keeps the administrator's pins and stores only the person's own, and a
 * changed policy is written to the audit trail.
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
import {
	applyThemeState,
	restoreThemeState,
	type ThemeSnapshot,
} from './_theme-state'

const SETTINGS = '/index.php/apps/thematiq/app-menu/settings'
const DEFAULTS = '/index.php/apps/thematiq/app-menu/defaults'
const PINS = '/index.php/apps/thematiq/app-menu/pins'
const AUDIT = '/index.php/apps/thematiq/settings/audit?limit=50'
const FILES = '/index.php/apps/files/'

const pinsOf = (page: Page): Promise<string[]> =>
	page
		.locator('#header nav.thematiq-app-pins a[data-thematiq-pin]')
		.evaluateAll((els) =>
			els.map((el) => el.getAttribute('data-thematiq-pin') || ''),
		)

test.describe("the personal policy and a person's pins", () => {
	test.describe.configure({ mode: 'serial', timeout: 180_000 })

	let snapshot: ThemeSnapshot | null = null
	let admin: Page
	let anna: Page
	let before: {
		defaults: Record<string, unknown>
		policy: Record<string, string>
	} | null = null
	const closers: Array<() => Promise<void>> = []

	async function adminSets(settings: Record<string, unknown>): Promise<void> {
		expect((await api(admin, 'DELETE', DEFAULTS)).status).toBe(200)
		if (Object.keys(settings).length > 0) {
			const res = await api(admin, 'POST', DEFAULTS, { settings })
			expect(res.status, JSON.stringify(res.json)).toBe(200)
		}
	}

	test.beforeAll(async ({ browser }: { browser: Browser }) => {
		const ctx = await adminContext(browser)
		admin = await ctx.newPage()
		closers.push(() => ctx.close())
		snapshot = await applyThemeState(admin, { tokenSet: 'zuiddrecht' })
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
		if (admin && before !== null) {
			await api(admin, 'DELETE', DEFAULTS)
			const kept: Record<string, string> = {}
			for (const [key, value] of Object.entries(before.policy)) {
				if (value !== 'free') kept[key] = value
			}
			await api(admin, 'POST', DEFAULTS, {
				settings: { ...before.defaults, personalPolicy: kept },
			})
			if (snapshot !== null) await restoreThemeState(admin, snapshot)
		}
		for (const close of closers.reverse()) await close()
	})

	test.beforeEach(async () => {
		await anna.goto(FILES, { waitUntil: 'domcontentloaded' })
		expect((await api(anna, 'DELETE', SETTINGS)).status).toBe(200)
	})

	test("no policy leaves every key free, and a person's pins still win over the administrator's", async () => {
		// GIVEN an install where nobody set a personal policy, and the administrator pinned Files.
		await adminSets({ pinned: ['files'] })
		const read = await api(anna, 'GET', SETTINGS)
		// THEN every personal key reads as free…
		const policy = read.json.policy as Record<string, string>
		expect(Object.keys(policy).length).toBeGreaterThan(0)
		for (const [key, value] of Object.entries(policy)) {
			expect(value, `policy of ${key}`).toBe('free')
		}
		// …AND Anna's own pins win over the administrator's.
		const saved = await api(anna, 'POST', SETTINGS, {
			settings: { pinned: ['activity'] },
		})
		expect(saved.status).toBe(200)
		await anna.goto(FILES, { waitUntil: 'domcontentloaded' })
		await expect
			.poll(() => pinsOf(anna), { timeout: 30_000 })
			.toEqual(['activity'])
	})

	test('a drag onto the pins is refused with 403 when the pins are fixed, and her stored pins do not change', async () => {
		// GIVEN Anna pinned Activity and the administrator pinned Files and made pinned fixed.
		await adminSets({ pinned: ['files'] })
		expect(
			(
				await api(anna, 'POST', SETTINGS, {
					settings: { pinned: ['activity'] },
				})
			).status,
		).toBe(200)
		const stored = (await api(anna, 'GET', SETTINGS)).json.overrides?.pinned
		expect(stored).toEqual(['activity'])
		await adminSets({ pinned: ['files'], personalPolicy: { pinned: 'fixed' } })

		// WHEN she drags Dashboard to the pins (the drop posts the new pin list).
		const dropped = await api(anna, 'POST', PINS, {
			pins: ['activity', 'dashboard'],
		})

		// THEN the answer is 403 and her stored pins are as they were.
		expect(dropped.status).toBe(403)
		expect(dropped.json.error).toBe('fixed')
		expect(dropped.json.pins).toEqual(['files'])
		expect((await api(anna, 'GET', SETTINGS)).json.overrides?.pinned).toEqual(
			stored,
		)
		await anna.goto(FILES, { waitUntil: 'domcontentloaded' })
		await expect.poll(() => pinsOf(anna), { timeout: 30_000 }).toEqual(['files'])
	})

	test("with the pins additive, the administrator's pins stay and only Anna's own are stored", async () => {
		// GIVEN the administrator pinned Files and Dashboard and made pinned additive,
		await adminSets({
			pinned: ['files', 'dashboard'],
			personalPolicy: { pinned: 'additive' },
		})
		// AND Anna sends the pins Activity and Files.
		const sent = await api(anna, 'POST', PINS, { pins: ['activity', 'files'] })
		expect(sent.status, JSON.stringify(sent.json)).toBe(200)

		// THEN her stored pins are Activity only…
		const read = await api(anna, 'GET', SETTINGS)
		expect(read.json.overrides?.pinned).toEqual(['activity'])
		// …AND her menu pins the administrator's two, then hers.
		expect(read.json.effective.pinned).toEqual([
			'files',
			'dashboard',
			'activity',
		])
		await anna.goto(FILES, { waitUntil: 'domcontentloaded' })
		await expect
			.poll(async () => (await pinsOf(anna)).join(','), { timeout: 30_000 })
			.toBe('files,dashboard,activity')
	})

	test('a changed policy is written to the audit trail', async () => {
		// GIVEN pinned is free,
		await adminSets({})
		expect(
			(
				await api(admin, 'POST', DEFAULTS, {
					settings: { personalPolicy: null },
				})
			).status,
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
