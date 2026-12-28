/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin.js: the token-set dropdown keeps showing the active
 * set while the apply dialog is open, and goes back to it on Cancel.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-set-apply-dialog/spec.md#requirement-dialog-trigger
 */

import { afterEach, describe, expect, it, vi } from 'vitest'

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
		imagePath: (app, path) => '/' + app + '/' + path,
		filePath: (app, type, file) => '/' + app + '/' + type + '/' + file,
		requestToken: 'test-token',
		Notification: { showTemporary: vi.fn() },
		dialogs: { confirm: vi.fn() },
	}
}

/**
 * Route fetches by URL fragment, and optionally by method.
 *
 * The method matters for `/settings/theming`, which is one URL with two
 * answers: GET returns the snapshot, POST returns `{status: 'ok'}`. Without
 * the distinction the POST was answered with the snapshot, `applyThemingPlan()`
 * saw no `status` and threw "Theming sync failed", and every assertion about
 * the panel failed on a defect of this stub rather than of admin.js.
 *
 * @param {Array<[string, object, string?]>} routes `[urlFragment, body, method?]`; a route with a method only matches that method, and is tried before the method-less ones.
 * @param {Array?} postLog Collects every request that carried options.
 */
function installFetchRouter(routes, postLog) {
	global.fetch = vi.fn((url, options) => {
		const method = (options && options.method) || 'GET'
		if (options && postLog) {
			postLog.push({ url, method, body: options.body })
		}
		const matches = (route) => url.indexOf(route[0]) !== -1
		const byMethod = routes.filter((route) => route[2] === method).find(matches)
		const route =
			byMethod
			|| routes.filter((route) => route[2] === undefined).find(matches)
		return Promise.resolve({
			ok: true,
			status: 200,
			json: () => Promise.resolve(route ? route[1] : {}),
		})
	})
}

async function flush(rounds = 10) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

async function loadAdminScript() {
	vi.resetModules()
	// The page loads js/lib/themingPlan.js before admin.js; so does the fixture.
	await import('../../js/lib/themingPlan.js')
	await import('../../js/dialogs/admin-dialog.js?t=' + Math.random())
	await import('../../js/admin.js?t=' + Math.random())
	await flush()
}

function buildDom() {
	installInitialState({
		tokenSets: [{ id: 'epe', name: 'Gemeente Epe', design_system: 'nldesign' }],
		currentTokenSet: 'nextcloud',
		activePreview: null,
		iconPackSource: '',
	})
	document.body.innerHTML = `
		<div id="nldesign-settings" class="section">
			<select id="nldesign-token-set-select" name="nldesign-token-set">
				<option value="nextcloud" data-design-system="none" selected>Nextcloud (default)</option>
				<option value="epe" data-design-system="nldesign">Gemeente Epe</option>
			</select>
			<span id="nldesign-design-system-badge"></span>
			<a id="nldesign-token-reference-link"></a>
			<a id="nldesign-token-reference-download"></a>
		</div>
		<div class="nldesign-preview" id="nldesign-preview"></div>
	`
}

async function openApplyDialog() {
	installGlobals()
	buildDom()
	installFetchRouter([
		['tokenset-preview', { resolved: { '--color-main-background': '#fafafa' } }],
		[
			'tokenset-stylesheets',
			{ tokenSet: 'epe', designSystem: 'nldesign', layers: [] },
		],
		['/settings/overrides', { overrides: {}, status: 'ok' }],
		['/settings/tokenset', { status: 'ok', tokenSet: 'epe' }],
		['/settings/theming', { status: 'ok' }, 'POST'],
		['/settings/theming', {}],
	])
	await loadAdminScript()

	const select = document.getElementById('nldesign-token-set-select')
	select.value = 'epe'
	select.dispatchEvent(new window.Event('change', { bubbles: true }))
	await flush()

	const overlay = document.getElementById('nldesign-apply-dialog-overlay')
	expect(overlay, 'the apply dialog should open').not.toBeNull()
	return { select, overlay }
}

describe('admin.js: the dropdown while the apply dialog is open', () => {
	afterEach(() => {
		document.body.innerHTML = ''
		document.documentElement.removeAttribute('style')
		vi.restoreAllMocks()
	})

	it('keeps showing the active set until the admin confirms', async () => {
		const { select } = await openApplyDialog()

		expect(select.value).toBe('nextcloud')
	})

	it('goes back to the active set on Cancel', async () => {
		const { select, overlay } = await openApplyDialog()

		overlay
			.querySelector('.nldesign-dialog-cancel')
			.dispatchEvent(new window.Event('click', { bubbles: true }))
		await flush()

		expect(select.value).toBe('nextcloud')
		expect(select.dataset.previousValue).toBe('nextcloud')
	})

	it('shows the new set once the admin confirms', async () => {
		const { select, overlay } = await openApplyDialog()

		overlay
			.querySelector('.nldesign-dialog-confirm')
			.dispatchEvent(new window.Event('click', { bubbles: true }))
		await flush(20)

		expect(select.value).toBe('epe')
		expect(select.dataset.previousValue).toBe('epe')
	})

	it('points the token reference links at the confirmed set', async () => {
		const { overlay } = await openApplyDialog()
		const view = document.getElementById('nldesign-token-reference-link')
		expect(view.getAttribute('href')).toContain('/token-sets/nextcloud/')

		overlay
			.querySelector('.nldesign-dialog-confirm')
			.dispatchEvent(new window.Event('click', { bubbles: true }))
		await flush(20)

		expect(view.getAttribute('href')).toContain('/token-sets/epe/reference')
		expect(
			document
				.getElementById('nldesign-token-reference-download')
				.getAttribute('href'),
		).toContain('/token-sets/epe/reference?format=md')
	})
})
