/**
 * @vitest-environment jsdom
 *
 * The token-set apply dialog of js/admin.js, driven the way an administrator
 * does: pick another set in the dropdown, tick and untick values, Select all,
 * Cancel or Apply. The dialog compares what the page resolves today with what
 * the new set contributes, previews the ticked values inline on <html> and
 * writes only those to the overrides.
 *
 * The fixture is the one of admin-a11y.spec.js.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-set-apply-dialog/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** Build the minimal settings-page DOM the script expects, per token-set config. */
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

function buildDom(tokenSets, currentTokenSet) {
	installInitialState({
		tokenSets,
		currentTokenSet,
		activePreview: null,
		iconPackSource: '',
	})
	document.body.innerHTML = `
		<div id="nldesign-settings" class="section">
			<select id="nldesign-token-set-select" name="nldesign-token-set">
				${tokenSets.map((ts) => `<option value="${ts.id}" data-design-system="nldesign"${ts.id === currentTokenSet ? ' selected' : ''}>${ts.name}</option>`).join('')}
			</select>
			<span id="nldesign-design-system-badge"></span>
			<input type="checkbox" id="nldesign-hide-slogan">
			<input type="checkbox" id="nldesign-show-menu-labels">
		</div>
		<div class="nldesign-preview" id="nldesign-preview"></div>
		<div class="nldesign-app-theming" id="nldesign-app-theming">
			<div id="nldesign-app-theming-list"></div>
			<span id="nldesign-app-theming-count"></span>
			<button type="button" id="nldesign-app-theming-more" aria-controls="nldesign-app-theming-list" hidden>Show more</button>
			<button type="button" id="nldesign-app-theming-save">Save</button>
			<span id="nldesign-app-theming-feedback"></span>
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

/**
 * Flush pending promise chains. A `setTimeout(0)` macrotask boundary drains
 * every microtask queued before it, so a handful of iterations is enough to
 * settle even a multi-hop fetch -> .then(json) -> .then(handler) -> fetch...
 * chain (each hop needs more than one microtask tick to resolve and adopt).
 */
async function flush(rounds = 8) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

/** (Re-)import js/admin.js as a fresh module instance, running its IIFE against the current DOM. */
async function loadAdminScript() {
	vi.resetModules()
	// The page loads js/lib/appTheming.js and js/lib/themingPlan.js before
	// admin.js; so does the fixture.
	await import('../../js/lib/appTheming.js')
	await import('../../js/lib/themingPlan.js')
	await import('../../js/dialogs/admin-dialog.js?t=' + Math.random())
	await import('../../js/dialogs/theming-update-dialog.js?t=' + Math.random())
	await import('../../js/admin.js?t=' + Math.random())
	// admin.js's fetch-driven init calls (initAppTheming, etc.) resolve
	// asynchronously; flush them before assertions run.
	await flush()
}

const TOKEN_SETS = [
	{
		id: 'rijkshuisstijl',
		name: 'Rijkshuisstijl',
		theming: { primary_color: '#111111', background_color: '#222222' },
	},
	{
		id: 'gemeente-demo',
		name: 'Gemeente Demo',
		theming: { primary_color: '#0000ff', background_color: '#ffff00' },
	},
]

const A = '--nldesign-color-text'
const B = '--nldesign-color-border'
const OVERLAY = 'nldesign-apply-dialog-overlay'

/** Route GETs by URL substring and record every POST with its parsed body. */
function installRecordingFetch(routes) {
	const posts = []
	global.fetch = vi.fn((url, init) => {
		if (init && init.method === 'POST') {
			posts.push({ url, body: JSON.parse(init.body || '{}') })
			return Promise.resolve({
				status: 200,
				json: () => Promise.resolve({ status: 'ok' }),
			})
		}
		for (const [match, answer] of routes) {
			if (url.indexOf(match) !== -1) {
				return Promise.resolve({
					status: 200,
					json: () => Promise.resolve(answer),
				})
			}
		}
		return Promise.resolve({ status: 200, json: () => Promise.resolve({}) })
	})
	return posts
}

/**
 * Load the page on rijkshuisstijl and switch to gemeente-demo, whose preview
 * resolves the given values.
 */
async function switchSet(resolved, beforeSwitch) {
	buildDom(TOKEN_SETS, 'rijkshuisstijl')
	const posts = installRecordingFetch([
		['tokenset-preview', { resolved }],
		['/settings/overrides', { overrides: { '--color-error': '#b30000' } }],
		[
			'/settings/theming',
			{
				primary_color: '#0000ff',
				background_color: '#ffff00',
				has_custom_logo: false,
				has_custom_background: false,
			},
		],
	])
	await loadAdminScript()
	if (typeof beforeSwitch === 'function') {
		beforeSwitch()
	}
	const select = document.getElementById('nldesign-token-set-select')
	select.value = 'gemeente-demo'
	select.dispatchEvent(new window.Event('change', { bubbles: true }))
	await flush()
	return { select, posts, overlay: document.getElementById(OVERLAY) }
}

function check(overlay, token) {
	return overlay.querySelector('.nldesign-apply-check[data-token="' + token + '"]')
}

function inline(token) {
	return document.documentElement.style.getPropertyValue(token)
}

describe('admin.js token-set apply dialog', () => {
	beforeEach(() => {
		installGlobals()
		document.documentElement.removeAttribute('style')
	})

	afterEach(() => {
		vi.restoreAllMocks()
		document.documentElement.removeAttribute('style')
		document.body.innerHTML = ''
	})

	// @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-dialog-shows-only-changed-tokens
	it('opens on another set and shows only the values that differ from what the page resolves', async () => {
		const { overlay } = await switchSet({ [A]: '#123456', [B]: '#abcdef' }, () =>
			document.documentElement.style.setProperty(B, '#abcdef'),
		)
		expect(overlay).not.toBeNull()
		const tokens = [...overlay.querySelectorAll('.nldesign-apply-check')].map(
			(cb) => cb.dataset.token,
		)
		expect(tokens).toEqual([A])
	})

	// @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-admin-selects-the-same-token-set-that-is-already-active
	it('opens no dialog when the new set changes no value the page shows', async () => {
		const { overlay } = await switchSet({ [A]: '#123456' }, () =>
			document.documentElement.style.setProperty(A, '#123456'),
		)
		expect(overlay).toBeNull()
	})

	// @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-all-changes-selected-by-default
	// @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-admin-checks-a-row
	it('ticks every value at first and previews each one inline on the page', async () => {
		const { overlay } = await switchSet({ [A]: '#123456', [B]: '#abcdef' })
		expect(check(overlay, A).checked).toBe(true)
		expect(check(overlay, B).checked).toBe(true)
		expect(inline(A)).toBe('#123456')
		expect(inline(B)).toBe('#abcdef')
	})

	// @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-admin-unchecks-a-row
	// @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-admin-unchecks-a-row-live-preview-in-dialog
	it('puts an unticked value back to what the page showed, and leaves it out of the write', async () => {
		const { overlay, posts } = await switchSet(
			{ [A]: '#123456', [B]: '#abcdef' },
			() => document.documentElement.style.setProperty(B, '#000000'),
		)
		const box = check(overlay, B)
		box.checked = false
		box.dispatchEvent(new window.Event('change', { bubbles: true }))
		expect(inline(B)).toBe('#000000')
		expect(inline(A)).toBe('#123456')

		overlay.querySelector('.nldesign-dialog-confirm').click()
		await flush()
		const write = posts.find((p) => p.url.indexOf('/settings/overrides') !== -1)
		expect(write.body.overrides).toEqual({
			'--color-error': '#b30000',
			[A]: '#123456',
		})
	})

	// @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-select-all--deselect-all
	it('ticks every value again with Select all after Select none', async () => {
		const { overlay } = await switchSet({ [A]: '#123456', [B]: '#abcdef' })
		overlay.querySelector('#nldesign-apply-deselect-all').click()
		expect(check(overlay, A).checked).toBe(false)
		expect(check(overlay, B).checked).toBe(false)
		overlay.querySelector('#nldesign-apply-select-all').click()
		expect(check(overlay, A).checked).toBe(true)
		expect(check(overlay, B).checked).toBe(true)
		expect(inline(A)).toBe('#123456')
	})

	// @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-dialog-closed-with-cancel
	it('on Cancel drops the preview, writes nothing and puts the dropdown back', async () => {
		const { overlay, posts, select } = await switchSet({ [A]: '#123456' })
		overlay.querySelector('.nldesign-dialog-cancel').click()
		await flush()
		expect(document.getElementById(OVERLAY)).toBeNull()
		expect(inline(A)).toBe('')
		expect(select.value).toBe('rijkshuisstijl')
		expect(posts).toEqual([])
	})
})
