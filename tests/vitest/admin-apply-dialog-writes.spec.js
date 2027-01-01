/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin.js: what the token-set apply dialog writes when it
 * is confirmed (only the ticked values, merged over the set's saved overrides,
 * then the set itself, or the preview's publish in publish mode) and what the
 * page carries once it closes (the new set's run from tokenset-stylesheets,
 * the overrides link fetched again, no inline preview values left on <html>).
 * Harness after admin-apply-top-bar-reload.spec.js.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-set-apply-dialog/spec.md
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import layerSwap from '../../js/lib/layerSwap.js'

const LIGHT_SCRIPTS = ['workplace-apps']
const HEADER_SCRIPTS = [
	'header-user',
	'header-brand',
	'header-create',
	'header-bell',
	'dialogs/menu-settings-dialog',
	'app-menu',
]

// A set's resolved layout and top-bar script groups, as its manifest carries them.
const WORKPLACE = {
	layout: { workplaceLayout: 'light', headerStyle: 'workplace' },
	topBarScripts: [
		{ scripts: LIGHT_SCRIPTS, loads: true },
		{ scripts: HEADER_SCRIPTS, loads: true },
	],
}
const WORKPLACE_SCRIPTS = `
	<script src="/custom_apps/thematiq/js/workplace-apps.js?v=1"></script>
	<script src="/custom_apps/thematiq/js/header-brand.js?v=1"></script>
	<script src="/custom_apps/thematiq/js/header-user.js?v=1"></script>
`

const originalLocation = window.location
let reload
let requests

/**
 * Route fetches by URL fragment and, optionally, method; the first matching
 * route answers. Every request is logged in `requests`.
 *
 * @param {Array<[string, object, string?]>} routes `[urlFragment, body, method?]`.
 */
function installFetchRouter(routes) {
	requests = []
	global.fetch = vi.fn((url, options) => {
		const method = (options && options.method) || 'GET'
		requests.push({
			url,
			method,
			body:
				options && typeof options.body === 'string'
					? JSON.parse(options.body)
					: undefined,
		})
		const route = routes.find(
			(candidate) =>
				url.indexOf(candidate[0]) !== -1
				&& (candidate[2] === undefined || candidate[2] === method),
		)
		return Promise.resolve({
			ok: true,
			status: 200,
			json: () => Promise.resolve(route ? route[1] : {}),
		})
	})
}

async function flush(rounds = 20) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

const click = (element) =>
	element.dispatchEvent(new window.Event('click', { bubbles: true }))

/**
 * Load admin.js on a page rendered with `from`.
 *
 * @param {object} page The page.
 * @param {string} page.from The set the page was rendered with.
 * @param {string} page.scripts The script tags in the head.
 * @param {object} page.layouts The layout and top-bar scripts per set id.
 * @param {Array} [page.routes] Routes tried before the defaults.
 * @param {object} [page.theming] The token sets' theming, by id.
 * @param {string} [page.extraHtml] More markup in the settings section.
 * @param {object|null} [page.activePreview] The session's preview the page was rendered with.
 * @param {boolean} [page.layerSwapLoaded] Whether js/lib/layerSwap.js loaded before admin.js.
 * @param {object} [page.setExtras] Extra manifest fields per set id (for example `warnings`).
 */
async function load({
	from,
	scripts,
	layouts,
	routes = [],
	theming = {},
	extraHtml = '',
	activePreview = null,
	layerSwapLoaded = true,
	setExtras = {},
}) {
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
		imagePath: (app, path) => '/' + app + '/' + path,
		filePath: (app, type, file) => '/' + app + '/' + type + '/' + file,
		requestToken: 'test-token',
		Notification: { showTemporary: vi.fn() },
		dialogs: { confirm: vi.fn() },
	}
	const sets = [
		{ id: 'conduction-new', name: 'Conduction 2026' },
		{ id: 'epe', name: 'Gemeente Epe' },
		{ id: 'custom-x', name: 'Own set' },
		{ id: 'nextcloud', name: 'Nextcloud (Base)' },
	]
		.map((set) => (theming[set.id] ? { ...set, theming: theming[set.id] } : set))
		.map((set) => ({ ...set, ...(setExtras[set.id] || {}) }))
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) =>
				({ tokenSets: sets, currentTokenSet: from, activePreview })[key]
				?? fallback,
		},
	}
	if (layerSwapLoaded) {
		window.NldesignLayerSwap = layerSwap
	}
	reload = vi.fn()
	Object.defineProperty(window, 'location', {
		configurable: true,
		value: { ...originalLocation, reload },
	})

	document.head.innerHTML = scripts
	document.body.innerHTML = `
		<div id="nldesign-settings" class="section">
			<select id="nldesign-token-set-select" name="nldesign-token-set">
				${sets
					.map(
						(set) =>
							`<option value="${set.id}" data-design-system="${set.id === 'nextcloud' ? 'none' : 'nldesign'}">${set.name}</option>`,
					)
					.join('')}
			</select>
			<span id="nldesign-design-system-badge"></span>
			${extraHtml}
		</div>
		<div class="nldesign-preview" id="nldesign-preview"></div>
	`
	document.getElementById('nldesign-token-set-select').value = from
	installFetchRouter([
		...routes,
		...Object.keys(layouts).map((id) => [
			'tokenset-stylesheets/' + id,
			{ tokenSet: id, layers: [], ...layouts[id] },
		]),
		['/settings/overrides', { overrides: {}, status: 'ok' }],
		['/settings/tokenset', { status: 'ok' }],
		['/settings/theming', { status: 'ok' }, 'POST'],
		['/settings/theming', { primary_color: '#00679e' }],
	])

	vi.resetModules()
	await import('../../js/lib/themingPlan.js')
	await import('../../js/dialogs/admin-dialog.js?t=' + Math.random())
	await import('../../js/dialogs/theming-update-dialog.js?t=' + Math.random())
	await import('../../js/admin.js?t=' + Math.random())
	await flush()
}

/** Pick `to` in the dropdown and wait for what it opens. */
async function choose(to) {
	const select = document.getElementById('nldesign-token-set-select')
	select.value = to
	select.dispatchEvent(new window.Event('change', { bubbles: true }))
	await flush()
}

const applyDialog = () => document.getElementById('nldesign-apply-dialog-overlay')

/** Confirm the open apply dialog and wait for the apply. */
async function confirmApply() {
	click(applyDialog().querySelector('.nldesign-dialog-confirm'))
	await flush(40)
}

const OVERRIDES_LINK =
	'<link rel="stylesheet" href="/thematiq/css/custom-overrides.css?v=1">'

// Three values change; the page's set already has one saved override of its own.
const THREE_CHANGES = [
	'tokenset-preview',
	{
		resolved: {
			'--color-main-background': '#fafafa',
			'--color-primary-element': '#cc0000',
			'--color-main-text': '#111111',
		},
	},
]
const SAVED = [
	'/settings/overrides',
	{ overrides: { '--color-error': '#b30000' } },
	'GET',
]

const sent = (fragment, method = 'POST') =>
	requests.filter((r) => r.url.indexOf(fragment) !== -1 && r.method === method)
const checkbox = (token) =>
	applyDialog().querySelector('.nldesign-apply-check[data-token="' + token + '"]')

describe('admin.js: confirming the token-set apply dialog', () => {
	afterEach(() => {
		Object.defineProperty(window, 'location', {
			configurable: true,
			value: originalLocation,
		})
		window.sessionStorage.clear()
		document.head.innerHTML = ''
		document.body.innerHTML = ''
		document.documentElement.removeAttribute('style')
		delete window.NldesignLayerSwap
		vi.restoreAllMocks()
	})

	async function openOnEpe(extra = {}) {
		await load({
			from: 'conduction-new',
			scripts: WORKPLACE_SCRIPTS + OVERRIDES_LINK,
			layouts: { 'conduction-new': WORKPLACE, epe: WORKPLACE },
			routes: [THREE_CHANGES, SAVED],
			...extra,
		})
		await choose('epe')
		expect(applyDialog()).not.toBeNull()
	}

	// @spec openspec/specs/token-sets/spec.md#scenario-a-licensed-family-is-refused-and-declared
	it('names the licensed family, its licence position and the action when the set cannot serve its typeface', async () => {
		await openOnEpe({
			setExtras: {
				epe: {
					warnings: [
						{
							kind: 'font',
							family: 'Avenir',
							licence: 'proprietary',
							licenceHolder: 'Linotype',
							note: 'Avenir is licensed per domain.',
							action: 'upload',
						},
					],
				},
			},
		})

		const banner = applyDialog().querySelector('[role="alert"]')
		expect(banner).not.toBeNull()
		expect(banner.querySelector('strong').textContent).toBe(
			'Typeface needs an upload',
		)
		expect(banner.textContent).toContain('This theme asks for Avenir')
		expect(banner.textContent).toContain('Licence: proprietary (Linotype).')
		expect(banner.textContent).toContain('Avenir is licensed per domain.')
		expect(banner.textContent).toContain(
			'Upload the licensed webfont under Custom fonts below',
		)
	})

	// @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-current-value-is-from-custom-overridescss
	it("shows the value the page resolves today in the current column, beside the new set's value", async () => {
		// What custom-overrides.css puts on the page: the resolved value, not the set file's.
		document.documentElement.style.setProperty(
			'--color-primary-element',
			'#aa0000',
		)
		await openOnEpe()

		const cells = checkbox('--color-primary-element')
			.closest('tr')
			.querySelectorAll('td')
		const texts = Array.from(cells).map((cell) => cell.textContent)
		expect(texts[2]).toContain('#aa0000')
		expect(texts[3]).toContain('#cc0000')
		expect(texts[2]).not.toContain('#cc0000')
	})

	it('shows no typeface banner for a set whose family loads', async () => {
		await openOnEpe()

		expect(applyDialog().querySelector('[role="alert"]')).toBeNull()
	})

	// @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-admin-applies-selected-changes
	it('writes only the ticked values, merged over the saved overrides, and closes', async () => {
		await openOnEpe()
		const unticked = checkbox('--color-main-text')
		unticked.checked = false
		unticked.dispatchEvent(new window.Event('change', { bubbles: true }))

		await confirmApply()

		const writes = sent('/settings/overrides')
		expect(writes).toHaveLength(1)
		expect(writes[0].body).toEqual({
			overrides: {
				'--color-error': '#b30000',
				'--color-main-background': '#fafafa',
				'--color-primary-element': '#cc0000',
			},
			tokenSet: 'epe',
		})
		expect(applyDialog()).toBeNull()
	})

	// @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-apply-merges-with-existing-custom-overrides
	it('keeps every saved override when it adds the ticked ones', async () => {
		await openOnEpe()
		await confirmApply()

		const merged = sent('/settings/overrides')[0].body.overrides
		expect(merged['--color-error']).toBe('#b30000')
		expect(merged['--color-primary-element']).toBe('#cc0000')
	})

	// @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-active-token-set-in-config-after-apply
	it('makes the chosen set the active one after the overrides are written', async () => {
		await openOnEpe()
		await confirmApply()

		const order = requests
			.filter((r) => r.method === 'POST')
			.map((r) => r.url.replace(/\?.*$/, ''))
		expect(order.indexOf('/apps/thematiq/settings/overrides')).toBeLessThan(
			order.indexOf('/apps/thematiq/settings/tokenset'),
		)
		expect(sent('/apps/thematiq/settings/tokenset')[0].body).toEqual({
			tokenSet: 'epe',
		})
		expect(sent('/settings/preview/publish')).toHaveLength(0)
		const select = document.getElementById('nldesign-token-set-select')
		expect(select.value).toBe('epe')
	})

	it('without layerSwap.js, still saves the values and the set and asks for a reload instead of claiming the page changed', async () => {
		await openOnEpe({ layerSwapLoaded: false })

		await confirmApply()

		expect(sent('/apps/thematiq/settings/overrides')).toHaveLength(1)
		expect(sent('/apps/thematiq/settings/tokenset')[0].body).toEqual({
			tokenSet: 'epe',
		})
		const messages = OC.Notification.showTemporary.mock.calls.map(
			(call) => call[0],
		)
		expect(messages).toEqual(['Applied. Reload the page to see changes.'])
	})

	it('leaves the new set on the page: its run read, the overrides link fetched again, no inline values', async () => {
		await openOnEpe()
		const html = document.documentElement
		expect(html.style.getPropertyValue('--color-primary-element')).toBe(
			'#cc0000',
		)

		await confirmApply()

		expect(
			sent('/settings/tokenset-stylesheets/epe', 'GET').length,
		).toBeGreaterThan(0)
		// The apply swaps the link onto the runtime-file route, so look for both.
		const link = document.querySelector(
			'link[href*="/thematiq/runtime/css/custom-overrides"], link[href*="/thematiq/css/custom-overrides"]',
		)
		expect(link.getAttribute('href')).not.toBe(
			'/thematiq/css/custom-overrides.css?v=1',
		)
		expect(html.style.getPropertyValue('--color-main-background')).toBe('')
		expect(html.style.getPropertyValue('--color-primary-element')).toBe('')
		expect(html.style.getPropertyValue('--color-main-text')).toBe('')
	})

	it('in publish mode promotes the preview instead of setting the set, and ends the preview on the page', async () => {
		await load({
			from: 'conduction-new',
			scripts: WORKPLACE_SCRIPTS + OVERRIDES_LINK,
			layouts: { 'conduction-new': WORKPLACE, epe: WORKPLACE },
			routes: [
				THREE_CHANGES,
				SAVED,
				['/settings/preview/publish', { status: 'ok' }, 'POST'],
			],
			activePreview: { tokenSet: 'epe' },
			extraHtml: `
				<div id="nldesign-active-preview" style="display: block">
					<button type="button" id="nldesign-preview-publish-btn">Publish</button>
				</div>
			`,
		})
		click(document.getElementById('nldesign-preview-publish-btn'))
		await flush()
		expect(applyDialog()).not.toBeNull()
		// Only the confirmation calls the publish endpoint.
		expect(sent('/settings/preview/publish')).toHaveLength(0)

		await confirmApply()

		const publish = sent('/settings/preview/publish')
		expect(publish).toHaveLength(1)
		expect(publish[0].body).toBeUndefined()
		expect(sent('/apps/thematiq/settings/tokenset')).toHaveLength(0)
		expect(sent('/settings/overrides')[0].body.tokenSet).toBe('epe')
		expect(
			document.getElementById('nldesign-active-preview').style.display,
		).toBe('none')
		expect(applyDialog()).toBeNull()
	})
})

const PANEL = `
	<div id="nldesign-active-preview" style="display: none">
		<p role="status"></p>
		<button type="button" id="nldesign-preview-publish-btn">Publish</button>
		<button type="button" id="nldesign-preview-discard-btn">Discard</button>
	</div>
	<button type="button" id="nldesign-preview-btn">Preview in my session</button>
`
const PREVIEW_OK = ['/settings/preview', { status: 'ok' }]

describe('admin.js: the session preview on the settings page', () => {
	afterEach(() => {
		Object.defineProperty(window, 'location', {
			configurable: true,
			value: originalLocation,
		})
		document.head.innerHTML = ''
		document.body.innerHTML = ''
		document.documentElement.removeAttribute('style')
		delete window.NldesignLayerSwap
		vi.restoreAllMocks()
	})

	const panel = () => document.getElementById('nldesign-active-preview')
	const select = () => document.getElementById('nldesign-token-set-select')

	it('starts in place: the previewed run is read, the panel names the set, the active set is left alone', async () => {
		await load({
			from: 'conduction-new',
			scripts: WORKPLACE_SCRIPTS,
			layouts: { 'conduction-new': WORKPLACE, epe: WORKPLACE },
			routes: [PREVIEW_OK],
			extraHtml: PANEL,
		})
		select().value = 'epe'
		click(document.getElementById('nldesign-preview-btn'))
		await flush(40)

		expect(sent('/settings/preview')).toHaveLength(1)
		expect(sent('/settings/preview')[0].body).toEqual({ tokenSet: 'epe' })
		expect(
			sent('/settings/tokenset-stylesheets/epe', 'GET').length,
		).toBeGreaterThan(0)
		expect(panel().style.display).toBe('')
		expect(panel().querySelector('[role="status"]').textContent).toBe(
			'Previewing "Gemeente Epe" in your session only.',
		)
		expect(sent('/apps/thematiq/settings/tokenset')).toHaveLength(0)
		expect(reload).not.toHaveBeenCalled()
	})

	it('publishes a preview started on the page without a reload: the apply dialog for the previewed set, then the preview ends and the page carries the set', async () => {
		await load({
			from: 'conduction-new',
			scripts: WORKPLACE_SCRIPTS + OVERRIDES_LINK,
			layouts: { 'conduction-new': WORKPLACE, epe: WORKPLACE },
			routes: [
				THREE_CHANGES,
				SAVED,
				['/settings/preview/publish', { status: 'ok' }, 'POST'],
				PREVIEW_OK,
			],
			extraHtml: PANEL,
		})
		select().value = 'epe'
		click(document.getElementById('nldesign-preview-btn'))
		await flush(40)
		expect(panel().style.display).toBe('')

		click(document.getElementById('nldesign-preview-publish-btn'))
		await flush()
		expect(applyDialog()).not.toBeNull()
		expect(sent('tokenset-preview/epe', 'GET').length).toBeGreaterThan(0)

		await confirmApply()

		expect(sent('/settings/preview/publish')).toHaveLength(1)
		expect(sent('/settings/overrides')[0].body.tokenSet).toBe('epe')
		expect(panel().style.display).toBe('none')
		expect(select().value).toBe('epe')
		expect(applyDialog()).toBeNull()
		expect(reload).not.toHaveBeenCalled()
	})

	it('discards in place: back to the active set, panel hidden, dropdown on the active set', async () => {
		await load({
			from: 'conduction-new',
			scripts: WORKPLACE_SCRIPTS,
			layouts: { 'conduction-new': WORKPLACE, epe: WORKPLACE },
			routes: [PREVIEW_OK],
			extraHtml: PANEL,
			activePreview: { tokenSet: 'epe', name: 'Gemeente Epe' },
		})
		panel().style.display = ''
		select().value = 'epe'
		click(document.getElementById('nldesign-preview-discard-btn'))
		await flush(40)

		expect(sent('/settings/preview', 'DELETE')).toHaveLength(1)
		expect(
			sent('/settings/tokenset-stylesheets/conduction-new', 'GET').length,
		).toBeGreaterThan(0)
		expect(panel().style.display).toBe('none')
		expect(select().value).toBe('conduction-new')
		expect(reload).not.toHaveBeenCalled()
	})

	it('without layerSwap.js, starting and discarding a preview reload the page', async () => {
		await load({
			from: 'conduction-new',
			scripts: WORKPLACE_SCRIPTS,
			layouts: { 'conduction-new': WORKPLACE, epe: WORKPLACE },
			routes: [PREVIEW_OK],
			extraHtml: PANEL,
			layerSwapLoaded: false,
		})
		select().value = 'epe'
		click(document.getElementById('nldesign-preview-btn'))
		await flush(40)
		expect(sent('/settings/preview')).toHaveLength(1)
		expect(reload).toHaveBeenCalledTimes(1)

		click(document.getElementById('nldesign-preview-discard-btn'))
		await flush(40)
		expect(sent('/settings/preview', 'DELETE')).toHaveLength(1)
		expect(reload).toHaveBeenCalledTimes(2)
	})

	it('cancelling the apply dialog of a publish calls nothing and keeps the preview', async () => {
		await load({
			from: 'conduction-new',
			scripts: WORKPLACE_SCRIPTS,
			layouts: { 'conduction-new': WORKPLACE, epe: WORKPLACE },
			routes: [THREE_CHANGES, SAVED],
			extraHtml: PANEL,
			activePreview: { tokenSet: 'epe', name: 'Gemeente Epe' },
		})
		panel().style.display = ''
		click(document.getElementById('nldesign-preview-publish-btn'))
		await flush()
		expect(applyDialog()).not.toBeNull()
		const before = requests.filter((r) => r.method !== 'GET').length

		click(applyDialog().querySelector('.nldesign-dialog-cancel'))
		await flush(40)

		expect(applyDialog()).toBeNull()
		expect(requests.filter((r) => r.method !== 'GET').length).toBe(before)
		expect(panel().style.display).toBe('')
		expect(sent('/settings/preview', 'DELETE')).toHaveLength(0)
	})
})
