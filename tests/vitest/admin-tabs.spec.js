/**
 * @vitest-environment jsdom
 *
 * The tabs of the Theming page (js/admin-tabs.js): the eight tabs TqBeheerKop
 * draws under the page header, the open tab in the URL fragment, Nextcloud's
 * own form as a tab, a panel's hash landing on the tab whose row lists it, and
 * the old #appearance and #more fragments landing on their new tab.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-settings-tabs-boards/specs/admin-settings/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const TABS = [
	['general', 'General'],
	['nextcloud', 'Name, colour and logo'],
	['sets', 'Own sets and gallery'],
	['layout', 'Layout'],
	['typography', 'Lettering and dark variant'],
	['tokens', 'Components and tokens'],
	['groups', 'Groups and apps'],
	['log', 'Changes'],
]

// The rows under the strip, as page-header.php draws them: tab => [landing, panels].
const ROWS = {
	general: ['', ['set']],
	sets: ['own-sets', ['own-sets', 'gallery', 'switches', 'bundle']],
	layout: ['layout', ['layout', 'environment', 'assistant']],
	typography: ['', ['typography', 'fonts', 'dark', 'contrast']],
	tokens: ['components', ['components', 'motion', 'own-tokens', 'css']],
	groups: ['groups', ['groups', 'brands', 'email']],
	log: ['log', ['log']],
}

// The tabs with cards of their own; the others show only their panels.
const OWN = ['general', 'nextcloud', 'layout', 'typography']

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
		${Object.entries(ROWS)
			.map(
				([tab, [landing, panels]]) =>
					`<nav class="thematiq-subtabs" data-thematiq-subtabs="${tab}"${landing !== '' ? ` data-thematiq-landing="${landing}"` : ''} hidden>${panels
						.map((panel) =>
							panels.length > 1
								? `<a data-thematiq-subtab="${panel}" href="#${panel === landing ? tab : panel}">${panel}</a>`
								: `<span data-thematiq-subtab="${panel}" hidden></span>`,
						)
						.join('')}</nav>`,
			)
			.join('')}
		<div id="settings-admin-theming">Name, colour and logo of Nextcloud</div>
		<div id="nldesign-settings">
			<div class="thematiq-tab" data-thematiq-tab="general" role="tabpanel">
				<section id="thematiq-version-card">Thematiq</section>
				<div id="nldesign-preview"></div>
			</div>
			<div class="thematiq-tab" data-thematiq-tab="layout" role="tabpanel" hidden>
				<a href="#layout" id="all-options">All options</a>
			</div>
			<div class="thematiq-tab" data-thematiq-tab="typography" role="tabpanel" hidden>
				<a href="#dark">View and adjust</a>
			</div>
			<section data-thematiq-panel="set" hidden></section>
			<section data-thematiq-panel="fonts" hidden></section>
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
		delete window.ThematiqPanels
	})

	afterEach(() => {
		vi.restoreAllMocks()
		listeners.forEach(([type, listener, options]) =>
			window.removeEventListener(type, listener, options),
		)
		listeners = []
	})

	it('draws the eight tabs of TqBeheerKop and opens General, with the version card, on arrival', async () => {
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
		expect(shown()).toEqual(OWN.includes(id) ? [id] : [])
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
		document.getElementById('thematiq-tab-button-typography').click()
		window.dispatchEvent(new HashChangeEvent('hashchange'))

		expect(window.location.hash).toBe('#typography')
		expect(selected()).toEqual(['typography'])
		expect(shown()).toEqual(['typography'])
		const button = document.getElementById('thematiq-tab-button-typography')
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
		expect(selected()).toEqual(['log'])
		expect(document.activeElement.id).toBe('thematiq-tab-button-log')

		document
			.getElementById('thematiq-tab-button-log')
			.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'Home', bubbles: true }),
			)
		window.dispatchEvent(new HashChangeEvent('hashchange'))
		expect(selected()).toEqual(['general'])
	})

	it.each(
		Object.entries(ROWS).flatMap(([tab, [, panels]]) =>
			panels.map((panel) => [panel, tab]),
		),
	)('lands #%s on the tab %s', async (panel, tab) => {
		await load('#' + panel)

		expect(selected()).toEqual([tab])
	})

	it('shows only the row of the open tab and marks the open panel in it', async () => {
		await load('#fonts')

		const rows = [...document.querySelectorAll('[data-thematiq-subtabs]')]
		expect(
			rows
				.filter((row) => row.hidden === false)
				.map((row) => row.dataset.thematiqSubtabs),
		).toEqual(['typography'])
		expect(
			document
				.querySelector('[data-thematiq-subtab="fonts"]')
				.getAttribute('aria-current'),
		).toBe('page')

		hashTo('#sets')
		expect(
			rows
				.filter((row) => row.hidden === false)
				.map((row) => row.dataset.thematiqSubtabs),
		).toEqual(['sets'])
		expect(
			document
				.querySelector('[data-thematiq-subtab="own-sets"]')
				.getAttribute('aria-current'),
		).toBe('page')
		expect(
			document
				.querySelector('[data-thematiq-subtab="fonts"]')
				.hasAttribute('aria-current'),
		).toBe(false)
	})

	it('hides the row of a tab with one panel', async () => {
		await load('#log')

		expect(document.querySelector('[data-thematiq-subtabs="log"]').hidden).toBe(
			true,
		)
	})

	it('gives a token set panel (#set/<id>) to General', async () => {
		await load('#set/rijkshuisstijl')

		expect(selected()).toEqual(['general'])
	})

	it.each([
		['#appearance', 'layout'],
		['#more', 'tokens'],
	])('sends the old %s fragment to the tab %s', async (hash, tab) => {
		const open = vi.fn(() => true)
		window.ThematiqPanels = { open }
		await load(hash)

		expect(selected()).toEqual([tab])
		expect(window.location.hash).toBe('#' + tab)
		expect(open).toHaveBeenCalledWith(tab)
	})

	it("gives the preview's own fragment to the tab that holds the preview", async () => {
		await load('#preview=status/primary-button')

		expect(selected()).toEqual(['general'])
	})

	it('keeps the open tab on a fragment it does not know', async () => {
		await load('#tokens')
		hashTo('#nothing-here')

		expect(selected()).toEqual(['tokens'])
		expect(window.ThematiqTabs.isTab('#typography')).toBe(true)
		expect(window.ThematiqTabs.isTab('#fonts')).toBe(false)
	})
})
