/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The first-time setup's loader adds the wizard bundle once, when the page is idle, and waits
 * while Nextcloud's own first-run wizard is open so two modals never stack.
 *
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-wizard-opens-for-an-administrator-on-the-first-nextcloud-page-while-setup-is-due-req-tqfs-001
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const source = fs.readFileSync(
	path.resolve(
		path.dirname(fileURLToPath(import.meta.url)),
		'../../js/setup-wizard-loader.js',
	),
	'utf8',
)

let readyState
let win

/**
 * Run the loader against the test window and the jsdom document.
 *
 * @return {void}
 */
function runLoader() {
	new Function('window', 'document', source)(win, document)
}

/**
 * The wizard scripts on the page.
 *
 * @return {Element[]} The script elements the loader added.
 */
function wizardScripts() {
	return [...document.querySelectorAll('script[data-thematiq-setup-wizard]')]
}

beforeEach(() => {
	document.head.innerHTML = ''
	document.body.innerHTML = ''
	readyState = 'complete'
	Object.defineProperty(document, 'readyState', {
		configurable: true,
		get: () => readyState,
	})
	win = {
		OC: {
			filePath: vi.fn((app, dir, file) => `/nc/apps/${app}/${dir}/${file}`),
		},
		setTimeout: vi.fn(),
		addEventListener: vi.fn(),
		requestIdleCallback: vi.fn(),
	}
})

afterEach(() => {
	delete document.readyState
})

describe('the setup wizard loader', () => {
	it('adds the bundle from the idle callback, deferred and marked, once', () => {
		runLoader()

		expect(win.requestIdleCallback).toHaveBeenCalledTimes(1)
		expect(win.requestIdleCallback.mock.calls[0][1]).toEqual({ timeout: 3000 })
		expect(wizardScripts()).toHaveLength(0)

		const load = win.requestIdleCallback.mock.calls[0][0]
		load()
		load()

		const scripts = wizardScripts()
		expect(scripts).toHaveLength(1)
		expect(scripts[0].getAttribute('src')).toBe(
			'/nc/apps/thematiq/js/vendor/setupWizard.js',
		)
		expect(scripts[0].defer).toBe(true)
		expect(win.OC.filePath).toHaveBeenCalledWith(
			'thematiq',
			'js',
			'vendor/setupWizard.js',
		)
	})

	it('falls back to a 200 ms timer without requestIdleCallback', () => {
		delete win.requestIdleCallback

		runLoader()

		expect(win.setTimeout).toHaveBeenCalledTimes(1)
		expect(win.setTimeout.mock.calls[0][1]).toBe(200)
		win.setTimeout.mock.calls[0][0]()
		expect(wizardScripts()).toHaveLength(1)
	})

	it('waits for the load event while the page is still loading', () => {
		readyState = 'loading'

		runLoader()

		expect(win.requestIdleCallback).not.toHaveBeenCalled()
		expect(win.addEventListener).toHaveBeenCalledTimes(1)
		expect(win.addEventListener.mock.calls[0][0]).toBe('load')

		win.addEventListener.mock.calls[0][1]()
		expect(win.requestIdleCallback).toHaveBeenCalledTimes(1)
	})

	it('waits a second and tries again while the first-run wizard is open', () => {
		document.body.innerHTML = '<div id="firstrunwizard"></div>'
		runLoader()

		const load = win.requestIdleCallback.mock.calls[0][0]
		load()

		expect(wizardScripts()).toHaveLength(0)
		expect(win.setTimeout).toHaveBeenCalledTimes(1)
		expect(win.setTimeout.mock.calls[0][1]).toBe(1000)

		document.body.innerHTML = ''
		win.setTimeout.mock.calls[0][0]()

		expect(wizardScripts()).toHaveLength(1)
	})

	it.each(['.first-run-wizard', '[data-firstrunwizard]'])(
		'also treats %s as the first-run wizard',
		(selector) => {
			document.body.innerHTML = selector.startsWith('.')
				? '<div class="first-run-wizard"></div>'
				: '<div data-firstrunwizard></div>'
			runLoader()

			win.requestIdleCallback.mock.calls[0][0]()

			expect(wizardScripts()).toHaveLength(0)
			expect(win.setTimeout).toHaveBeenCalledTimes(1)
		},
	)

	it('builds the address from the web root when OC has no filePath', () => {
		win.OC = { webroot: '/cloud' }
		runLoader()

		win.requestIdleCallback.mock.calls[0][0]()

		expect(wizardScripts()[0].getAttribute('src')).toBe(
			'/cloud/apps/thematiq/js/vendor/setupWizard.js',
		)
	})

	it('builds the address from the site root when OC is missing', () => {
		delete win.OC
		runLoader()

		win.requestIdleCallback.mock.calls[0][0]()

		expect(wizardScripts()[0].getAttribute('src')).toBe(
			'/apps/thematiq/js/vendor/setupWizard.js',
		)
	})

	it('gives the script the page nonce when the page has one', () => {
		const withNonce = document.createElement('script')
		withNonce.setAttribute('nonce', 'abc123')
		document.head.appendChild(withNonce)
		runLoader()

		win.requestIdleCallback.mock.calls[0][0]()

		expect(wizardScripts()[0].getAttribute('nonce')).toBe('abc123')
	})

	it('adds nothing when the bundle is already on the page', () => {
		document.head.innerHTML = '<script data-thematiq-setup-wizard></script>'
		runLoader()

		win.requestIdleCallback.mock.calls[0][0]()

		expect(wizardScripts()).toHaveLength(1)
		expect(win.setTimeout).not.toHaveBeenCalled()
	})
})
