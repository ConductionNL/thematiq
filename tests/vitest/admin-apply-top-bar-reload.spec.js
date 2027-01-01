/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin.js: applying a set whose top bar needs other scripts
 * than the page loaded reloads the page at once, carries the result across the
 * reload, and asks first when the page holds unsaved work (#2634). Harness
 * after admin-apply-restricted-set.spec.js.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/css-architecture/spec.md
 * @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-the-apply-dialog-warns-about-unsaved-work
 * @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-unsaved-work-is-asked-about-before-anything-is-saved
 * @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-typed-custom-css-counts-until-it-is-saved
 * @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-a-card-the-page-filled-on-load-is-not-unsaved-work
 * @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-the-upload-tab-counts-until-its-set-is-stored
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import layerSwap from '../../js/lib/layerSwap.js'

const RELOADED = 'The page reloaded to show the new top bar.'
const MESSAGE_KEY = 'thematiq-reload-message'
const LEAD_RELOADS =
	'These values change. Tick which ones you take into your own overrides; what stays unticked keeps its current value. This house style has a different top bar, so the page reloads to show it.'
const LEAD_IN_PLACE =
	'These values change. Tick which ones you take into your own overrides; what stays unticked keeps its current value. The page gets the new house style at once, without reloading.'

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
const STOCK = {
	layout: { workplaceLayout: 'default', headerStyle: 'default' },
	topBarScripts: [
		{ scripts: LIGHT_SCRIPTS, loads: false },
		{ scripts: HEADER_SCRIPTS, loads: false },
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
		requests.push({ url, method, body: options && options.body })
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

const toasts = () => OC.Notification.showTemporary.mock.calls.map((call) => call[0])
const carried = () => window.sessionStorage.getItem(MESSAGE_KEY)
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
 * @param {object} [page.designSystems] The token sets' design system, by id.
 */
async function load({
	from,
	scripts,
	layouts,
	routes = [],
	theming = {},
	extraHtml = '',
	activePreview = null,
	designSystems = {},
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
		.map((set) =>
			designSystems[set.id]
				? { ...set, design_system: designSystems[set.id] }
				: set,
		)
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) =>
				({ tokenSets: sets, currentTokenSet: from, activePreview })[key]
				?? fallback,
		},
	}
	window.NldesignLayerSwap = layerSwap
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

const VALUES_CHANGE = [
	'tokenset-preview',
	{ resolved: { '--color-main-background': '#fafafa' } },
]
const NO_VALUES = ['tokenset-preview', { error: 'none' }]

describe('admin.js: applying a set with another top bar', () => {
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

	describe('the apply dialog', () => {
		it('says the page reloads, then reloads at once with the result carried over', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, nextcloud: STOCK },
				routes: [VALUES_CHANGE],
			})
			await choose('nextcloud')

			expect(applyDialog().textContent).toContain(LEAD_RELOADS)
			await confirmApply()

			expect(reload).toHaveBeenCalledTimes(1)
			expect(carried()).toBe('Applied. ' + RELOADED)
			// The preview stays on the page until it reloads: no flash back.
			expect(
				document.documentElement.style.getPropertyValue(
					'--color-main-background',
				),
			).toBe('#fafafa')
		})

		it('reloads when arriving at the workplace top bar', async () => {
			await load({
				from: 'nextcloud',
				scripts: '',
				layouts: { 'conduction-new': WORKPLACE, nextcloud: STOCK },
				routes: [VALUES_CHANGE],
			})
			await choose('conduction-new')

			expect(applyDialog().textContent).toContain(LEAD_RELOADS)
			await confirmApply()

			expect(reload).toHaveBeenCalledTimes(1)
			expect(carried()).toBe('Applied. ' + RELOADED)
		})

		// @spec openspec/specs/token-set-apply-dialog/spec.md#scenario-the-theming-offer-comes-before-the-reload
		it('runs the ticked theming sync before the reload, and carries its result', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, epe: STOCK },
				routes: [VALUES_CHANGE],
				theming: { epe: { primary_color: '#123456' } },
			})
			await choose('epe')
			const sync = applyDialog().querySelector('#nldesign-apply-theming-check')
			expect(sync, 'the sync section should be in the dialog').not.toBeNull()
			sync.checked = true
			await confirmApply()

			const post = requests.findIndex(
				(r) =>
					r.url.indexOf('/settings/theming') !== -1 && r.method === 'POST',
			)
			expect(post).not.toBe(-1)
			expect(reload).toHaveBeenCalledTimes(1)
			expect(carried()).toBe('Applied. Nextcloud theming updated. ' + RELOADED)
		})

		/**
		 * @spec openspec/specs/theming-sync-dialog/spec.md#dialog-reached-after-the-apply-dialog
		 * @spec openspec/specs/token-set-apply-dialog/spec.md#theming-sync-follows
		 */
		it('runs the theming sync from the apply confirm itself, with no second dialog and no reload', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, epe: WORKPLACE },
				routes: [VALUES_CHANGE],
				theming: { epe: { primary_color: '#123456' } },
			})
			await choose('epe')
			const sync = applyDialog().querySelector('#nldesign-apply-theming-check')
			expect(sync, 'the sync section should be in the dialog').not.toBeNull()
			expect(sync.checked, 'the sync is ticked by default').toBe(true)
			await confirmApply()

			const order = (fragment, method) =>
				requests.findIndex(
					(r) => r.url.indexOf(fragment) !== -1 && r.method === method,
				)
			expect(order('/settings/tokenset', 'POST')).not.toBe(-1)
			expect(order('/settings/theming', 'POST')).toBeGreaterThan(
				order('/settings/tokenset', 'POST'),
			)
			expect(applyDialog()).toBeNull()
			expect(
				document.getElementById('nldesign-theming-dialog-overlay'),
			).toBeNull()
			expect(reload).not.toHaveBeenCalled()
		})

		/**
		 * @spec openspec/specs/theming-sync-dialog/spec.md#dialog-reached-from-publish
		 */
		it('publishing a preview runs the theming sync for the published set from the same confirm', async () => {
			await load({
				from: 'conduction-new',
				activePreview: { tokenSet: 'epe' },
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, epe: WORKPLACE },
				routes: [
					VALUES_CHANGE,
					['/settings/preview/publish', { status: 'ok' }, 'POST'],
				],
				theming: { epe: { primary_color: '#123456' } },
				extraHtml:
					'<button id="nldesign-preview-publish-btn" type="button">Publish</button>',
			})
			click(document.getElementById('nldesign-preview-publish-btn'))
			await flush()
			const sync = applyDialog().querySelector('#nldesign-apply-theming-check')
			expect(sync, 'the sync section should be in the dialog').not.toBeNull()
			await confirmApply()

			const order = (fragment, method) =>
				requests.findIndex(
					(r) => r.url.indexOf(fragment) !== -1 && r.method === method,
				)
			expect(order('/settings/preview/publish', 'POST')).not.toBe(-1)
			expect(order('/settings/theming', 'POST')).toBeGreaterThan(
				order('/settings/preview/publish', 'POST'),
			)
			expect(
				document.getElementById('nldesign-theming-dialog-overlay'),
			).toBeNull()
		})

		/**
		 * @spec openspec/specs/theming-sync-dialog/spec.md#switching-to-stock-with-token-changes
		 */
		it('switching to stock offers the reset in the apply dialog and resets after the swap', async () => {
			await load({
				from: 'epe',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { epe: WORKPLACE, nextcloud: WORKPLACE },
				designSystems: { nextcloud: 'none' },
				routes: [
					VALUES_CHANGE,
					[
						'/settings/theming',
						{
							primary_color: '#123456',
							background_color: '#654321',
							has_custom_logo: true,
						},
						'GET',
					],
				],
			})
			await choose('nextcloud')
			const section = applyDialog().querySelector('#nldesign-apply-theming')
			expect(
				section,
				'the reset section should be in the dialog',
			).not.toBeNull()
			expect(section.textContent).toContain(
				'Also reset the Nextcloud theme to the default',
			)
			const rows = applyDialog().textContent
			expect(rows).toContain('Primary color')
			expect(rows).toContain('Background color')
			expect(rows).toContain('Logo')
			await confirmApply()

			const order = (fragment, method) =>
				requests.findIndex(
					(r) => r.url.indexOf(fragment) !== -1 && r.method === method,
				)
			const resetAt = requests.findIndex(
				(r, index) =>
					r.url.indexOf('/settings/theming') !== -1
					&& r.method === 'POST'
					&& index > order('/settings/tokenset', 'POST'),
			)
			expect(order('/settings/tokenset', 'POST')).not.toBe(-1)
			expect(resetAt).not.toBe(-1)
			expect(requests[resetAt].body).toBe('reset=1')
			expect(
				document.getElementById('nldesign-theming-dialog-overlay'),
			).toBeNull()
		})

		/**
		 * @spec openspec/specs/theming-sync-dialog/spec.md#switching-from-openwoo-to-stock
		 */
		it('switching to stock with no token changes opens the reset dialog, which resets in place', async () => {
			await load({
				from: 'epe',
				scripts:
					WORKPLACE_SCRIPTS
					+ '<link rel="stylesheet" href="/apps/theming/theme/default.css?plain=1&v=old">',
				layouts: { epe: WORKPLACE, nextcloud: WORKPLACE },
				designSystems: { nextcloud: 'none' },
				theming: {
					nextcloud: {
						primary_color: '#00679e',
						background_color: '#FFFFFF',
					},
				},
				routes: [
					NO_VALUES,
					[
						'/settings/theming',
						{
							primary_color: '#123456',
							background_color: '#654321',
							has_custom_logo: true,
						},
						'GET',
					],
				],
			})
			await choose('nextcloud')
			await flush(20)

			expect(applyDialog()).toBeNull()
			const overlay = document.getElementById(
				'nldesign-theming-dialog-overlay',
			)
			expect(overlay, 'the reset dialog should open').not.toBeNull()
			expect(overlay.textContent).toContain('Primary color')
			expect(overlay.textContent).toContain('Background color')
			expect(overlay.textContent).toContain('Logo')
			click(overlay.querySelector('.nldesign-dialog-confirm'))
			await flush(40)

			const reset = requests.filter(
				(r) =>
					r.url.indexOf('/settings/theming') !== -1
					&& r.method !== 'GET'
					&& r.body === 'reset=1',
			)
			expect(reset).toHaveLength(1)
			expect(
				document.head
					.querySelector('link[href*="/apps/theming/"]')
					.getAttribute('href'),
			).not.toContain('v=old')
			expect(reload).not.toHaveBeenCalled()
		})

		it('applies in place between two sets with the same top bar', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, epe: WORKPLACE },
				routes: [VALUES_CHANGE],
			})
			await choose('epe')

			expect(applyDialog().textContent).toContain(LEAD_IN_PLACE)
			await confirmApply()

			expect(toasts()).toContain('Applied.')
			expect(reload).not.toHaveBeenCalled()
			expect(carried()).toBeNull()
		})
	})

	describe('unsaved work', () => {
		const LAYOUT_DRAFT = `
			<section data-thematiq-panel="layout">
				<div class="thematiq-layout-panel__changes">
					<div class="thematiq-layout-panel__change">Header style</div>
				</div>
			</section>
		`
		// The real card: with its toggle, initCustomCss() fills it on load and
		// fires input and change at both fields.
		const CSS_CARD = `
			<section class="thematiq-card" id="nldesign-custom-css">
				<input type="checkbox" id="nldesign-custom-css-enabled">
				<textarea id="nldesign-custom-css-input"></textarea>
				<button type="button" id="nldesign-custom-css-save" class="thematiq-css-panel__save">Save custom CSS</button>
			</section>
		`
		const UNSAVED_WARNING =
			'Changes on this page that are not saved yet are lost when it reloads.'
		const reloadQuestion = () =>
			document.getElementById('thematiq-reload-dialog')
		const posted = (fragment, method = 'POST') =>
			requests.some(
				(r) => r.url.indexOf(fragment) !== -1 && r.method === method,
			)

		it('says in the apply dialog that unsaved work is lost, and Apply reloads at once', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, nextcloud: STOCK },
				routes: [VALUES_CHANGE],
				extraHtml: LAYOUT_DRAFT,
			})
			await choose('nextcloud')

			expect(applyDialog().textContent).toContain(UNSAVED_WARNING)
			await confirmApply()

			expect(reloadQuestion()).toBeNull()
			expect(reload).toHaveBeenCalledTimes(1)
			expect(carried()).toBe('Applied. ' + RELOADED)
		})

		it('leaves the warning out when the top bar stays', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, epe: WORKPLACE },
				routes: [VALUES_CHANGE],
				extraHtml: LAYOUT_DRAFT,
			})
			await choose('epe')

			expect(applyDialog().textContent).not.toContain(UNSAVED_WARNING)
		})

		describe('applying without the dialog', () => {
			async function applyWithDraft() {
				await load({
					from: 'conduction-new',
					scripts: WORKPLACE_SCRIPTS,
					layouts: { 'conduction-new': WORKPLACE, epe: STOCK },
					routes: [NO_VALUES],
					extraHtml: LAYOUT_DRAFT,
				})
				await choose('epe')
				return reloadQuestion()
			}

			it('asks before saving anything, and applies and reloads on Reload now', async () => {
				const dialog = await applyWithDraft()

				expect(dialog, 'the reload question should open').not.toBeNull()
				const lead = document.getElementById(
					dialog.getAttribute('aria-describedby'),
				)
				expect(lead.textContent).toContain('not saved yet are lost')
				expect(posted('/settings/tokenset')).toBe(false)
				click(dialog.querySelector('.nldesign-dialog-confirm'))
				await flush()

				expect(posted('/settings/tokenset')).toBe(true)
				expect(reload).toHaveBeenCalledTimes(1)
				expect(carried()).toBe('Applied. ' + RELOADED)
			})

			it('on Cancel saves nothing and puts the dropdown back', async () => {
				const dialog = await applyWithDraft()
				click(dialog.querySelector('.nldesign-dialog-cancel'))
				await flush()

				expect(posted('/settings/tokenset')).toBe(false)
				expect(reload).not.toHaveBeenCalled()
				expect(
					document.getElementById('nldesign-token-set-select').value,
				).toBe('conduction-new')
			})
		})

		const CSS_ROUTES = [
			['/settings/custom-css', { status: 'ok' }, 'POST'],
			['/settings/custom-css', { css: '', enabled: false }],
		]

		it('does not count the Custom CSS card that the page filled on load', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, epe: STOCK },
				routes: [NO_VALUES, ...CSS_ROUTES],
				extraHtml: CSS_CARD,
			})
			await choose('epe')

			expect(
				reloadQuestion(),
				'nothing was typed, so nothing should be asked',
			).toBeNull()
			expect(reload).toHaveBeenCalledTimes(1)
		})

		it('counts typed Custom CSS until its Save is pressed', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, epe: STOCK },
				routes: [NO_VALUES, ...CSS_ROUTES],
				extraHtml: CSS_CARD,
			})
			const input = document.getElementById('nldesign-custom-css-input')
			input.value = '.app-content { padding: 8px; }'
			input.dispatchEvent(new window.Event('input', { bubbles: true }))
			await choose('epe')

			const dialog = reloadQuestion()
			expect(dialog, 'typed CSS should be asked about').not.toBeNull()
			click(dialog.querySelector('.nldesign-dialog-cancel'))
			await flush()

			click(document.getElementById('nldesign-custom-css-save'))
			await choose('epe')

			expect(reloadQuestion()).toBeNull()
			expect(reload).toHaveBeenCalledTimes(1)
		})

		it('stops counting the Upload tab once its set is stored', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, epe: STOCK },
				routes: [
					NO_VALUES,
					['/settings/tokensets/upload', { id: 'custom-y', imported: 3 }],
				],
				extraHtml: `
					<section class="thematiq-card">
						<div id="nldesign-create-panel-upload">
							<input type="text" id="nldesign-upload-name">
							<input type="file" id="nldesign-upload-input">
							<button type="button" id="nldesign-upload-btn">Upload</button>
							<textarea id="nldesign-upload-content"></textarea>
							<button type="button" id="nldesign-convert-btn">Convert</button>
							<div id="nldesign-upload-result"></div>
						</div>
						<div id="nldesign-brand-form" hidden>
							<button type="button" id="nldesign-brand-save">Create</button>
						</div>
					</section>
				`,
			})
			const name = document.getElementById('nldesign-upload-name')
			const content = document.getElementById('nldesign-upload-content')
			name.value = 'Own set'
			name.dispatchEvent(new window.Event('input', { bubbles: true }))
			content.value = ':root { --nldesign-color-primary: #154273; }'
			content.dispatchEvent(new window.Event('input', { bubbles: true }))
			click(document.getElementById('nldesign-convert-btn'))
			await flush()
			await choose('epe')

			expect(
				reloadQuestion(),
				'the pasted set is stored, so nothing should be asked',
			).toBeNull()
			expect(reload).toHaveBeenCalledTimes(1)
		})
	})

	it('shows the carried message on the next load, once', async () => {
		window.sessionStorage.setItem(MESSAGE_KEY, 'Applied. ' + RELOADED)
		await load({
			from: 'nextcloud',
			scripts: '',
			layouts: { nextcloud: STOCK },
		})

		expect(toasts()).toContain('Applied. ' + RELOADED)
		expect(carried()).toBeNull()
	})

	describe('applying without the dialog (no values change)', () => {
		it('reloads at once when there is no theming offer', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, epe: STOCK },
				routes: [NO_VALUES],
			})
			await choose('epe')

			expect(reload).toHaveBeenCalledTimes(1)
			expect(carried()).toBe('Applied. ' + RELOADED)
		})

		it('reloads at once when the set offers theming that already matches', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, epe: STOCK },
				routes: [NO_VALUES],
				theming: { epe: { primary_color: '#00679e' } },
			})
			await choose('epe')

			expect(
				document.getElementById('nldesign-theming-dialog-overlay'),
			).toBeNull()
			expect(reload).toHaveBeenCalledTimes(1)
			expect(carried()).toBe('Applied. ' + RELOADED)
		})

		it('waits for the theming offer: reloads when it is cancelled', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, epe: STOCK },
				routes: [NO_VALUES],
				theming: { epe: { primary_color: '#123456' } },
			})
			await choose('epe')

			const offer = document.getElementById('nldesign-theming-dialog-overlay')
			expect(offer, 'the theming offer should open').not.toBeNull()
			expect(reload).not.toHaveBeenCalled()
			click(offer.querySelector('.nldesign-dialog-cancel'))

			expect(reload).toHaveBeenCalledTimes(1)
			expect(carried()).toBe('Applied. ' + RELOADED)
		})

		// @spec openspec/specs/theming-sync-dialog/spec.md#scenario-user-confirms-update-for-a-set-with-another-top-bar
		it('waits for the theming offer: reloads with its result when confirmed', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, epe: STOCK },
				routes: [NO_VALUES],
				theming: { epe: { primary_color: '#123456' } },
			})
			await choose('epe')
			click(
				document
					.getElementById('nldesign-theming-dialog-overlay')
					.querySelector('.nldesign-dialog-confirm'),
			)
			await flush()

			expect(reload).toHaveBeenCalledTimes(1)
			expect(carried()).toBe('Applied. Nextcloud theming updated. ' + RELOADED)
		})
	})

	describe('the theme preview', () => {
		const PREVIEW_HTML = `
			<button id="nldesign-preview-btn" type="button">Preview</button>
			<button id="nldesign-preview-discard-btn" type="button">Discard</button>
			<div id="nldesign-active-preview" style="display: none">
				<span role="status"></span>
			</div>
		`

		it('reloads when the previewed set has another top bar', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, nextcloud: STOCK },
				routes: [['/settings/preview', { status: 'ok' }, 'POST']],
				extraHtml: PREVIEW_HTML,
			})
			// Picked without the change event, which would open the apply dialog.
			document.getElementById('nldesign-token-set-select').value = 'nextcloud'
			click(document.getElementById('nldesign-preview-btn'))
			await flush()

			expect(reload).toHaveBeenCalledTimes(1)
			expect(carried()).toBe('Previewing in your session only. ' + RELOADED)
		})

		it('reloads when discarding brings back another top bar', async () => {
			await load({
				from: 'nextcloud',
				activePreview: { tokenSet: 'conduction-new' },
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, nextcloud: STOCK },
				routes: [['/settings/preview', { status: 'ok' }, 'DELETE']],
				extraHtml: PREVIEW_HTML,
			})
			click(document.getElementById('nldesign-preview-discard-btn'))
			await flush()

			expect(reload).toHaveBeenCalledTimes(1)
			expect(carried()).toBe('Preview discarded. ' + RELOADED)
		})

		const LAYOUT_DRAFT = `
			<section data-thematiq-panel="layout">
				<div class="thematiq-layout-panel__change">Header style</div>
			</section>
		`

		it('with unsaved work, asks before starting the preview; Cancel starts nothing', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, nextcloud: STOCK },
				routes: [['/settings/preview', { status: 'ok' }, 'POST']],
				extraHtml: PREVIEW_HTML + LAYOUT_DRAFT,
			})
			document.getElementById('nldesign-token-set-select').value = 'nextcloud'
			const button = document.getElementById('nldesign-preview-btn')
			click(button)
			await flush()
			click(
				document
					.getElementById('thematiq-reload-dialog')
					.querySelector('.nldesign-dialog-cancel'),
			)
			await flush()

			expect(
				requests.some(
					(r) =>
						r.url.indexOf('/settings/preview') !== -1
						&& r.method === 'POST',
				),
			).toBe(false)
			expect(reload).not.toHaveBeenCalled()
			expect(button.disabled).toBe(false)
			expect(document.activeElement).toBe(button)
		})

		it('with unsaved work, asks before discarding; Cancel keeps the preview', async () => {
			await load({
				from: 'nextcloud',
				activePreview: { tokenSet: 'conduction-new' },
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, nextcloud: STOCK },
				routes: [['/settings/preview', { status: 'ok' }, 'DELETE']],
				extraHtml: PREVIEW_HTML + LAYOUT_DRAFT,
			})
			click(document.getElementById('nldesign-preview-discard-btn'))
			await flush()
			click(
				document
					.getElementById('thematiq-reload-dialog')
					.querySelector('.nldesign-dialog-cancel'),
			)
			await flush()

			expect(
				requests.some(
					(r) =>
						r.url.indexOf('/settings/preview') !== -1
						&& r.method === 'DELETE',
				),
			).toBe(false)
			expect(reload).not.toHaveBeenCalled()
		})

		it('previews in place when the top bar stays', async () => {
			await load({
				from: 'conduction-new',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'conduction-new': WORKPLACE, epe: WORKPLACE },
				routes: [['/settings/preview', { status: 'ok' }, 'POST']],
				extraHtml: PREVIEW_HTML,
			})
			document.getElementById('nldesign-token-set-select').value = 'epe'
			click(document.getElementById('nldesign-preview-btn'))
			await flush()

			expect(reload).not.toHaveBeenCalled()
			expect(toasts()).toContain('Previewing in your session only.')
		})
	})

	describe('deleting the active custom set', () => {
		/** Delete the active `custom-x` from its row; the fallback has another top bar. */
		async function deleteActiveSet(extraHtml = '', page = {}) {
			await load({
				from: 'custom-x',
				scripts: WORKPLACE_SCRIPTS,
				layouts: { 'custom-x': WORKPLACE, nextcloud: STOCK },
				...page,
				routes: [
					[
						'/settings/tokensets/custom/custom-x',
						{ status: 'ok' },
						'DELETE',
					],
					[
						'/settings/tokensets/custom',
						{ sets: [{ id: 'custom-x', name: 'Own set' }] },
					],
				],
				// The list loads with the upload form.
				extraHtml:
					`
					<input id="nldesign-upload-name"><input id="nldesign-upload-input" type="file">
					<button id="nldesign-upload-btn" type="button"></button>
					<table><tbody id="nldesign-custom-set-list"></tbody></table>
				` + extraHtml,
			})
			const remove = Array.from(
				document.querySelectorAll('#nldesign-custom-set-list button'),
			).find((button) => button.textContent === 'Delete')
			expect(remove, 'the row should have a Delete action').toBeDefined()
			click(remove)
			click(
				document
					.getElementById('thematiq-delete-custom-set-dialog')
					.querySelector('.nldesign-dialog-confirm'),
			)
			await flush()
		}

		// @spec openspec/specs/custom-token-sets/spec.md#scenario-deleting-the-active-set-that-has-the-workplace-top-bar
		it('reloads with the result carried over', async () => {
			await deleteActiveSet()

			expect(reload).toHaveBeenCalledTimes(1)
			expect(carried()).toBe('Custom token set deleted. ' + RELOADED)
		})

		// @spec openspec/specs/custom-token-sets/spec.md#scenario-deleting-the-active-set
		it('without the workplace top bar, drops the set in place and shows nextcloud, with no reload', async () => {
			await deleteActiveSet('', {
				scripts: '',
				layouts: { 'custom-x': STOCK, nextcloud: STOCK },
			})

			const select = document.getElementById('nldesign-token-set-select')
			expect(reload).not.toHaveBeenCalled()
			expect(
				requests.some(
					(r) =>
						r.url.indexOf('/settings/tokensets/custom/custom-x') !== -1
						&& r.method === 'DELETE',
				),
			).toBe(true)
			expect(select.querySelector('option[value="custom-x"]')).toBeNull()
			expect(select.value).toBe('nextcloud')
			expect(
				requests.some(
					(r) => r.url.indexOf('tokenset-stylesheets/nextcloud') !== -1,
				),
			).toBe(true)
		})

		it('with unsaved work, asks before deleting; Cancel deletes nothing', async () => {
			await deleteActiveSet(`
				<section data-thematiq-panel="layout">
					<div class="thematiq-layout-panel__change">Header style</div>
				</section>
			`)
			click(
				document
					.getElementById('thematiq-reload-dialog')
					.querySelector('.nldesign-dialog-cancel'),
			)
			await flush()

			expect(
				requests.some(
					(r) =>
						r.url.indexOf('/settings/tokensets/custom/custom-x') !== -1
						&& r.method === 'DELETE',
				),
			).toBe(false)
			expect(reload).not.toHaveBeenCalled()
		})
	})
})
