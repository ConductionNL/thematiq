/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin.js: the token editor's Download and Upload buttons.
 * Each asks first, naming the theme and saying what it does, and only then
 * downloads the saved overrides or opens the file picker; an uploaded file is
 * posted to the import endpoint and the editor reloads the imported values.
 *
 * Black-box, real-DOM-event style, like tests/vitest/admin-token-editor.spec.js
 * (admin.js is a vanilla-JS IIFE with no exports).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-import-export/spec.md
 * @spec openspec/specs/token-import-export/spec.md#scenario-import-summary-is-shown
 * @spec openspec/specs/token-import-export/spec.md#scenario-upload-endpoint-receives-file
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const PRIMARY = '--color-primary-element'
const ERROR = '--color-error'

const REGISTRY = {
	[PRIMARY]: { tab: 'content', type: 'color', label: 'Primary', group: 'brand' },
	[ERROR]: { tab: 'content', type: 'color', label: 'Error', group: 'brand' },
}

const TOKEN_SETS = [
	{ id: 'rijkshuisstijl', name: 'Rijkshuisstijl', design_system: 'nldesign' },
]

/** Every fetch() the script made, as `{ url, method, body }`. */
let requests = []

/** Canned answers, as `[method, url substring, status, body]`, first match wins. */
let routes = []

/** Put an answer ahead of the defaults. */
function answer(method, match, status, body) {
	routes.unshift([method, match, status, body])
}

/** The requests to a URL substring, optionally of one method. */
function sent(match, method) {
	return requests.filter(
		(r) =>
			r.url.indexOf(match) !== -1
			&& (method === undefined || r.method === method),
	)
}

/** Flush pending promise chains across a few macrotask boundaries. */
async function flush(rounds = 10) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

/** Minimal OC / t / n globals admin.js reads at load and call time. */
function installGlobals() {
	global.t = (app, text, params) =>
		params === undefined
			? text
			: Object.keys(params).reduce(
					(acc, key) => acc.replace('{' + key + '}', params[key]),
					text,
				)
	global.n = (app, singular, plural, count) => (count === 1 ? singular : plural)
	global.OC = {
		generateUrl: (url) => url,
		linkTo: (app, path) => path,
		filePath: (app, type, file) => '/apps/' + app + '/' + type + '/' + file,
		requestToken: 'test-token',
		Notification: { showTemporary: vi.fn() },
		dialogs: { confirm: vi.fn() },
	}
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) => {
				const state = {
					tokenSets: TOKEN_SETS,
					currentTokenSet: 'rijkshuisstijl',
					activePreview: null,
					iconPackSource: '',
				}
				return Object.prototype.hasOwnProperty.call(state, key)
					? state[key]
					: fallback
			},
		},
	}
}

/** Route fetch() to the canned answers and record every call. */
function installFetch() {
	global.fetch = vi.fn((url, options = {}) => {
		const method = options.method || 'GET'
		requests.push({ url, method, body: options.body, headers: options.headers })
		for (const [m, match, status, body] of routes) {
			if (m === method && url.indexOf(match) !== -1) {
				return Promise.resolve({
					ok: status < 400,
					status,
					json: () => Promise.resolve(body),
					blob: () => Promise.resolve(new window.Blob([String(body)])),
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

/** The overrides answer the editor loads on mount and after an import. */
function answerOverrides(overrides) {
	answer('GET', '/settings/overrides?', 200, {
		overrides,
		registry: REGISTRY,
		tabs: { content: 'Content' },
	})
}

/** Build the settings page and load admin.js against it. */
async function mount() {
	document.head.innerHTML =
		'<link rel="stylesheet" href="/apps/thematiq/runtime/css/custom-overrides.css?v=1">'
	document.body.innerHTML = `
		<div id="nldesign-settings" class="section">
			<select id="nldesign-token-set-select">
				<option value="rijkshuisstijl" data-design-system="nldesign" selected>Rijkshuisstijl</option>
			</select>
			<span id="nldesign-design-system-badge"></span>
			<input type="checkbox" id="nldesign-primary-drives-components">
			<button type="button" id="nldesign-reset-theme-btn">Reset</button>
		</div>
		<div class="nldesign-preview" id="nldesign-preview"></div>
		<div id="nldesign-token-editor"></div>
	`
	answerOverrides({})

	vi.resetModules()
	await import('../../js/lib/tokenTransforms.js?t=' + Math.random())
	await import('../../js/lib/themingPlan.js')
	await import('../../js/dialogs/admin-dialog.js?t=' + Math.random())
	await import('../../js/dialogs/new-theme-dialog.js?t=' + Math.random())
	await import('../../js/dialogs/save-overrides-dialog.js?t=' + Math.random())
	await import('../../js/dialogs/base-tokens-dialog.js?t=' + Math.random())
	await import('../../js/dialogs/theming-update-dialog.js?t=' + Math.random())
	await import('../../js/admin.js?t=' + Math.random())
	await flush()
}

/** Click an element. */
function click(el) {
	el.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
}

/** The text a user can read in the open dialog. */
function dialogText(id) {
	return document.getElementById(id).textContent
}

describe('admin.js overrides download and upload', () => {
	beforeEach(() => {
		requests = []
		routes = []
		installGlobals()
		installFetch()
		if (typeof global.requestAnimationFrame !== 'function') {
			global.requestAnimationFrame = (cb) => setTimeout(cb, 0)
		}
		window.URL.createObjectURL = vi.fn(() => 'blob:overrides')
		window.URL.revokeObjectURL = vi.fn()
	})

	afterEach(() => {
		document.head.innerHTML = ''
		document.body.innerHTML = ''
		document.documentElement.removeAttribute('style')
		vi.restoreAllMocks()
	})

	it('Download names the theme and downloads nothing until it is confirmed', async () => {
		await mount()
		const anchorClick = vi
			.spyOn(window.HTMLAnchorElement.prototype, 'click')
			.mockImplementation(() => {})

		click(document.getElementById('nldesign-export-btn'))

		const text = dialogText('nldesign-export-overrides-overlay')
		expect(text).toContain('Download the overrides of Rijkshuisstijl?')
		expect(text).toContain('only the values saved for this theme')
		expect(text).toContain('custom-overrides.css')
		expect(text).toContain('Unsaved changes are not in it.')
		expect(sent('/overrides/export')).toHaveLength(0)

		click(
			document
				.getElementById('nldesign-export-overrides-overlay')
				.querySelector('.nldesign-dialog-cancel'),
		)
		await flush()
		expect(
			document.getElementById('nldesign-export-overrides-overlay'),
		).toBeNull()
		expect(sent('/overrides/export')).toHaveLength(0)
		expect(anchorClick).not.toHaveBeenCalled()
	})

	it('confirming Download fetches the saved overrides as custom-overrides.css', async () => {
		await mount()
		answer(
			'GET',
			'/overrides/export',
			200,
			':root { --color-primary: #c00000; }',
		)
		const anchorClick = vi
			.spyOn(window.HTMLAnchorElement.prototype, 'click')
			.mockImplementation(() => {})

		click(document.getElementById('nldesign-export-btn'))
		click(
			document
				.getElementById('nldesign-export-overrides-overlay')
				.querySelector('.nldesign-dialog-confirm'),
		)
		await flush()

		const downloads = sent('/overrides/export', 'GET')
		expect(downloads).toHaveLength(1)
		expect(downloads[0].url).toContain('tokenSet=rijkshuisstijl')
		expect(downloads[0].headers.requesttoken).toBe('test-token')
		expect(window.URL.createObjectURL).toHaveBeenCalledTimes(1)
		expect(anchorClick).toHaveBeenCalledTimes(1)
		expect(anchorClick.mock.instances[0].download).toBe('custom-overrides.css')
	})

	it('Upload says what it replaces and opens the file picker only after the admin confirms', async () => {
		await mount()
		const input = document.getElementById('nldesign-import-input')
		const pickerOpened = vi.spyOn(input, 'click').mockImplementation(() => {})

		click(document.getElementById('nldesign-import-btn'))

		const text = dialogText('nldesign-import-overrides-overlay')
		expect(text).toContain('Upload overrides into Rijkshuisstijl?')
		expect(text).toContain('immediately replace every saved value of this theme')
		expect(text).toContain('changes not yet saved are lost')
		expect(pickerOpened).not.toHaveBeenCalled()

		click(
			document
				.getElementById('nldesign-import-overrides-overlay')
				.querySelector('.nldesign-dialog-cancel'),
		)
		expect(
			document.getElementById('nldesign-import-overrides-overlay'),
		).toBeNull()
		expect(pickerOpened).not.toHaveBeenCalled()

		click(document.getElementById('nldesign-import-btn'))
		click(
			document
				.getElementById('nldesign-import-overrides-overlay')
				.querySelector('.nldesign-dialog-confirm'),
		)
		expect(pickerOpened).toHaveBeenCalledTimes(1)
	})

	/** Pick a file in the hidden input, as the browser does after the picker closes. */
	function chooseFile() {
		const file = new window.File(
			[':root{--color-primary:#aa0000}'],
			'custom-overrides.css',
			{
				type: 'text/css',
			},
		)
		const input = document.getElementById('nldesign-import-input')
		Object.defineProperty(input, 'files', { value: [file], configurable: true })
		input.dispatchEvent(new window.Event('change', { bubbles: true }))
	}

	it('an uploaded file is posted to the import endpoint and its result is counted', async () => {
		await mount()
		answer('POST', '/overrides/import', 200, {
			status: 'ok',
			imported: 2,
			skipped: 1,
		})
		// The editor reloads after an import; hold that read back to see the summary.
		const reload = global.fetch
		global.fetch = vi.fn((url, options = {}) =>
			(options.method || 'GET') === 'GET'
			&& url.indexOf('/settings/overrides?') !== -1
				? new Promise(() => {})
				: reload(url, options),
		)

		chooseFile()
		await flush()

		const posts = sent('/overrides/import', 'POST')
		expect(posts).toHaveLength(1)
		expect(posts[0].url).toContain('tokenSet=rijkshuisstijl')
		expect(posts[0].body.get('file').name).toBe('custom-overrides.css')
		const result = document.getElementById('nldesign-import-result')
		expect(result.textContent).toBe(
			'2 tokens imported, 1 tokens skipped (not recognized)',
		)
		expect(result.style.display).toBe('block')
	})

	it('after an upload the editor reloads and shows the imported values', async () => {
		await mount()
		answer('POST', '/overrides/import', 200, {
			status: 'ok',
			imported: 2,
			skipped: 0,
		})
		answerOverrides({ [PRIMARY]: '#aa0000', [ERROR]: '#990000' })

		chooseFile()
		await flush()

		const primary = document.querySelector(
			'[data-token-row="' + PRIMARY + '"] .nldesign-color-text',
		)
		const error = document.querySelector(
			'[data-token-row="' + ERROR + '"] .nldesign-color-text',
		)
		expect(primary.value).toBe('#aa0000')
		expect(error.value).toBe('#990000')
	})

	it('a refused upload is reported and the editor is not reloaded', async () => {
		await mount()
		answer('POST', '/overrides/import', 200, {
			status: 'error',
			error: ' not CSS',
		})
		const before = sent('/settings/overrides?', 'GET').length

		chooseFile()
		await flush()

		expect(
			OC.Notification.showTemporary.mock.calls.map((call) => call[0]),
		).toContain('Import failed: not CSS')
		expect(sent('/settings/overrides?', 'GET')).toHaveLength(before)
	})
})
