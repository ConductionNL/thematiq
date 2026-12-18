/**
 * @vitest-environment jsdom
 *
 * The two create switches in the Menu card of Layout and options
 * (js/admin-layout-panel.js, board TqLayout): a toggle waits in the preview
 * until Save in the header, which saves only its own key for everyone, says
 * Saved, and on a failure says why and sets the switch back; leaving the panel
 * unsaved sets it back; with the classic menu both are disabled.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-the-defaults-on-thematiqs-admin-page-req-tqqt-003
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-the-contacts-menu-default-on-thematiqs-admin-page-req-tqcm-002
 * @spec openspec/specs/admin-settings/spec.md#requirement-layout-and-options-wait-for-save-req-aset-105
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The Menu card as templates/settings/admin.php draws it.
 *
 * @param {boolean} classic The classic menu is chosen.
 * @return {string} The markup.
 */
function card(classic) {
	const off = classic ? ' disabled' : ''
	return `
		<section class="thematiq-panel" data-thematiq-panel="layout">
			<form>
				<div class="thematiq-create-switches"${classic ? ' data-classic-menu' : ''}>
					<div class="nldesign-option">
						<input type="checkbox" class="checkbox" role="switch" id="thematiq-showCreateButton" data-menu-key="showCreateButton" checked${off}>
						<label for="thematiq-showCreateButton">Create button in the top bar</label>
					</div>
					<div class="nldesign-option">
						<input type="checkbox" class="checkbox" role="switch" id="thematiq-showCreateRow" data-menu-key="showCreateRow" checked${off}>
						<label for="thematiq-showCreateRow">Create row in the apps menu</label>
					</div>
					<div class="nldesign-option">
						<input type="checkbox" class="checkbox" role="switch" id="thematiq-showContactsMenu" data-menu-key="showContactsMenu" data-any-menu-style checked>
						<label for="thematiq-showContactsMenu">Contacts button in the top bar</label>
					</div>
					${classic ? '<p id="thematiq-create-switches-classic">Only with the workplace menu.</p>' : ''}
					<p class="hidden-visually thematiq-create-switches__live" role="status" aria-live="polite"></p>
					<p class="thematiq-create-switches__alert" role="alert" hidden></p>
				</div>
			</form>
			<aside>
				<span class="thematiq-panel__count"></span>
				<span class="thematiq-layout-panel__summary"></span>
				<div class="thematiq-layout-panel__changes"></div>
			</aside>
		</section>
		<div class="nldesign-option thematiq-menu-switch">
			<input type="checkbox" class="checkbox" role="switch" id="nldesign-show-menu-labels" data-menu-key="topBarTitles">
			<label for="nldesign-show-menu-labels">Show titles in the top bar</label>
			<p class="hidden-visually thematiq-create-switches__live" role="status" aria-live="polite"></p>
			<p class="thematiq-create-switches__alert" role="alert" hidden></p>
		</div>`
}

// The panel as js/admin-panels.js would describe it, and its header's Save.
let panel = null
let saveButton = null

// The script's document listeners, removed after each test.
let listeners = []

/**
 * Load the panel script over the page.
 *
 * @param {boolean} classic The classic menu is chosen.
 * @return {Promise<void>}
 */
async function load(classic = false) {
	document.body.innerHTML = card(classic)
	panel = null
	window.ThematiqPanels = {
		register: (hash, config) => {
			panel = config
		},
	}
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
	saveButton = panel.actions()[1]
	document.body.appendChild(saveButton)
}

const summary = () =>
	document.querySelector('.thematiq-layout-panel__summary').textContent

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

/**
 * Toggle a switch as a person does.
 *
 * @param {string} key The menu key.
 * @return {HTMLInputElement} The switch.
 */
function toggle(key) {
	const input = document.getElementById('thematiq-' + key)
	input.checked = !input.checked
	input.dispatchEvent(new Event('change', { bubbles: true }))
	return input
}

describe('the create switches of the Menu card', () => {
	beforeEach(() => {
		window.OC = {
			requestToken: 'token',
			generateUrl: (path) => '/index.php' + path,
		}
		window.OCP = {
			InitialState: { loadState: (app, key, fallback) => fallback },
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

	it('holds a toggle until Save', async () => {
		const fetch = vi.fn(() => Promise.resolve({ ok: true }))
		vi.stubGlobal('fetch', fetch)
		await load()
		expect(saveButton.textContent).toBe('Save')
		expect(
			saveButton.classList.contains('thematiq-page-header__action--primary'),
		).toBe(true)
		expect(saveButton.disabled).toBe(true)

		const input = toggle('showCreateRow')
		await flush()

		expect(fetch).not.toHaveBeenCalled()
		expect(input.checked).toBe(false)
		expect(summary()).toBe('1 choice, only in the preview until you save.')
		expect(document.querySelector('.thematiq-panel__count').textContent).toBe(
			'1',
		)
		expect(saveButton.disabled).toBe(false)
	})

	it('saves only the toggled key for everyone on Save and says Saved', async () => {
		const fetch = vi.fn(() =>
			Promise.resolve({ ok: true, json: () => Promise.resolve({}) }),
		)
		vi.stubGlobal('fetch', fetch)
		await load()

		const input = toggle('showCreateRow')
		saveButton.click()
		await flush()

		expect(fetch).toHaveBeenCalledTimes(1)
		const [url, options] = fetch.mock.calls[0]
		expect(url).toBe('/index.php/apps/thematiq/app-menu/defaults')
		expect(options.method).toBe('POST')
		expect(options.headers.requesttoken).toBe('token')
		expect(JSON.parse(options.body)).toEqual({
			settings: { showCreateRow: false },
		})
		expect(input.checked).toBe(false)
		expect(
			document.querySelector('.thematiq-create-switches__live').textContent,
		).toBe('Saved')
		expect(
			document.querySelector('.thematiq-create-switches__alert').hidden,
		).toBe(true)
		expect(summary()).toBe('No choices waiting to be saved.')
		expect(saveButton.disabled).toBe(true)
	})

	it('sends every waiting switch on Save, each with its own key', async () => {
		const fetch = vi.fn(() => Promise.resolve({ ok: true }))
		vi.stubGlobal('fetch', fetch)
		await load()

		toggle('showCreateButton')
		toggle('showContactsMenu')
		expect(summary()).toBe('2 choices, only in the preview until you save.')
		saveButton.click()
		await flush()

		expect(
			fetch.mock.calls.map(([, options]) => JSON.parse(options.body)),
		).toEqual([
			{ settings: { showCreateButton: false } },
			{ settings: { showContactsMenu: false } },
		])
	})

	it('lists the change among the changes in this session', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(() => Promise.resolve({ ok: true })),
		)
		await load()

		toggle('showCreateButton')
		await flush()

		const changes = document.querySelector(
			'.thematiq-layout-panel__changes',
		).textContent
		expect(changes).toContain('Create button in the top bar')
		expect(changes).toContain('off')
	})

	it('drops a choice set back to its saved value from the list', async () => {
		const fetch = vi.fn(() => Promise.resolve({ ok: true }))
		vi.stubGlobal('fetch', fetch)
		await load()

		toggle('showCreateButton')
		toggle('showCreateButton')

		expect(summary()).toBe('No choices waiting to be saved.')
		expect(saveButton.disabled).toBe(true)
		expect(fetch).not.toHaveBeenCalled()
	})

	it('sets waiting choices back when the panel closes, saving nothing', async () => {
		const fetch = vi.fn(() => Promise.resolve({ ok: true }))
		vi.stubGlobal('fetch', fetch)
		await load()

		const input = toggle('showCreateRow')
		panel.onClose()

		expect(input.checked).toBe(true)
		expect(fetch).not.toHaveBeenCalled()
		expect(summary()).toBe('No choices waiting to be saved.')
	})

	it('saves a menu switch on the overview at once', async () => {
		const fetch = vi.fn(() => Promise.resolve({ ok: true }))
		vi.stubGlobal('fetch', fetch)
		await load()

		const input = document.getElementById('nldesign-show-menu-labels')
		input.checked = true
		input.dispatchEvent(new Event('change', { bubbles: true }))
		await flush()

		expect(fetch).toHaveBeenCalledTimes(1)
		expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
			settings: { topBarTitles: true },
		})
		expect(saveButton.disabled).toBe(true)
	})

	it('says why and sets the switch back when the save fails', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(() => Promise.resolve({ ok: false, status: 403 })),
		)
		await load()

		const input = toggle('showCreateButton')
		saveButton.click()
		await flush()

		expect(input.checked).toBe(true)
		const alert = document.querySelector('.thematiq-create-switches__alert')
		expect(alert.hidden).toBe(false)
		expect(alert.textContent).toBe('The setting could not be saved: 403')
		expect(
			document.querySelector('.thematiq-create-switches__live').textContent,
		).toBe('')

		// Back at its saved value, so switching it off again waits for Save once more.
		toggle('showCreateButton')
		expect(summary()).toBe('1 choice, only in the preview until you save.')
	})

	it('disables the create switches with the classic menu', async () => {
		vi.stubGlobal('fetch', vi.fn())
		await load(true)

		for (const key of ['showCreateButton', 'showCreateRow']) {
			expect(document.getElementById('thematiq-' + key).disabled).toBe(true)
		}
		expect(
			document.getElementById('thematiq-create-switches-classic').textContent,
		).toBe('Only with the workplace menu.')
	})

	it('keeps the contacts button switch enabled with the classic menu', async () => {
		const fetch = vi.fn(() => Promise.resolve({ ok: true }))
		vi.stubGlobal('fetch', fetch)
		await load(true)

		const input = document.getElementById('thematiq-showContactsMenu')
		expect(input.disabled).toBe(false)
		toggle('showContactsMenu')
		saveButton.click()
		await flush()
		expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
			settings: { showContactsMenu: false },
		})
		expect(
			document.querySelector('.thematiq-create-switches__live').textContent,
		).toBe('Saved')
	})
})
