/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin.js: applying a set whose top bar needs other scripts
 * than the page loaded reloads the page and says why, instead of swapping the
 * stylesheets under a half-built workplace bar (#2634). Harness copied from
 * admin-apply-restricted-set.spec.js.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import layerSwap from '../../js/lib/layerSwap.js'

const REASON =
	'This house style has a different top bar, so the page reloads to show it.'

const WORKPLACE = { workplaceLayout: 'light', headerStyle: 'workplace' }
const STOCK = { workplaceLayout: 'default', headerStyle: 'default' }

const WORKPLACE_SCRIPTS = `
	<script src="/custom_apps/thematiq/js/workplace-apps.js?v=1"></script>
	<script src="/custom_apps/thematiq/js/header-brand.js?v=1"></script>
	<script src="/custom_apps/thematiq/js/header-user.js?v=1"></script>
`

const originalLocation = window.location
let reload

function installGlobals() {
	global.t = (app, text) => text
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
	window.NldesignLayerSwap = layerSwap
	reload = vi.fn()
	Object.defineProperty(window, 'location', {
		configurable: true,
		value: { ...originalLocation, reload },
	})
}

/** Route fetches by URL fragment; the first matching route answers. */
function installFetchRouter(routes) {
	global.fetch = vi.fn((url) => {
		const route = routes.find((candidate) => url.indexOf(candidate[0]) !== -1)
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

const messages = () =>
	OC.Notification.showTemporary.mock.calls.map((call) => call[0])

/**
 * Render the page on `from`, switch the dropdown to `to` and confirm the apply
 * dialog. `layouts` is the resolved layout each set's manifest carries.
 */
async function apply({ from, to, scripts, layouts, toLayers = [] }) {
	installGlobals()
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) =>
				({
					tokenSets: [
						{ id: 'conduction-new', name: 'Conduction 2026' },
						{ id: 'epe', name: 'Gemeente Epe' },
						{ id: 'nextcloud', name: 'Nextcloud (Base)' },
					],
					currentTokenSet: from,
					activePreview: null,
				})[key] ?? fallback,
		},
	}
	document.head.innerHTML = scripts
	document.body.innerHTML = `
		<div id="nldesign-settings" class="section">
			<select id="nldesign-token-set-select" name="nldesign-token-set">
				<option value="conduction-new" data-design-system="nldesign">Conduction 2026</option>
				<option value="epe" data-design-system="nldesign">Gemeente Epe</option>
				<option value="nextcloud" data-design-system="none">Nextcloud (Base)</option>
			</select>
			<span id="nldesign-design-system-badge"></span>
		</div>
		<div class="nldesign-preview" id="nldesign-preview"></div>
	`
	document.getElementById('nldesign-token-set-select').value = from
	installFetchRouter([
		['tokenset-preview', { resolved: { '--color-main-background': '#fafafa' } }],
		[
			'tokenset-stylesheets/' + from,
			{ tokenSet: from, layers: [], layout: layouts[from] },
		],
		[
			'tokenset-stylesheets/' + to,
			{ tokenSet: to, layers: toLayers, layout: layouts[to] },
		],
		['/settings/overrides', { overrides: {}, status: 'ok' }],
		['/settings/tokenset', { status: 'ok', tokenSet: to }],
		['/settings/theming', {}],
	])

	vi.resetModules()
	await import('../../js/lib/themingPlan.js')
	await import('../../js/dialogs/admin-dialog.js?t=' + Math.random())
	await import('../../js/admin.js?t=' + Math.random())
	await flush()

	const select = document.getElementById('nldesign-token-set-select')
	select.value = to
	select.dispatchEvent(new window.Event('change', { bubbles: true }))
	await flush()

	const overlay = document.getElementById('nldesign-apply-dialog-overlay')
	expect(overlay, 'the apply dialog should open').not.toBeNull()
	overlay
		.querySelector('.nldesign-dialog-confirm')
		.dispatchEvent(new window.Event('click', { bubbles: true }))
	await flush(20)
}

describe('admin.js: applying a set with another top bar', () => {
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

	it('reloads instead of swapping when leaving the workplace top bar', async () => {
		await apply({
			from: 'conduction-new',
			to: 'nextcloud',
			scripts: WORKPLACE_SCRIPTS,
			layouts: { 'conduction-new': WORKPLACE, nextcloud: STOCK },
			toLayers: [
				{
					kind: 'file',
					layer: 'tokens',
					href: '/thematiq/css/tokens/nextcloud.css',
				},
			],
		})

		expect(messages()).toContain('Applied. ' + REASON)
		// Nothing is swapped: the page stays whole on the old set until it reloads.
		expect(document.querySelector('link[href*="tokens/nextcloud"]')).toBeNull()
		await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1), {
			timeout: 3000,
		})
	})

	it('reloads when arriving at the workplace top bar', async () => {
		await apply({
			from: 'nextcloud',
			to: 'conduction-new',
			scripts: '',
			layouts: { 'conduction-new': WORKPLACE, nextcloud: STOCK },
		})

		expect(messages()).toContain('Applied. ' + REASON)
		await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1), {
			timeout: 3000,
		})
	})

	it('applies in place between two sets with the same top bar', async () => {
		await apply({
			from: 'conduction-new',
			to: 'epe',
			scripts: WORKPLACE_SCRIPTS,
			layouts: { 'conduction-new': WORKPLACE, epe: WORKPLACE },
		})

		expect(messages()).toContain('Applied.')
		expect(messages().join(' ')).not.toContain(REASON)
		await new Promise((resolve) => setTimeout(resolve, 1600))
		expect(reload).not.toHaveBeenCalled()
	})
})
