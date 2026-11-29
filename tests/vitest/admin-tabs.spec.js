/**
 * @vitest-environment jsdom
 *
 * The tabs of the Theming page (js/admin-tabs.js): the strip under the page
 * header, the open tab in the URL fragment, Nextcloud's own form as a tab, and
 * a panel's hash landing on the tab that links to it.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const TABS = [
	['general', 'General'],
	['nextcloud', 'Name, colour and logo'],
	['appearance', 'Layout and dark variant'],
	['more', 'More settings'],
]

const PAGE = `
	<div class="settings-content">
		<section id="thematiq-page-header"></section>
		<div class="thematiq-tabs" role="tablist">
			${TABS.map(
				([id, label], index) =>
					`<button type="button" role="tab" id="thematiq-tab-button-${id}" data-thematiq-tab-button="${id}"
						aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}">${label}</button>`,
			).join('')}
		</div>
		<div id="settings-admin-theming">Name, colour and logo of Nextcloud</div>
		<div id="nldesign-settings">
			<div class="thematiq-tab" data-thematiq-tab="general" role="tabpanel">
				<section id="thematiq-version-card">Thematiq</section>
				<div id="nldesign-preview"></div>
			</div>
			<div class="thematiq-tab" data-thematiq-tab="appearance" role="tabpanel" hidden>
				<a href="#layout" id="all-options">All options</a>
			</div>
			<div class="thematiq-tab" data-thematiq-tab="more" role="tabpanel" hidden>
				<a href="#fonts">Typefaces</a>
			</div>
		</div>
	</div>
`

let listeners = []

/** Load the script on a fragment, keeping its listeners so the next test starts clean. */
async function load(hash = '') {
	window.history.replaceState(
		null,
		'',
		hash === '' ? window.location.pathname : hash,
	)
	const original = window.addEventListener.bind(window)
	vi.spyOn(window, 'addEventListener').mockImplementation(
		(type, listener, options) => {
			listeners.push([type, listener, options])
			original(type, listener, options)
		},
	)
	vi.resetModules()
	await import('../../js/admin-tabs.js?t=' + Math.random())
}

/** Change the fragment and announce it once, as the browser does. */
function hashTo(hash) {
	window.history.replaceState(
		null,
		'',
		hash === '#' ? window.location.pathname : hash,
	)
	window.dispatchEvent(new HashChangeEvent('hashchange'))
}

/** The ids of the shown tab panels. */
function shown() {
	const ids = []
	if (document.getElementById('settings-admin-theming').hidden === false) {
		ids.push('nextcloud')
	}
	document.querySelectorAll('[data-thematiq-tab]').forEach((panel) => {
		if (panel.hidden === false) {
			ids.push(panel.getAttribute('data-thematiq-tab'))
		}
	})
	return ids
}

/** The id of the selected tab button(s). */
function selected() {
	return [...document.querySelectorAll('[role="tab"]')]
		.filter((button) => button.getAttribute('aria-selected') === 'true')
		.map((button) => button.getAttribute('data-thematiq-tab-button'))
}

describe('tabs of the Theming page', () => {
	beforeEach(() => {
		document.body.innerHTML = PAGE
		delete document.documentElement.dataset.thematiqOpenTab
	})

	afterEach(() => {
		vi.restoreAllMocks()
		listeners.forEach(([type, listener, options]) =>
			window.removeEventListener(type, listener, options),
		)
		listeners = []
	})

	it('draws four tabs in sentence case and opens General, with the version card, on arrival', async () => {
		await load()

		expect(
			[...document.querySelectorAll('[role="tab"]')].map((b) => b.textContent),
		).toEqual(TABS.map(([, label]) => label))
		expect(selected()).toEqual(['general'])
		expect(shown()).toEqual(['general'])
		expect(
			document
				.querySelector('[data-thematiq-tab="general"]')
				.contains(document.getElementById('thematiq-version-card')),
		).toBe(true)
		expect(document.documentElement.dataset.thematiqOpenTab).toBe('general')
	})

	it.each(TABS.map(([id]) => id))('opens #%s from the fragment', async (id) => {
		await load('#' + id)

		expect(selected()).toEqual([id])
		expect(shown()).toEqual([id])
	})

	it("makes Nextcloud's own form the panel of its tab", async () => {
		await load()
		const core = document.getElementById('settings-admin-theming')

		expect(core.getAttribute('role')).toBe('tabpanel')
		expect(core.getAttribute('aria-labelledby')).toBe(
			'thematiq-tab-button-nextcloud',
		)
		expect(core.hidden).toBe(true)
	})

	it('puts a clicked tab in the fragment and follows it', async () => {
		await load()
		document.getElementById('thematiq-tab-button-appearance').click()
		window.dispatchEvent(new HashChangeEvent('hashchange'))

		expect(window.location.hash).toBe('#appearance')
		expect(selected()).toEqual(['appearance'])
		expect(shown()).toEqual(['appearance'])
		const button = document.getElementById('thematiq-tab-button-appearance')
		expect(button.getAttribute('tabindex')).toBe('0')
		expect(
			document
				.getElementById('thematiq-tab-button-general')
				.getAttribute('tabindex'),
		).toBe('-1')
	})

	it('moves with the arrow keys, Home and End', async () => {
		await load()
		const general = document.getElementById('thematiq-tab-button-general')
		general.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
		)
		window.dispatchEvent(new HashChangeEvent('hashchange'))
		expect(selected()).toEqual(['more'])
		expect(document.activeElement.id).toBe('thematiq-tab-button-more')

		document
			.getElementById('thematiq-tab-button-more')
			.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'Home', bubbles: true }),
			)
		window.dispatchEvent(new HashChangeEvent('hashchange'))
		expect(selected()).toEqual(['general'])
	})

	it("opens the tab that links to a panel's hash, and keeps it when the panel closes", async () => {
		await load('#layout')
		expect(selected()).toEqual(['appearance'])

		hashTo('#')
		expect(selected()).toEqual(['appearance'])

		hashTo('#fonts')
		expect(selected()).toEqual(['more'])
	})

	it("gives the preview's own fragment to the tab that holds the preview", async () => {
		await load('#preview=status/primary-button')

		expect(selected()).toEqual(['general'])
	})

	it('keeps the open tab on a fragment it does not know', async () => {
		await load('#more')
		hashTo('#nothing-here')

		expect(selected()).toEqual(['more'])
		expect(window.ThematiqTabs.isTab('#appearance')).toBe(true)
		expect(window.ThematiqTabs.isTab('#layout')).toBe(false)
	})
})
