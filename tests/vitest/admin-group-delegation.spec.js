/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin.js: the delegate toggle of each group mapping row,
 * its allowed sets as pills, and the Delegated to sub-admins card that edits
 * them, as the TqGroups board draws it (openspec/specs/per-group-theming/spec.md).
 * Harness copied from admin-group-theming.spec.js.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/per-group-theming/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** Build the minimal settings-page DOM the script expects, plus the group-theming section. */
/**
 * Stand in for Nextcloud's initial-state channel.
 *
 * js/admin.js reads its server data through `OCP.InitialState.loadState()`
 * (ADR-004), so a fixture has to hand it over the same way the settings page
 * does. The `data-*` attributes these fixtures used to carry no longer reach
 * the script, and the template no longer emits them.
 *
 * @param {object} state Initial-state keys as provided by lib/Settings/Admin.php.
 */
function installInitialState(state) {
	global.OCP = Object.assign(global.OCP || {}, {
		InitialState: {
			loadState: (app, key, fallback) =>
				Object.prototype.hasOwnProperty.call(state, key)
					? state[key]
					: fallback,
		},
	})
}

function buildDom() {
	installInitialState({
		tokenSets: [],
		currentTokenSet: 'nextcloud',
		activePreview: null,
		iconPackSource: '',
	})
	document.body.innerHTML = `
		<div id="nldesign-settings" class="section">
			<select id="nldesign-token-set-select" name="nldesign-token-set"></select>
			<span id="nldesign-design-system-badge"></span>
			<input type="checkbox" id="nldesign-hide-slogan">
			<input type="checkbox" id="nldesign-show-menu-labels">
		</div>
		<div class="nldesign-preview" id="nldesign-preview"></div>
		<div class="nldesign-group-theming" id="nldesign-group-theming">
			<div id="nldesign-group-theming-list"></div>
			<button type="button" id="nldesign-group-theming-add">Add mapping</button>
			<button type="button" id="nldesign-group-theming-save">Save</button>
			<span id="nldesign-group-theming-feedback"></span>
			<div id="nldesign-group-delegation" hidden>
				<select id="nldesign-group-delegation-group"></select>
				<div id="nldesign-group-delegation-sets"></div>
			</div>
		</div>
	`
}

/** Minimal OC / t / n globals admin.js reads at load and call time. */
function installGlobals() {
	global.t = (app, text, params) => {
		if (params === undefined) {
			return text
		}
		return Object.keys(params).reduce(
			(acc, key) => acc.replace('{' + key + '}', params[key]),
			text,
		)
	}
	global.n = (app, singular, plural, count) => (count === 1 ? singular : plural)
	global.OC = {
		generateUrl: (url) => url,
		linkTo: (app, path) => path,
		requestToken: 'test-token',
		Notification: { showTemporary: vi.fn() },
		dialogs: { confirm: vi.fn() },
	}
}

/** Route a fetch() call to canned JSON based on a URL substring and method. */
function installFetchRouter(routes) {
	global.fetch = vi.fn((url, options) => {
		const method = (options && options.method) || 'GET'
		for (const [matchUrl, matchMethod, body] of routes) {
			if (url.indexOf(matchUrl) !== -1 && method === matchMethod) {
				return Promise.resolve({
					ok: true,
					status: 200,
					json: () => Promise.resolve(body),
				})
			}
		}
		return Promise.resolve({
			ok: true,
			status: 200,
			json: () => Promise.resolve({}),
		})
	})
}

async function flush(rounds = 8) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

async function loadAdminScript() {
	vi.resetModules()
	await import('../../js/admin.js?t=' + Math.random())
	await flush()
}

const GROUPS = [
	{ id: 'gemeente-a', displayName: 'Gemeente A' },
	{ id: 'gemeente-b', displayName: 'Gemeente B' },
]
const TOKEN_SETS = [
	{ id: 'amsterdam', name: 'Amsterdam' },
	{ id: 'utrecht', name: 'Utrecht' },
]

describe('admin.js group delegation', () => {
	beforeEach(() => {
		installGlobals()
	})

	afterEach(() => {
		document.body.innerHTML = ''
		vi.restoreAllMocks()
	})

	/** The allowed sets a row shows as pills. */
	const pills = (row) =>
		Array.from(
			row.querySelectorAll('.nldesign-group-theming-allowed__pill'),
		).map((pill) => pill.textContent)
	/** The editor's checkbox for one token set. */
	const box = (value) =>
		document.querySelector(
			'#nldesign-group-delegation-sets [data-field="allowedTokenSets"][value="'
				+ value
				+ '"]',
		)

	it('shows a delegated row with its allowed sets as pills, and a locked row without', async () => {
		buildDom()
		installFetchRouter([
			[
				'/settings/group-theming',
				'GET',
				{
					mapping: [
						{
							group: 'gemeente-a',
							tokenSet: 'amsterdam',
							delegated: true,
							allowedTokenSets: ['amsterdam', 'utrecht'],
						},
						{ group: 'gemeente-b', tokenSet: 'utrecht' },
					],
					groups: GROUPS,
					tokenSets: TOKEN_SETS,
				},
			],
		])

		await loadAdminScript()

		const rows = document.querySelectorAll('.nldesign-group-theming-row')
		const toggle = rows[0].querySelector('[data-field="delegated"]')
		const label = rows[0].querySelector('label[for="' + toggle.id + '"]')
		expect(toggle.checked).toBe(true)
		expect(label.textContent).toBe('Sub-admins choose')
		const list = rows[0].querySelector('.nldesign-group-theming-allowed')
		expect(list.hidden).toBe(false)
		expect(list.getAttribute('aria-label')).toContain('subadmins')
		expect(pills(rows[0])).toEqual(['Amsterdam', 'Utrecht'])
		expect(rows[1].querySelector('[data-field="delegated"]').checked).toBe(false)
		expect(rows[1].querySelector('.nldesign-group-theming-allowed').hidden).toBe(
			true,
		)

		// The card edits the one delegated group: its sets ticked, the current one locked.
		expect(document.getElementById('nldesign-group-delegation').hidden).toBe(
			false,
		)
		const groups = document.getElementById('nldesign-group-delegation-group')
		expect(Array.from(groups.options).map((o) => o.textContent)).toEqual([
			'Gemeente A',
		])
		expect(box('amsterdam').checked).toBe(true)
		expect(box('amsterdam').disabled).toBe(true)
		expect(box('utrecht').checked).toBe(true)
		expect(box('utrecht').disabled).toBe(false)
	})

	it("names a saved row's group as text over its id, and lets a new row pick one", async () => {
		buildDom()
		installFetchRouter([
			[
				'/settings/group-theming',
				'GET',
				{
					mapping: [{ group: 'gemeente-b', tokenSet: 'utrecht' }],
					groups: GROUPS,
					tokenSets: TOKEN_SETS,
				},
			],
		])

		await loadAdminScript()

		const saved = document.querySelector('.nldesign-group-theming-row')
		expect(
			saved.querySelector('.nldesign-group-theming-name strong').textContent,
		).toBe('Gemeente B')
		expect(saved.querySelector('.nldesign-group-theming-id').textContent).toBe(
			'gemeente-b',
		)
		expect(saved.querySelector('[data-field="group"]').type).toBe('hidden')
		expect(saved.querySelector('select[data-field="group"]')).toBeNull()

		document.getElementById('nldesign-group-theming-add').click()
		const added = document.querySelectorAll('.nldesign-group-theming-row')[1]
		const search = added.querySelector(
			'input[role="combobox"][data-field="group"]',
		)
		expect(search).not.toBeNull()
		expect(added.querySelector('select[data-field="group"]')).toBeNull()
	})

	// @spec openspec/specs/per-group-theming/spec.md#scenario-an-administrator-searches-for-a-group-to-link
	it("finds a new row's group by search, leaving out groups already linked", async () => {
		buildDom()
		installFetchRouter([
			[
				'/settings/group-theming',
				'GET',
				{
					mapping: [{ group: 'gemeente-b', tokenSet: 'utrecht' }],
					groups: GROUPS,
					tokenSets: TOKEN_SETS,
				},
			],
		])

		await loadAdminScript()

		document.getElementById('nldesign-group-theming-add').click()
		const added = document.querySelectorAll('.nldesign-group-theming-row')[1]
		const search = added.querySelector('input[role="combobox"]')
		search.value = 'gemeente'
		search.dispatchEvent(new Event('input'))

		const list = document.getElementById(search.getAttribute('aria-controls'))
		expect(list.hidden).toBe(false)
		expect(search.getAttribute('aria-expanded')).toBe('true')
		const options = Array.from(list.querySelectorAll('[role="option"]')).map(
			(o) => o.textContent,
		)
		expect(options).not.toContain('Gemeente B')
		expect(options.length).toBeGreaterThan(0)
		expect(list.querySelector('[role="none"]').textContent).toContain(
			'Groups already linked are not listed.',
		)

		search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
		expect(list.hidden).toBe(true)
		expect(search.value).toBe(options[0])
	})

	// @spec openspec/specs/per-group-theming/spec.md#scenario-a-row-without-a-group-is-not-saved
	it('refuses to save while a new row has no group', async () => {
		buildDom()
		installFetchRouter([
			[
				'/settings/group-theming',
				'GET',
				{ mapping: [], groups: GROUPS, tokenSets: TOKEN_SETS },
			],
			['/settings/group-theming', 'POST', { status: 'ok', mapping: [] }],
		])

		await loadAdminScript()

		document.getElementById('nldesign-group-theming-add').click()
		document.getElementById('nldesign-group-theming-save').click()
		await Promise.resolve()

		expect(
			document.getElementById('nldesign-group-theming-feedback').textContent,
		).toBe('Choose a group for row 1.')
		const posts = global.fetch.mock.calls.filter(
			([, options]) => options && options.method === 'POST',
		)
		expect(posts).toHaveLength(0)
	})

	// @spec openspec/specs/per-group-theming/spec.md#scenario-an-administrator-delegates-a-group
	it('delegates a row starting from its current set, and saves the fields', async () => {
		buildDom()
		installFetchRouter([
			[
				'/settings/group-theming',
				'GET',
				{
					mapping: [{ group: 'gemeente-b', tokenSet: 'utrecht' }],
					groups: GROUPS,
					tokenSets: TOKEN_SETS,
				},
			],
			['/settings/group-theming', 'POST', { status: 'ok', mapping: [] }],
		])

		await loadAdminScript()

		expect(document.getElementById('nldesign-group-delegation').hidden).toBe(
			true,
		)
		const row = document.querySelector('.nldesign-group-theming-row')
		const toggle = row.querySelector('[data-field="delegated"]')
		toggle.checked = true
		toggle.dispatchEvent(new Event('change'))
		expect(row.querySelector('.nldesign-group-theming-allowed').hidden).toBe(
			false,
		)
		expect(pills(row)).toEqual(['Utrecht'])
		expect(document.getElementById('nldesign-group-delegation').hidden).toBe(
			false,
		)
		expect(box('utrecht').checked).toBe(true)
		expect(box('amsterdam').checked).toBe(false)

		document.getElementById('nldesign-group-theming-save').click()
		await flush()

		const post = global.fetch.mock.calls.find(
			(call) => call[1] && call[1].method === 'POST',
		)
		expect(JSON.parse(post[1].body).mapping).toEqual([
			{
				group: 'gemeente-b',
				tokenSet: 'utrecht',
				delegated: true,
				allowedTokenSets: ['utrecht'],
			},
		])
	})

	it('keeps the current set allowed when the row changes its set', async () => {
		buildDom()
		installFetchRouter([
			[
				'/settings/group-theming',
				'GET',
				{
					mapping: [
						{
							group: 'gemeente-a',
							tokenSet: 'amsterdam',
							delegated: true,
							allowedTokenSets: ['amsterdam'],
						},
					],
					groups: GROUPS,
					tokenSets: TOKEN_SETS,
				},
			],
			['/settings/group-theming', 'POST', { status: 'ok', mapping: [] }],
		])

		await loadAdminScript()

		const row = document.querySelector('.nldesign-group-theming-row')
		expect(box('amsterdam').disabled).toBe(true)

		const tokenSet = row.querySelector('[data-field="tokenSet"]')
		tokenSet.value = 'utrecht'
		tokenSet.dispatchEvent(new Event('change'))
		expect(box('utrecht').checked).toBe(true)
		expect(box('utrecht').disabled).toBe(true)
		expect(box('amsterdam').disabled).toBe(false)
		expect(pills(row)).toEqual(['Amsterdam', 'Utrecht'])

		// The locked current set cannot leave the list; another can.
		box('amsterdam').checked = false
		box('amsterdam').dispatchEvent(new Event('change'))
		expect(pills(row)).toEqual(['Utrecht'])
		box('amsterdam').checked = true
		box('amsterdam').dispatchEvent(new Event('change'))

		document.getElementById('nldesign-group-theming-save').click()
		await flush()

		const post = global.fetch.mock.calls.find(
			(call) => call[1] && call[1].method === 'POST',
		)
		expect(JSON.parse(post[1].body).mapping).toEqual([
			{
				group: 'gemeente-a',
				tokenSet: 'utrecht',
				delegated: true,
				allowedTokenSets: ['utrecht', 'amsterdam'],
			},
		])
	})
})
