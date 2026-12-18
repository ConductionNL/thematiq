/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Shared helpers for the nldesign DEEP data-dependent theming workflows.
 *
 * These workflows mutate GLOBAL instance theming state (the generated
 * css/custom-overrides.css file, the nldesign.token_set / hide_slogan /
 * show_menu_labels app config). Every spec MUST snapshot the prior state in
 * beforeAll and RESTORE it in afterAll so the dev instance is never left
 * themed. The helpers below centralise that snapshot/restore via the same
 * admin-authenticated HTTP endpoints the editor UI uses.
 */
import { type Page, expect } from '@playwright/test'

// Nextcloud's global OC helper is available in the browser context (page.evaluate).
declare const OC: { generateUrl: (path: string) => string; requestToken: string }

export const THEMING_URL = '/settings/admin/theming'

/** Read the CSRF request token from the loaded admin page. */
export async function requestToken(page: Page): Promise<string> {
	const token = await page.evaluate(
		() =>
			(window as unknown as { OC: { requestToken: string } }).OC.requestToken,
	)
	if (!token) {
		throw new Error('Could not read OC.requestToken — page not authenticated?')
	}
	return token
}

/** The admin password global-setup logs in with. */
const ADMIN_PASS = process.env.NC_ADMIN_PASS ?? 'admin'

/**
 * Confirm the admin password for this session, as Nextcloud's own password
 * dialog does (POST /login/confirm).
 *
 * Creating and deleting users and groups through the provisioning API is
 * behind Nextcloud's password confirmation, which lapses 30 minutes after the
 * session last confirmed. Every test shares the one session global-setup logs
 * in, so on a run that takes longer than that every such call answered 403
 * "Password confirmation is required". Call this right before those calls.
 */
export async function confirmAdminPassword(page: Page): Promise<void> {
	const status = await page.evaluate(async (password) => {
		const r = await fetch(OC.generateUrl('/login/confirm'), {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				requesttoken: OC.requestToken,
			},
			body: JSON.stringify({ password }),
		})
		return r.status
	}, ADMIN_PASS)
	expect(status, 'confirming the admin password').toBe(200)
}

/**
 * Open the admin theming page and wait for the token editor to mount.
 *
 * The editor mounts via an async fetch after OC is ready. Rewriting
 * custom-overrides.css (which earlier tests do) changes the CSS bundle hash and
 * can trigger a Nextcloud SCSS recompile on the next load, so the mount is given
 * a generous timeout and one retry to absorb that transient slowness.
 */
export async function openTheming(
	page: Page,
	tab: ThemingTab = 'general',
): Promise<void> {
	// The page is in tabs (REQ-ASET-101): a control on another tab than
	// General is only visible and clickable with that tab in the fragment.
	// Going to the same page with a fragment only moves the fragment; the
	// page has to load again so its controls show the stored values.
	const before = page.url().split('#')[0]
	await page.goto(tab === 'general' ? THEMING_URL : THEMING_URL + '#' + tab)
	if (tab !== 'general' && page.url().split('#')[0] === before) {
		await page.reload()
	}
	await page.waitForLoadState('domcontentloaded')
	await page.waitForFunction(
		() => typeof (window as unknown as { OC?: unknown }).OC !== 'undefined',
		null,
		{ timeout: 30_000 },
	)
	// The editor sits in Components and tokens (#tokens); on another tab it mounts hidden.
	const state = tab === 'tokens' ? 'visible' : 'attached'
	try {
		await page.waitForSelector('#nldesign-token-editor .nldesign-token-editor', {
			state,
			timeout: 30_000,
		})
	} catch {
		// Absorb a transient recompile/mount delay with one reload + longer wait.
		await page.reload()
		await page.waitForLoadState('domcontentloaded')
		await page.waitForSelector('#nldesign-token-editor .nldesign-token-editor', {
			state,
			timeout: 30_000,
		})
	}
}

/** The tabs of the admin Theming page, by their URL fragment (js/admin-tabs.js). */
export type ThemingTab =
	| 'general'
	| 'nextcloud'
	| 'sets'
	| 'layout'
	| 'typography'
	| 'tokens'
	| 'groups'
	| 'log'

/**
 * Press Save in the row under the strip, which puts the Layout panel's waiting
 * choices live (REQ-ASET-105).
 *
 * @param page The Playwright page, on #layout.
 */
export async function saveLayout(page: Page): Promise<void> {
	await page.locator('#thematiq-tab-actions .thematiq-layout-panel__save').click()
}

/**
 * Open one of the token editor's tabs and wait until its panel is the open one.
 *
 * js/playground.js lifts the editor's tab strip out of #nldesign-token-editor
 * into the selector above the preview, and opens the Content area tab rather
 * than the first one. A test that needs one tab's rows therefore opens that tab
 * itself instead of assuming which one is open.
 *
 * The playground builds after the editor has rendered, and on building clicks
 * the tab it wants. A click made before that would be undone, so this waits for
 * the build first — the preview names its open tab once it has run. On a page
 * where the playground does not load the attribute never appears, and the
 * editor's own tab handler does the switching.
 *
 * @param page The Playwright page, on the theming settings.
 * @param tab The tab id: login, content, status or typography.
 */
export async function openTokenTab(page: Page, tab: string): Promise<void> {
	await page
		.locator('#nldesign-preview[data-pg-tab]')
		.waitFor({ state: 'attached', timeout: 10_000 })
		.catch(() => {})
	await page.locator(`.nldesign-tab-btn[data-tab="${tab}"]`).click()
	await expect(
		page.locator(`.nldesign-tab-panel[data-panel="${tab}"]`),
	).toHaveClass(/\bactive\b/)
}

/**
 * The `?tokenSet=` query that names whose overrides a call reads or writes.
 *
 * Overrides are stored per design system, not per set: every nldesign set
 * (Amsterdam, Zuiddrecht, ...) shares one file, the stock set has its own.
 * Without a name the call follows the ACTIVE set, so a spec that switches sets
 * and restores overrides afterwards must name the set it captured them for, or
 * it restores the wrong file and leaves its writes in the other one.
 */
function overridesQuery(tokenSet?: string): string {
	return tokenSet === undefined ? '' : '?tokenSet=' + encodeURIComponent(tokenSet)
}

/**
 * Fetch the persisted custom token overrides from the backend (GET /settings/overrides).
 *
 * @param page The Playwright page.
 * @param token The request token.
 * @param tokenSet The set whose overrides to read; the active set when left out.
 */
export async function getOverrides(
	page: Page,
	token: string,
	tokenSet?: string,
): Promise<Record<string, string>> {
	return await page.evaluate(
		async ({ t, q }) => {
			const r = await fetch(
				OC.generateUrl('/apps/thematiq/settings/overrides') + q,
				{
					headers: { requesttoken: t },
				},
			)
			const j = await r.json()
			return j.overrides || {}
		},
		{ t: token, q: overridesQuery(tokenSet) },
	)
}

/**
 * Persist a full override map (POST /settings/overrides). Fully replaces the file.
 *
 * @param page The Playwright page.
 * @param token The request token.
 * @param overrides The complete map to store.
 * @param tokenSet The set whose overrides to write; the active set when left out.
 */
export async function setOverrides(
	page: Page,
	token: string,
	overrides: Record<string, string>,
	tokenSet?: string,
): Promise<void> {
	const res = await page.evaluate(
		async ({ t, ov, ts }) => {
			const r = await fetch(
				OC.generateUrl('/apps/thematiq/settings/overrides'),
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/json', requesttoken: t },
					body: JSON.stringify(
						ts === null
							? { overrides: ov }
							: { overrides: ov, tokenSet: ts },
					),
				},
			)
			return { status: r.status, body: await r.json() }
		},
		{ t: token, ov: overrides, ts: tokenSet ?? null },
	)
	expect(res.status, `setOverrides should 200, got ${res.status}`).toBe(200)
	expect(res.body.status).toBe('ok')
}

/**
 * Resolve a static asset URL under this app's web root, as the running
 * Nextcloud itself would build it.
 *
 * The path must NOT be hardcoded. `/custom_apps/nldesign/...` is only correct
 * on the docker dev image, where apps live in `custom_apps/`; CI checks the app
 * out into `apps/nldesign`, where that URL matches nothing on disk, falls
 * through the front controller into index.php, matches no route, and comes back
 * as an HTML 404. To an `expect(res.ok())` that is indistinguishable from the
 * asset being missing, and the spec reports it as a broken file rather than a
 * wrong URL. `OC.filePath()` is the platform's own resolver and is right in
 * both layouts.
 */
export async function appAssetUrl(
	page: Page,
	type: string,
	file: string,
): Promise<string> {
	return page.evaluate(
		({ t, f }) =>
			(
				window as unknown as {
					OC: { filePath: (a: string, t: string, f: string) => string }
				}
			).OC.filePath('thematiq', t, f),
		{ t: type, f: file },
	)
}

/**
 * Read the raw served custom-overrides.css (the actual generated file).
 *
 * The file is written to app data and served by the `runtimeFile#serve`
 * route (#811), never from the app folder, so `appAssetUrl()` cannot reach it.
 */
export async function getServedOverrideCss(page: Page): Promise<string> {
	// The file the active set reads: custom-overrides.css for a set on a
	// design system, custom-overrides-<set>.css for one on `none` (the stock
	// set among them). The page links it; the shared file is the fallback.
	const url = await page.evaluate(() => {
		const linked = document.querySelector<HTMLLinkElement>(
			'link[href*="/runtime/css/custom-overrides"]',
		)
		return linked !== null
			? linked.href
			: (
					window as unknown as {
						OC: { generateUrl: (p: string) => string }
					}
				).OC.generateUrl('/apps/thematiq/runtime/css/custom-overrides.css')
	})
	const res = await page.request.get(url)
	expect(
		res.ok(),
		`custom-overrides.css should be served (${url}, HTTP ${res.status()})`,
	).toBeTruthy()
	return await res.text()
}

/**
 * Read the active token set from the public capability, the supported read
 * path for scripts (GET /settings/tokenset was removed for #664).
 */
export async function getTokenSet(page: Page, token: string): Promise<string> {
	return await page.evaluate(async (t) => {
		const r = await fetch('/ocs/v2.php/cloud/capabilities?format=json', {
			headers: { requesttoken: t, 'OCS-APIRequest': 'true' },
		})
		const j = await r.json()
		return j.ocs.data.capabilities.nldesign.tokenSet.id
	}, token)
}

/** Set the active token set (POST /settings/tokenset). */
export async function setTokenSet(
	page: Page,
	token: string,
	tokenSet: string,
): Promise<void> {
	// The page may still be loading after a navigation or a reload the caller
	// triggered (theming-sync's finally block runs straight after a set change);
	// OC only exists once core's scripts have run.
	await page.waitForFunction(
		() => typeof (window as any).OC?.generateUrl === 'function',
	)
	const res = await page.evaluate(
		async ({ t, ts }) => {
			const r = await fetch(
				OC.generateUrl('/apps/thematiq/settings/tokenset'),
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/json', requesttoken: t },
					body: JSON.stringify({ tokenSet: ts }),
				},
			)
			return { status: r.status, body: await r.json() }
		},
		{ t: token, ts: tokenSet },
	)
	expect(res.status).toBe(200)
	expect(res.body.status).toBe('ok')
}

/** Set the hide-slogan boolean app setting (POST /settings/slogan). */
export async function setSlogan(
	page: Page,
	token: string,
	hideSlogan: boolean,
): Promise<void> {
	const res = await page.evaluate(
		async ({ t, v }) => {
			const r = await fetch(OC.generateUrl('/apps/thematiq/settings/slogan'), {
				method: 'POST',
				headers: { 'Content-Type': 'application/json', requesttoken: t },
				body: JSON.stringify({ hideSlogan: v }),
			})
			return { status: r.status, body: await r.json() }
		},
		{ t: token, v: hideSlogan },
	)
	expect(res.status).toBe(200)
	expect(res.body.status).toBe('ok')
}

/**
 * Set "Show titles in the top bar", the menu setting that took over the older
 * show-menu-labels option (apps-menu-show-titles), through the menu defaults.
 */
export async function setMenuLabels(
	page: Page,
	token: string,
	show: boolean,
): Promise<void> {
	const res = await page.evaluate(
		async ({ t, v }) => {
			const r = await fetch(
				OC.generateUrl('/apps/thematiq/app-menu/defaults'),
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/json', requesttoken: t },
					body: JSON.stringify({ settings: { topBarTitles: v } }),
				},
			)
			return { status: r.status, body: await r.json() }
		},
		{ t: token, v: show },
	)
	expect(res.status).toBe(200)
	expect(res.body.defaults.topBarTitles).toBe(show)
}

/** Read the live computed value of a CSS custom property on the document root. */
export async function liveCssVar(page: Page, name: string): Promise<string> {
	return await page.evaluate(
		(n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(),
		name,
	)
}

/** One entry of the per-group theming mapping. */
export type GroupTokenSet = { group: string; tokenSet: string }

/** A token-set offer made by `offerTokenSets`, and what to put back. */
export type TokenSetOffer = { previousMapping: GroupTokenSet[]; groups: string[] }

/** Replace the whole per-group theming mapping (POST /settings/group-theming). */
export async function setGroupMapping(
	page: Page,
	token: string,
	mapping: GroupTokenSet[],
): Promise<void> {
	const res = await page.evaluate(
		async ({ t, m }) => {
			const r = await fetch(
				OC.generateUrl('/apps/thematiq/settings/group-theming'),
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/json', requesttoken: t },
					body: JSON.stringify({ mapping: m }),
				},
			)
			return { status: r.status, body: await r.json() }
		},
		{ t: token, m: mapping },
	)
	expect(res.status, JSON.stringify(res.body)).toBe(200)
}

/**
 * Make shipped token sets selectable in the admin dropdown.
 *
 * The dropdown offers only `TokenSetService::SELECTABLE_SHIPPED_SETS` (today
 * `nextcloud` alone), plus the active set, imported `custom-*` sets and any set
 * a per-group mapping points at. See openspec/specs/token-sets/spec.md,
 * "Only Fully Functional Brands Are Selectable". A spec that drives the
 * dropdown to a shipped brand therefore has to establish that precondition
 * first, and the mapping is the one path that does not change what the admin
 * running the test sees: each set is mapped to a fresh, empty group.
 *
 * Returns what `withdrawTokenSetOffer` needs to put the instance back.
 */
export async function offerTokenSets(
	page: Page,
	token: string,
	tokenSets: string[],
): Promise<TokenSetOffer> {
	const previousMapping = await page.evaluate(async (t) => {
		const r = await fetch(
			OC.generateUrl('/apps/thematiq/settings/group-theming'),
			{ headers: { requesttoken: t } },
		)
		return ((await r.json()).mapping ?? []) as GroupTokenSet[]
	}, token)

	const suffix = Date.now().toString(36)
	const groups = tokenSets.map((set) => `e2e-offer-${set}-${suffix}`)
	await confirmAdminPassword(page)
	for (const group of groups) {
		const status = await page.evaluate(
			async ({ t, g }) => {
				const r = await fetch('/ocs/v2.php/cloud/groups?format=json', {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
						'OCS-APIRequest': 'true',
						requesttoken: t,
					},
					body: JSON.stringify({ groupid: g }),
				})
				return r.status
			},
			{ t: token, g: group },
		)
		expect(status, `creating the offer group ${group}`).toBe(200)
	}

	await setGroupMapping(page, token, [
		...previousMapping,
		...tokenSets.map((tokenSet, i) => ({ group: groups[i], tokenSet })),
	])

	return { previousMapping, groups }
}

/** Undo `offerTokenSets`: restore the mapping, then delete the offer groups. */
export async function withdrawTokenSetOffer(
	page: Page,
	token: string,
	offer: TokenSetOffer,
): Promise<void> {
	await setGroupMapping(page, token, offer.previousMapping)
	await confirmAdminPassword(page)
	for (const group of offer.groups) {
		await page.evaluate(
			async ({ t, g }) => {
				await fetch(
					`/ocs/v2.php/cloud/groups/${encodeURIComponent(g)}?format=json`,
					{
						method: 'DELETE',
						headers: { 'OCS-APIRequest': 'true', requesttoken: t },
					},
				)
			},
			{ t: token, g: group },
		)
	}
}
