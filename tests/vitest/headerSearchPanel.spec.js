/**
 * @vitest-environment jsdom
 *
 * js/header-search.js: the field replaces Nextcloud's search (hidden, not
 * removed), the panel opens on focus and closes on Escape and an outside
 * click, Ctrl+K and Ctrl+F focus the field, and a mounting failure brings
 * Nextcloud's own search back.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const PAGE =
	'<header id="header"><div class="header-end">'
	+ '<div class="unified-search-menu"><button>Unified search</button></div>'
	+ '</div></header><a id="link" href="#">A page link</a>'

/**
 * Give the page the panel's initial state.
 *
 * @param {*} value The state.
 */
function installState(value) {
	global.OCP = {
		InitialState: { loadState: () => value },
	}
}

/**
 * Run the script on the current page.
 *
 * @return {Promise<void>}
 */
async function loadScript() {
	vi.resetModules()
	await import('../../js/header-search.js?t=' + Math.random())
}

const field = () => document.querySelector('.thematiq-header-search__field')
const panel = () => document.querySelector('.thematiq-header-search__panel')
const native = () => document.querySelector('.unified-search-menu')
const press = (key, options = {}) =>
	document.activeElement.dispatchEvent(
		new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options }),
	)

describe('the search panel in the top bar', () => {
	let added = []

	beforeEach(() => {
		document.body.innerHTML = PAGE
		global.t = (app, text) => text
		added = []
		const original = document.addEventListener.bind(document)
		vi.spyOn(document, 'addEventListener').mockImplementation((type, listener, options) => {
			if (type !== 'DOMContentLoaded') {
				added.push([type, listener])
			}
			original(type, listener, options)
		})
	})

	afterEach(() => {
		added.forEach(([type, listener]) => document.removeEventListener(type, listener))
		vi.restoreAllMocks()
		document.body.innerHTML = ''
		delete global.OCP
		delete global.t
	})

	it('draws the field where Nextcloud\'s search was and hides that one, not removes it', async () => {
		installState({ enabled: true, askAvailable: false, placeholder: 'Search cases' })
		await loadScript()

		expect(field()).not.toBeNull()
		expect(field().getAttribute('role')).toBe('combobox')
		expect(field().getAttribute('placeholder')).toBe('Search cases')
		expect(field().nextElementSibling).toBe(panel())
		expect(native()).not.toBeNull()
		expect(native().classList.contains('thematiq-header-search--native-hidden')).toBe(true)
	})

	it('does nothing when the panel is off or has no state', async () => {
		installState({ enabled: false })
		await loadScript()
		expect(field()).toBeNull()
		expect(native().classList.contains('thematiq-header-search--native-hidden')).toBe(false)

		installState(null)
		await loadScript()
		expect(field()).toBeNull()
	})

	it('shows the Ask AI tab only when Ask is available', async () => {
		installState({ enabled: true, askAvailable: false })
		await loadScript()
		expect(document.querySelectorAll('[role="tab"]').length).toBe(1)

		document.body.innerHTML = PAGE
		installState({ enabled: true, askAvailable: true })
		await loadScript()
		const tabs = [...document.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent)
		expect(tabs).toEqual(['Search', 'Ask AI'])
		expect(document.querySelector('[role="tablist"]')).not.toBeNull()
		expect(document.querySelector('.thematiq-header-search__esc').textContent).toBe('Esc')
	})

	it('opens on focus, closes on Escape and keeps focus in the field', async () => {
		installState({ enabled: true, askAvailable: false })
		await loadScript()

		expect(panel().hasAttribute('hidden')).toBe(true)
		field().focus()
		expect(panel().hasAttribute('hidden')).toBe(false)
		expect(field().getAttribute('aria-expanded')).toBe('true')

		press('Escape')
		expect(panel().hasAttribute('hidden')).toBe(true)
		expect(field().getAttribute('aria-expanded')).toBe('false')
		expect(document.activeElement).toBe(field())
	})

	it('closes on a click outside the panel and the field, not inside', async () => {
		installState({ enabled: true, askAvailable: false })
		await loadScript()
		field().focus()

		panel().dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
		expect(panel().hasAttribute('hidden')).toBe(false)

		document.getElementById('link').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
		expect(panel().hasAttribute('hidden')).toBe(true)
	})

	it('Ctrl+K moves focus from a page link to the field and opens the panel', async () => {
		installState({ enabled: true, askAvailable: false })
		await loadScript()
		document.getElementById('link').focus()

		press('k', { ctrlKey: true })

		expect(document.activeElement).toBe(field())
		expect(field().getAttribute('aria-expanded')).toBe('true')
	})

	it('Ctrl+F focuses the field, except when the field has focus or the page handles it', async () => {
		installState({ enabled: true, askAvailable: false })
		await loadScript()

		document.getElementById('link').focus()
		const taken = new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true })
		document.getElementById('link').dispatchEvent(taken)
		expect(taken.defaultPrevented).toBe(true)
		expect(document.activeElement).toBe(field())

		const inField = new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true })
		field().dispatchEvent(inField)
		expect(inField.defaultPrevented).toBe(false)

		const editor = document.createElement('div')
		editor.setAttribute('contenteditable', 'true')
		editor.setAttribute('tabindex', '0')
		document.body.appendChild(editor)
		editor.focus()
		const inEditor = new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true, cancelable: true })
		editor.dispatchEvent(inEditor)
		expect(inEditor.defaultPrevented).toBe(false)
	})

	it('shows Nextcloud\'s own search again when mounting throws', async () => {
		installState({ enabled: true, askAvailable: false })
		global.t = () => {
			throw new Error('no translations')
		}
		await loadScript()

		expect(field()).toBeNull()
		expect(native().classList.contains('thematiq-header-search--native-hidden')).toBe(false)
	})
})
