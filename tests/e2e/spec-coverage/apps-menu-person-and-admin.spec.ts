/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The apps menu as the administrator sets it and as a person changes it
 * (openspec/specs/apps-menu-settings): a person's own switches and pins win
 * over the administrator's defaults, the theming stays the administrator's,
 * a fixed key or an additive list keeps the administrator's value, the
 * classic style leaves Nextcloud's menu alone, and the fold sits where the
 * columns and rows put it.
 *
 * Anna is the non-admin fixture user; Bob is an account this spec makes and
 * removes, who follows the administrator in everything. The administrator's
 * defaults and policy are put back in afterAll, Anna's own settings after each
 * test.
 *
 *   @e2e apps-menu-settings::a-persons-switch-wins-over-the-administrators-default
 *   @e2e apps-menu-settings::a-person-turns-the-create-row-back-on
 *   @e2e apps-menu-settings::a-persons-pins-win-the-theming-is-the-administrators
 *   @e2e apps-menu-settings::a-person-resets-their-menu-items
 *   @e2e apps-menu-settings::a-fixed-order-wins-over-the-persons
 *   @e2e apps-menu-settings::five-pins-in-total
 *   @e2e apps-menu-settings::an-app-the-administrator-hid-stays-hidden
 *   @e2e apps-menu-settings::the-administrators-pins-are-locked
 *   @e2e apps-menu-settings::a-fixed-switch-is-read-only
 *   @e2e apps-menu-settings::a-person-on-the-classic-menu
 *   @e2e apps-menu-settings::the-classic-style-leaves-the-bar-alone
 *   @e2e apps-menu-settings::the-classic-header-loses-the-button-too
 *   @e2e apps-menu-settings::four-columns-of-two-rows
 *   @e2e apps-menu-settings::folded-apps-behind-more-with-room-to-spare
 *   @e2e apps-menu-settings::no-folded-apps
 *
 * @spec openspec/specs/apps-menu-settings/spec.md
 */
import {
	test,
	expect,
	request,
	type APIRequestContext,
	type Browser,
	type Locator,
	type Page,
} from '@playwright/test'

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
const FILES = '/index.php/apps/files/'
const RUN = Date.now().toString(36).slice(-6)
const BOB = `e2ebob${RUN}`
const BOB_PASS = 'thematiq-e2e-bob-password'

const grid = (page: Page): Locator =>
	page.locator('.app-menu__grid[data-thematiq-app-menu]')
const pins = (page: Page): Locator =>
	page.locator('#header nav.thematiq-app-pins a[data-thematiq-pin]')
const quickAdd = (page: Page): Locator =>
	page.locator('#header .header-end > .thematiq-quick-add')
const createRow = (page: Page): Locator =>
	grid(page).locator(
		':scope > [data-thematiq-row="create"]:not([data-thematiq-folded])',
	)
const toggle = (page: Page): Locator =>
	grid(page).locator(
		':scope > [data-thematiq-row="toggle"]:not([data-thematiq-folded]) > button',
	)
const dialog = (page: Page): Locator => page.locator('dialog.thematiq-menu-settings')

/** The entries drawn before More, in screen order, by key. */
async function onScreen(page: Page): Promise<string[]> {
	return grid(page).evaluate((el) =>
		Array.from(el.querySelectorAll(':scope > a.app-item'))
			.filter(
				(a) =>
					!a.hasAttribute('data-thematiq-folded')
					&& !a.hasAttribute('data-thematiq-outlined'),
			)
			.sort(
				(a, b) =>
					Number((a as HTMLElement).style.order)
					- Number((b as HTMLElement).style.order),
			)
			.map(
				(a) =>
					a.getAttribute('data-thematiq-external')
					|| (/\/apps\/([a-z0-9_]+)/.exec(a.getAttribute('href') || '')
						|| [])[1]
					|| '',
			),
	)
}

/** The pinned apps in the top bar, in order. */
async function pinned(page: Page): Promise<string[]> {
	return pins(page).evaluateAll((els) =>
		els.map((el) => el.getAttribute('data-thematiq-pin') || ''),
	)
}

async function openMenu(page: Page): Promise<void> {
	await page.locator('.app-menu__waffle').click()
	await expect(grid(page)).toBeVisible()
}

async function closeMenu(page: Page): Promise<void> {
	await page.keyboard.press('Escape')
	await expect(grid(page)).toBeHidden()
}

/** Open Files and wait for the workplace menu to be drawn. */
async function openFiles(page: Page): Promise<void> {
	await page.goto(FILES, { waitUntil: 'domcontentloaded' })
	await expect(page.locator('.app-menu__waffle')).toBeVisible({ timeout: 30_000 })
}

async function post(
	page: Page,
	path: string,
	settings: Record<string, unknown>,
): Promise<void> {
	const res = await api(page, 'POST', path, { settings })
	expect(res.status, `${path} ${JSON.stringify(res.json)}`).toBe(200)
}

/** An external app entry for the administrator's defaults. */
const external = (id: string, title: string) => ({
	id,
	title,
	payoff: '',
	url: `https://${id}.example.org`,
	icon: { library: 'link' },
	visible: true,
	order: 0,
})

async function adminApi(): Promise<APIRequestContext> {
	return request.newContext({
		baseURL: test.info().project.use.baseURL,
		httpCredentials: {
			username: process.env.NC_ADMIN_USER ?? 'admin',
			password: process.env.NC_ADMIN_PASS ?? 'admin',
			send: 'always',
		},
		storageState: { cookies: [], origins: [] },
		extraHTTPHeaders: { 'OCS-APIRequest': 'true', Accept: 'application/json' },
	})
}

test.describe("the apps menu: the administrator's defaults and a person's own", () => {
	test.describe.configure({ mode: 'serial', timeout: 180_000 })

	let snapshot: ThemeSnapshot | null = null
	let before: {
		defaults: Record<string, unknown>
		policy: Record<string, string>
	} | null = null
	let admin: Page
	let anna: Page
	let bob: Page
	const closers: Array<() => Promise<void>> = []

	/** Store the administrator's defaults (the rest stays shipped). */
	async function adminSets(settings: Record<string, unknown>): Promise<void> {
		const res = await api(admin, 'DELETE', DEFAULTS)
		expect(res.status).toBe(200)
		if (Object.keys(settings).length > 0) {
			await post(admin, DEFAULTS, settings)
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

		const ocs = await adminApi()
		const made = await ocs.post('/ocs/v2.php/cloud/users?format=json', {
			form: { userid: BOB, password: BOB_PASS },
		})
		expect(made.ok(), `user ${BOB}: ${made.status()}`).toBe(true)
		await ocs.dispose()
		const b = await loginAs(browser, BOB, BOB_PASS)
		bob = b.page
		closers.push(b.close)
	})

	test.afterAll(async () => {
		if (admin && before !== null) {
			await api(admin, 'DELETE', DEFAULTS)
			const free: Record<string, string> = {}
			for (const [key, value] of Object.entries(before.policy)) {
				if (value !== 'free') {
					free[key] = value
				}
			}
			await api(admin, 'POST', DEFAULTS, {
				settings: { ...before.defaults, personalPolicy: free },
			})
			if (snapshot !== null) {
				await restoreThemeState(admin, snapshot)
			}
		}
		for (const close of closers.reverse()) {
			await close()
		}
		const ocs = await adminApi()
		await ocs.delete(`/ocs/v2.php/cloud/users/${BOB}`, {
			failOnStatusCode: false,
		})
		await ocs.dispose()
	})

	test.beforeEach(async () => {
		for (const page of [anna, bob]) {
			await openFiles(page)
			expect((await api(page, 'DELETE', SETTINGS)).status).toBe(200)
		}
	})

	test("a person's Create button and Create row win over the administrator's off", async () => {
		// GIVEN the administrator switched the Create button and the Create row off for everyone,
		await adminSets({ showCreateButton: false, showCreateRow: false })
		// AND Anna switched both on for herself.
		await post(anna, SETTINGS, { showCreateButton: true, showCreateRow: true })

		// THEN Anna gets the Quick add button and the Create row…
		await openFiles(anna)
		await expect(quickAdd(anna)).toBeVisible({ timeout: 15_000 })
		await openMenu(anna)
		await expect(createRow(anna)).toBeVisible({ timeout: 15_000 })
		await closeMenu(anna)

		// …AND Bob gets neither.
		await openFiles(bob)
		await openMenu(bob)
		await bob.waitForTimeout(1_000)
		await expect(createRow(bob)).toHaveCount(0)
		await expect(quickAdd(bob)).toHaveCount(0)
		await closeMenu(bob)
	})

	test("a person's pins win; the columns and the shape stay the administrator's", async () => {
		// GIVEN 3 columns, square items and Files pinned for everyone,
		await adminSets({ columns: 3, shape: 'square', pinned: ['files'] })
		// AND Anna pinned Activity for herself (and asked for round items, which is not hers to choose).
		await post(anna, SETTINGS, { pinned: ['activity'] })
		const refused = await api(anna, 'POST', SETTINGS, {
			settings: { shape: 'round', columns: 5 },
		})
		expect(refused.json?.effective?.shape ?? 'square').toBe('square')

		await openFiles(anna)
		await expect.poll(() => pinned(anna)).toEqual(['activity'])
		await openMenu(anna)
		await expect(grid(anna)).toHaveAttribute('data-thematiq-shape', 'square')
		expect(
			await grid(anna).evaluate((el) =>
				getComputedStyle(el)
					.getPropertyValue('--thematiq-app-menu-columns')
					.trim(),
			),
		).toBe('3')
		await closeMenu(anna)

		// Bob's menu has Files pinned.
		await openFiles(bob)
		await expect.poll(() => pinned(bob)).toEqual(['files'])
	})

	test("a person who pinned nothing gets the administrator's pin back after Reset", async () => {
		// GIVEN the administrator pinned Activity and Anna pinned nothing for herself.
		await adminSets({ pinned: ['activity'] })
		await post(anna, SETTINGS, { pinned: [] })
		await openFiles(anna)
		await anna.waitForTimeout(500)
		expect(await pinned(anna)).toEqual([])

		// WHEN she resets in Menu settings.
		await openMenu(anna)
		await grid(anna).locator('.thematiq-app-menu__settings').click()
		await expect(dialog(anna)).toBeVisible()
		anna.once('dialog', (confirm) => confirm.accept())
		const reload = anna.waitForEvent('load')
		await dialog(anna).locator('[data-part="reset"]').click()
		await reload

		// THEN Activity is pinned in her menu again.
		await expect(anna.locator('.app-menu__waffle')).toBeVisible({
			timeout: 30_000,
		})
		await expect.poll(() => pinned(anna)).toEqual(['activity'])
	})

	test("a fixed order wins over the person's, and a free one gives hers back", async () => {
		// GIVEN Anna had saved the order Activity, Files,
		await adminSets({ order: ['files', 'activity'] })
		await post(anna, SETTINGS, { order: ['activity', 'files'] })
		// AND the administrator set Files, Activity and made order fixed.
		await post(admin, DEFAULTS, { personalPolicy: { order: 'fixed' } })
		// While fixed, she cannot store another order of her own.
		expect(
			(
				await api(anna, 'POST', SETTINGS, {
					settings: { order: ['photos', 'files'] },
				})
			).status,
		).toBe(400)

		await openFiles(anna)
		await openMenu(anna)
		expect((await onScreen(anna)).slice(0, 2)).toEqual(['files', 'activity'])
		await closeMenu(anna)

		// WHEN the administrator makes order free again, THEN her own order is back.
		await post(admin, DEFAULTS, { personalPolicy: { order: 'free' } })
		await openFiles(anna)
		await openMenu(anna)
		expect((await onScreen(anna)).slice(0, 2)).toEqual(['activity', 'files'])
		await closeMenu(anna)
	})

	test("an additive pin list keeps the administrator's four and adds one of hers; hidden apps add up; the administrator's pins are locked in the dialog", async () => {
		// GIVEN the administrator pinned four apps, hid Photos, and made both lists additive.
		const four = ['files', 'dashboard', 'planninq', 'openregister']
		await adminSets({
			pinned: four,
			hidden: ['photos'],
			personalPolicy: { pinned: 'additive', hidden: 'additive' },
		})
		// WHEN Anna pins Activity and Office, and sends Activity as her only hidden app.
		await post(anna, SETTINGS, { pinned: ['activity', 'office'] })
		await post(anna, SETTINGS, { hidden: ['activity'] })

		// THEN her menu pins the four and Activity only: five in total.
		await openFiles(anna)
		await expect
			.poll(async () => (await pinned(anna)).sort())
			.toEqual([...four, 'activity'].sort())
		// AND it hides Photos and Activity.
		await openMenu(anna)
		// Every entry the menu holds, More opened: a hidden app stays folded even then.
		if ((await toggle(anna).count()) > 0) {
			await toggle(anna).click()
		}
		const keys = await onScreen(anna)
		expect(keys).not.toContain('photos')
		expect(keys).not.toContain('activity')
		expect(keys).toContain('files')

		// AND in Menu settings an administrator's pin is listed first and offers no unpin.
		await grid(anna).locator('.thematiq-app-menu__settings').click()
		await expect(dialog(anna)).toBeVisible()
		const pinButtons = dialog(anna).locator(
			'[data-key] [data-part="pin"][aria-pressed="true"]',
		)
		await expect(pinButtons.first()).toBeVisible()
		const firstPinned = await pinButtons
			.first()
			.evaluate((el) => el.closest('[data-key]')?.getAttribute('data-key'))
		expect(four).toContain(firstPinned)
		const files = dialog(anna).locator('[data-key="files"] [data-part="pin"]')
		await expect(files).toHaveAttribute('aria-pressed', 'true')
		await expect(files).toBeDisabled()
		await expect(files).toHaveAttribute('title', 'Set by the administrator')
		// Her own pin is hers to take off.
		await expect(
			dialog(anna).locator('[data-key="activity"] [data-part="pin"]'),
		).toBeEnabled()
		await dialog(anna).locator('[data-part="cancel"]').click()
		await expect(dialog(anna)).toHaveCount(0)
	})

	test('a fixed switch is read-only in Menu settings', async () => {
		// GIVEN showCreateRow is fixed.
		await adminSets({ personalPolicy: { showCreateRow: 'fixed' } })
		// WHEN Anna opens Menu settings, Configuration.
		await openFiles(anna)
		await openMenu(anna)
		await grid(anna).locator('.thematiq-app-menu__settings').click()
		await expect(dialog(anna)).toBeVisible()
		await dialog(anna)
			.locator('#thematiq-menu-settings-tab-configuration')
			.click()
		// THEN the Create row switch is disabled, with the note that the administrator set it.
		const row = dialog(anna)
			.locator('.thematiq-menu-settings__toggle')
			.filter({
				has: anna.locator('#thematiq-menu-settings-switch-showCreateRow'),
			})
		await expect(
			anna.locator('#thematiq-menu-settings-switch-showCreateRow'),
		).toBeDisabled()
		await expect(row).toContainText('Set by the administrator')
		// The Create button switch, free, is not.
		await expect(
			anna.locator('#thematiq-menu-settings-switch-showCreateButton'),
		).toBeEnabled()
		await dialog(anna).locator('[data-part="cancel"]').click()
	})

	test('the classic menu for everyone: no apps menu script, stylesheet or shape, and no contacts button', async () => {
		// GIVEN the classic menu for everyone, and the contacts menu off for everyone.
		await adminSets({ style: 'classic', showContactsMenu: false })

		// WHEN a person who is not an administrator opens Files.
		const loaded: string[] = []
		const listen = (r: { url: () => string }) => loaded.push(r.url())
		anna.on('request', listen)
		await anna.goto(FILES, { waitUntil: 'load' })
		await expect(anna.locator('#header')).toBeVisible()
		await anna.waitForTimeout(1_000)
		anna.off('request', listen)

		// THEN the apps menu script and stylesheet do not load…
		expect(loaded.filter((u) => /\/thematiq\/js\/app-menu\.js/.test(u))).toEqual(
			[],
		)
		expect(
			loaded.filter((u) => /\/thematiq\/css\/app-menu[^/]*\.css/.test(u)),
		).toEqual([])
		await expect(
			anna.locator('script[src*="/thematiq/js/app-menu.js"]'),
		).toHaveCount(0)
		// …the page root carries no shape…
		expect(
			await anna.evaluate(() =>
				document.documentElement.hasAttribute('data-thematiq-shape'),
			),
		).toBe(false)
		await expect(grid(anna)).toHaveCount(0)
		// …AND Nextcloud's header has no contacts menu button.
		await expect(anna.locator('#header #contactsmenu')).toBeHidden()
		await expect(
			anna.getByRole('button', { name: 'Search contacts' }),
		).toHaveCount(0)

		// CONTROL: with the workplace menu back, the script loads and the root carries the shape.
		await adminSets({})
		await openFiles(anna)
		await expect(
			anna.locator('script[src*="/thematiq/js/app-menu.js"]'),
		).toHaveCount(1)
		expect(
			await anna.evaluate(() =>
				document.documentElement.getAttribute('data-thematiq-shape'),
			),
		).toBe('round')
		await expect(anna.locator('#header #contactsmenu')).toBeVisible()
		await expect(
			anna.getByRole('button', { name: 'Search contacts' }),
		).toHaveCount(1)
	})

	test('the shipped settings show 8 entries before More; folded apps sit behind More; none folded, no More', async () => {
		// Ten entries: the stack's seven apps and three external apps.
		const extras = [
			external('wiki', 'Wiki'),
			external('code', 'Forgejo'),
			external('chat', 'Element'),
		]
		await adminSets({ externalApps: extras })
		await openFiles(anna)
		await openMenu(anna)
		const all = await grid(anna).evaluate(
			(el) => el.querySelectorAll(':scope > a.app-item').length,
		)
		expect(all, 'more entries than the fold holds').toBeGreaterThan(8)
		// Four columns of two rows: 8 entries before More.
		expect(await onScreen(anna)).toHaveLength(8)
		await expect(toggle(anna)).toBeVisible()
		await closeMenu(anna)

		// Room to spare: 5 columns, 3 rows above the fold (15 places), two apps folded.
		await adminSets({
			externalApps: extras,
			columns: 5,
			rows: 3,
			rowsAboveFold: 3,
			folded: ['photos', 'activity'],
		})
		await openFiles(anna)
		await openMenu(anna)
		const shown = await onScreen(anna)
		expect(shown).toHaveLength(all - 2)
		expect(shown).not.toContain('photos')
		expect(shown).not.toContain('activity')
		await expect(toggle(anna)).toBeVisible()
		await toggle(anna).click()
		const after = await onScreen(anna)
		expect(after).toHaveLength(all)
		expect(after.slice(-2).sort()).toEqual(['activity', 'photos'])
		await closeMenu(anna)

		// No folded apps: all show, and no More.
		await adminSets({
			externalApps: extras,
			columns: 5,
			rows: 3,
			rowsAboveFold: 3,
		})
		await openFiles(anna)
		await openMenu(anna)
		expect(await onScreen(anna)).toHaveLength(all)
		await expect(toggle(anna)).toHaveCount(0)
		await closeMenu(anna)
	})
})
