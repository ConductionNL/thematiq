/**
 * @vitest-environment jsdom
 *
 * The navigation width of Layout and options (js/admin-layout-panel.js): an
 * out-of-range width is marked invalid with a message tied to the field, and
 * neither Save nor the overview card sends it.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-navigation-width-is-an-admin-option
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const page = `
	<select id="nldesign-token-set-select"><option value="nextcloud" selected>Nextcloud</option></select>
	<div class="thematiq-layout-card">
		<div class="nldesign-option" id="card-width"></div>
	</div>
	<section class="thematiq-panel" data-thematiq-panel="layout">
		<form>
			<select id="thematiq-workplace-layout"><option value="">Follow</option><option value="light">Light</option></select>
			<div class="nldesign-option" id="panel-width">
				<label for="thematiq-navigation-width-input">Navigation width in pixels</label>
				<input type="number" id="thematiq-navigation-width-input" min="200" max="480" step="1" value="">
				<p class="settings-hint">The width of the app navigation.</p>
			</div>
			<span class="thematiq-layout-panel__website"></span>
			<a class="thematiq-layout-panel__website-link"></a>
			<span class="thematiq-layout-panel__dark-version" hidden></span>
		</form>
		<aside class="thematiq-panel__aside">
			<span class="thematiq-panel__count"></span>
			<span class="thematiq-layout-panel__summary"></span>
			<div class="thematiq-layout-panel__changes"></div>
		</aside>
	</section>`

let registered = null
let toast = null
let saved = null
// The module's document listeners, removed after each test so no copy lingers.
let listeners = []

async function open() {
	document.body.innerHTML = page
	toast = vi.fn()
	window.OCP = {
		Toast: { message: toast },
		InitialState: {
			loadState: (app, key, fallback) =>
				key === 'tokenSets'
					? [{ id: 'nextcloud', name: 'Nextcloud (Base)', layout: {} }]
					: fallback,
		},
	}
	vi.stubGlobal(
		'fetch',
		vi.fn(() => Promise.resolve({ ok: true, text: () => Promise.resolve('') })),
	)
	const original = document.addEventListener.bind(document)
	vi.spyOn(document, 'addEventListener').mockImplementation(
		(type, listener, options) => {
			listeners.push([type, listener, options])
			original(type, listener, options)
		},
	)
	vi.resetModules()
	await import('../../js/admin-layout-panel.js?t=' + Math.random())
	document.addEventListener.mockRestore()
	registered.onOpen()
	// admin.js's own save handler, which Save hands each choice to.
	saved = vi.fn()
	field().addEventListener('change', saved)
}

const field = () => document.getElementById('thematiq-navigation-width-input')
const error = () => document.getElementById('thematiq-navigation-width-input-error')

function type(value) {
	field().value = value
	field().dispatchEvent(new Event('input', { bubbles: true }))
	field().dispatchEvent(new Event('change', { bubbles: true }))
}

const changes = () => document.querySelectorAll('.thematiq-layout-panel__change')

function saveButton() {
	return registered.actions()[1]
}

describe('TqLayout navigation width', () => {
	beforeEach(() => {
		registered = null
		window.OC = { linkTo: (app, path) => '/apps/' + app + '/' + path }
		window.ThematiqPanels = {
			register: (hash, config) => {
				registered = config
			},
		}
	})

	afterEach(() => {
		document.body.innerHTML = ''
		delete window.OC
		delete window.OCP
		delete window.ThematiqPanels
		listeners.forEach(([type, listener, options]) =>
			document.removeEventListener(type, listener, options),
		)
		listeners = []
		vi.unstubAllGlobals()
	})

	it('marks an out-of-range width invalid with a message tied to the field', async () => {
		await open()
		type('100')
		expect(field().getAttribute('aria-invalid')).toBe('true')
		expect(error().hidden).toBe(false)
		expect(error().textContent).toBe('Use a width from 200 to 480 pixels.')
		expect(field().getAttribute('aria-describedby')).toBe(
			'thematiq-navigation-width-input-error',
		)
		expect(field().nextElementSibling).toBe(error())
	})

	it('clears the error as soon as the width is fine again', async () => {
		await open()
		type('100')
		field().value = '300'
		field().dispatchEvent(new Event('input', { bubbles: true }))
		expect(field().hasAttribute('aria-invalid')).toBe(false)
		expect(field().hasAttribute('aria-describedby')).toBe(false)
		expect(error().hidden).toBe(true)
	})

	it('accepts an empty width, which follows the theme', async () => {
		await open()
		type('')
		expect(field().hasAttribute('aria-invalid')).toBe(false)
	})

	it('refuses a width that is not a whole number or above the maximum', async () => {
		await open()
		type('250.5')
		expect(field().getAttribute('aria-invalid')).toBe('true')
		type('481')
		expect(field().getAttribute('aria-invalid')).toBe('true')
		type('480')
		expect(field().hasAttribute('aria-invalid')).toBe(false)
	})

	it('Save keeps an invalid width, points to the field and sends nothing', async () => {
		await open()
		const button = saveButton()
		type('100')
		expect(button.disabled).toBe(false)
		button.click()
		expect(saved).not.toHaveBeenCalled()
		expect(document.activeElement).toBe(field())
		expect(
			document.querySelectorAll('.thematiq-layout-panel__change'),
		).toHaveLength(1)
	})

	it('Save sends a valid width and empties the list once the server stored it', async () => {
		await open()
		const button = saveButton()
		type('300')
		button.click()
		expect(saved).toHaveBeenCalledTimes(1)
		expect(changes()).toHaveLength(1)
		document.dispatchEvent(new CustomEvent('thematiq:layout-saved'))
		expect(changes()).toHaveLength(0)
		// Saved now: leaving the panel keeps 300.
		registered.onClose()
		expect(field().value).toBe('300')
	})

	it('keeps a refused choice waiting and marks the width with the reason', async () => {
		await open()
		const button = saveButton()
		type('300')
		button.click()
		// Off while the server has the options in hand.
		expect(button.disabled).toBe(true)
		document.dispatchEvent(
			new CustomEvent('thematiq:layout-save-failed', {
				detail: {
					field: 'navigationWidth',
					controlId: 'thematiq-navigation-width-input',
					reason: 'Use a width from 200 to 480 pixels.',
				},
			}),
		)
		expect(changes()).toHaveLength(1)
		expect(button.disabled).toBe(false)
		expect(field().getAttribute('aria-invalid')).toBe('true')
		expect(error().textContent).toBe('Use a width from 200 to 480 pixels.')
		// Not saved: leaving the panel sets the width back.
		registered.onClose()
		expect(field().value).toBe('')
	})

	it('keeps a choice the server is storing when the panel closes meanwhile', async () => {
		await open()
		const button = saveButton()
		type('300')
		button.click()
		registered.onClose()
		expect(field().value).toBe('300')
		document.dispatchEvent(new CustomEvent('thematiq:layout-saved'))
		// Stored: opening and leaving the panel again keeps 300.
		registered.onOpen()
		registered.onClose()
		expect(field().value).toBe('300')
	})

	it('sets a refused choice back when the panel closed meanwhile', async () => {
		await open()
		const button = saveButton()
		type('300')
		button.click()
		registered.onClose()
		document.dispatchEvent(
			new CustomEvent('thematiq:layout-save-failed', {
				detail: { field: null, controlId: null, reason: '' },
			}),
		)
		expect(field().value).toBe('')
		expect(changes()).toHaveLength(0)
	})

	it('re-enables Save after a failed request and keeps the choice', async () => {
		await open()
		const button = saveButton()
		type('300')
		button.click()
		expect(button.disabled).toBe(true)
		document.dispatchEvent(
			new CustomEvent('thematiq:layout-save-failed', {
				detail: { field: null, controlId: null, reason: '' },
			}),
		)
		expect(button.disabled).toBe(false)
		expect(changes()).toHaveLength(1)
		expect(field().hasAttribute('aria-invalid')).toBe(false)
	})

	it('stops an invalid width on the overview card before its save handler', async () => {
		await open()
		document.getElementById('card-width').appendChild(field())
		type('90')
		expect(saved).not.toHaveBeenCalled()
		expect(field().getAttribute('aria-invalid')).toBe('true')
		type('250')
		expect(saved).toHaveBeenCalledTimes(1)
	})

	it('stops every other layout option on the card while the width is invalid', async () => {
		await open()
		const card = document.getElementById('card-width')
		const layout = document.getElementById('thematiq-workplace-layout')
		card.appendChild(field())
		card.appendChild(layout)
		const layoutSaved = vi.fn()
		layout.addEventListener('change', layoutSaved)
		type('90')
		layout.value = 'light'
		layout.dispatchEvent(new Event('change', { bubbles: true }))
		expect(layoutSaved).not.toHaveBeenCalled()
		// Says why, once, and leaves the focus where it is (WCAG 3.2.2).
		expect(document.activeElement).not.toBe(field())
		layout.dispatchEvent(new Event('change', { bubbles: true }))
		expect(toast).toHaveBeenCalledTimes(1)
		expect(toast).toHaveBeenCalledWith(
			'Correct the navigation width first: the layout options are saved together.',
		)
		type('250')
		layout.dispatchEvent(new Event('change', { bubbles: true }))
		expect(layoutSaved).toHaveBeenCalledTimes(1)
	})

	it('keeps other descriptions of the field', async () => {
		await open()
		field().setAttribute('aria-describedby', 'width-hint')
		type('100')
		expect(field().getAttribute('aria-describedby')).toBe(
			'thematiq-navigation-width-input-error width-hint',
		)
		type('300')
		expect(field().getAttribute('aria-describedby')).toBe('width-hint')
	})
})
