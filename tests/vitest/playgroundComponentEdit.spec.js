/**
 * @vitest-environment jsdom
 *
 * An edit made under a component is an edit in the panel: the unsaved counter
 * and the custom-value badge follow it, the specimen takes the value at once,
 * and the settings page around the instrument keeps its own variables.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/component-playground/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as fs from 'fs'
import * as path from 'path'

const ROOT = path.resolve(__dirname, '../..')

const inventory = JSON.parse(
	fs.readFileSync(path.join(ROOT, 'js/playground/components.json'), 'utf8'),
)

/** A registry entry for every token of the components exercised here. */
function registryFor(ids) {
	const registry = {}
	inventory.components
		.filter((component) => ids.includes(component.id))
		.forEach((component) => {
			component.tokens.forEach((spec) => {
				registry[spec.name] = {
					tab: component.tab,
					label: spec.name,
					type: spec.name.endsWith('-rgb')
						? 'rgb'
						: spec.name.endsWith('-radius')
							? 'text'
							: 'color',
				}
			})
		})
	return registry
}

const REGISTRY = registryFor(['note-cards', 'header-bar', 'sidebar', 'avatar'])

/** Every URL the page fetched, in order. */
let requests = []

/** Flush pending promise chains across a few macrotask boundaries. */
async function flush(rounds = 10) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

/**
 * Render the settings page, let admin.js mount the editor, and boot the
 * instrument onto it.
 *
 * @param {number} version The Nextcloud major this instance runs.
 * @param {object} [options] Fixture options.
 * @param {object} [options.state] Extra initial-state keys.
 * @param {object} [options.overrides] The saved overrides the server answers with.
 * @param {object} [options.internal] The component variables the server answers with.
 */
async function boot(
	version,
	{
		state: extra = {},
		overrides = {},
		internal = {},
		registry = REGISTRY,
		primaryDrives = null,
	} = {},
) {
	const state = {
		tokenSets: [],
		currentTokenSet: 'rijkshuisstijl',
		playgroundInventory: inventory,
		playgroundVersion: version,
		...extra,
	}
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) =>
				Object.prototype.hasOwnProperty.call(state, key)
					? state[key]
					: fallback,
		},
	}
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
		linkTo: (app, file) => file,
		filePath: (app, type, file) => '/apps/' + app + '/' + type + '/' + file,
		requestToken: 'test-token',
		Notification: { showTemporary: vi.fn() },
		dialogs: { confirm: vi.fn() },
	}
	requests = []
	global.fetch = vi.fn((url) => {
		requests.push(url)
		return Promise.resolve({
			ok: true,
			status: 200,
			json: () =>
				Promise.resolve(
					url.indexOf('/settings/overrides') !== -1
						? { overrides, registry, tabs: {}, internal }
						: url.indexOf('/settings/primary-drives-components') !== -1
							? { status: 'ok' }
							: {},
				),
		})
	})

	document.body.innerHTML = `
		${primaryDrives === null ? '' : `<input type="checkbox" id="nldesign-primary-drives-components"${primaryDrives ? ' checked' : ''}>`}
		<div class="nldesign-preview" id="nldesign-preview">
			<div class="nldesign-preview-head"><h3>Preview</h3></div>
			<div class="nldesign-preview-stage" data-view="app">
				<div class="nl-mini"><a href="#elsewhere" class="nl-mini__link">Link</a></div>
			</div>
			<div class="nldesign-preview-stage" data-view="login" hidden></div>
		</div>
		<span id="nldesign-save-status"></span><div id="nldesign-token-editor"></div>
	`
	window.history.replaceState(null, '', '#')

	vi.resetModules()
	await import('../../js/lib/tokenTransforms.js?t=' + Math.random())
	await import('../../js/admin.js?t=' + Math.random())
	await flush()

	const playground = (await import('../../js/playground.js?t=' + Math.random()))
		.default
	window.ThematiqPlayground = playground
	playground.boot()
}

/** Click a tab of the moved tab strip. */
function openTab(id) {
	document
		.querySelector(
			'.nldesign-pg-selector .nldesign-tab-btn[data-tab="' + id + '"]',
		)
		.click()
}

/** Click the chip of a component. */
function openComponent(title) {
	;[...document.querySelectorAll('.nldesign-pg-chip')]
		.find((chip) => chip.textContent === title)
		.click()
}

/** Type a value into an input and fire what the browser fires. */
function type(input, value) {
	input.value = value
	input.dispatchEvent(new window.Event('input', { bubbles: true }))
}

// Every test boots admin.js and playground.js afresh, which outruns the 5 s
// default when the whole suite runs in parallel.
describe('an edit under a component', { timeout: 20000 }, () => {
	beforeEach(() => {
		if (typeof global.requestAnimationFrame !== 'function') {
			global.requestAnimationFrame = (cb) => setTimeout(cb, 0)
		}
	})

	afterEach(() => {
		document.body.innerHTML = ''
		delete window.ThematiqPlayground
		vi.restoreAllMocks()
	})

	const RADIUS = '--nldesign-component-sidebar-border-radius'

	it('is counted as an unsaved change in the panel and badged on the row', async () => {
		await boot(35)
		openTab('content')
		openComponent('Sidebar')
		const input = document.querySelector(
			'.nldesign-pg-panel .nldesign-pg-row input[data-token="' + RADIUS + '"]',
		)
		expect(input).not.toBeNull()
		const status = () =>
			document.getElementById('nldesign-save-status')?.textContent

		expect(status() ?? '').toBe('')
		type(input, '9px')
		await flush()

		expect(status()).toBe('Unsaved changes')
		const original = document.querySelector('[data-token-row="' + RADIUS + '"]')
		expect(original.querySelector('.nldesign-token-custom-badge')).not.toBeNull()
	})

	/**
	 * Every write the page sends once the editor is mounted: method, URL and body.
	 *
	 * @return {Array<{url: string, method: string, body: string}>} The writes so far.
	 */
	function recordWrites() {
		const writes = []
		const answer = global.fetch
		global.fetch = vi.fn((url, options = {}) => {
			const method = (options.method || 'GET').toUpperCase()
			if (method !== 'GET') {
				writes.push({ url, method, body: options.body })
			}
			return answer(url, options)
		})
		return writes
	}

	/** Edit the radius, then press the editor's save, recording the writes. */
	async function editAndSave(input) {
		const writes = recordWrites()
		type(input, '9px')
		await flush()
		document.getElementById('nldesign-save-btn').click()
		await flush()
		return writes
	}

	it('is saved by the token editor with the request it sends for the same edit, and no write of its own', async () => {
		// The save question is answered once and for all, so the save writes.
		const noQuestion = { state: { confirmSaveTheme: false } }
		await boot(35, noQuestion)
		openTab('content')
		openComponent('Sidebar')
		const underComponent = await editAndSave(
			document.querySelector(
				'.nldesign-pg-panel .nldesign-pg-row input[data-token="'
					+ RADIUS
					+ '"]',
			),
		)

		document.body.innerHTML = ''
		delete window.ThematiqPlayground
		await boot(35, noQuestion)
		const inFullList = await editAndSave(
			document.querySelector(
				'[data-token-row="'
					+ RADIUS
					+ '"] input[data-token="'
					+ RADIUS
					+ '"]',
			),
		)

		expect(inFullList.length).toBe(1)
		expect(inFullList[0].url).toBe('/apps/thematiq/settings/overrides')
		expect(JSON.parse(inFullList[0].body).overrides[RADIUS]).toBe('9px')
		expect(underComponent).toEqual(inFullList)
	})

	it('repaints the specimen at once and leaves the settings page alone', async () => {
		await boot(35)
		openTab('content')
		openComponent('Sidebar')
		const input = document.querySelector(
			'.nldesign-pg-panel .nldesign-pg-row input[data-token="' + RADIUS + '"]',
		)
		const before = document.documentElement.style.cssText

		type(input, '11px')
		await flush()

		const preview = document.getElementById('nldesign-preview')
		expect(preview.style.getPropertyValue(RADIUS)).toBe('11px')
		expect(document.documentElement.style.cssText).toBe(before)
		expect(document.body.style.getPropertyValue(RADIUS)).toBe('')
	})

	// Covers the preview half of 'An administrator changes the primary colour'
	// at the login button's own colour token; nothing is saved or painted on the
	// real page. The live login page itself is not drawn by this app's JS.
	it('shows an unsaved login button colour in the preview and writes nothing to the instance', async () => {
		const BUTTON = '--nldesign-component-login-button-background-color'
		await boot(35, { registry: registryFor(['login-button']) })
		openTab('login')
		openComponent('Login button')
		const input = document.querySelector(
			'.nldesign-pg-panel .nldesign-pg-row input[data-token="' + BUTTON + '"]',
		)
		const before = document.documentElement.style.cssText
		const fetched = requests.length

		type(input, '#c0ffee')
		await flush()

		const preview = document.getElementById('nldesign-preview')
		expect(preview.style.getPropertyValue(BUTTON)).toBe('#c0ffee')
		expect(document.documentElement.style.cssText).toBe(before)
		expect(document.body.style.getPropertyValue(BUTTON)).toBe('')
		expect(requests.slice(fetched)).toEqual([])
	})

	it('leaves the token editor unchanged when the component inventory cannot be read', async () => {
		await boot(35, {
			state: { playgroundInventory: { tabs: [], components: [] } },
		})

		const editor = document.querySelector('.nldesign-token-editor')
		expect(editor).not.toBeNull()
		expect(document.querySelector('.nldesign-pg-chip')).toBeNull()
		expect(document.querySelector('.nldesign-pg-stage')).toBeNull()
		expect(document.querySelector('.nldesign-pg-selector')).toBeNull()
		expect(editor.classList.contains('nldesign-pg-in-component')).toBe(false)
		// Its tabs and its full token list are still there.
		const tabs = new Set(Object.values(REGISTRY).map((entry) => entry.tab))
		expect(editor.querySelectorAll('.nldesign-tab-btn').length).toBe(tabs.size)
		expect(
			Object.keys(REGISTRY).filter(
				(name) =>
					document.querySelector('[data-token-row="' + name + '"]')
					=== null,
			),
		).toEqual([])
	})
})
