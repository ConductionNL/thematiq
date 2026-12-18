/**
 * @vitest-environment jsdom
 *
 * A tab of the strip that opens a panel (js/admin-panels.js with js/admin-tabs.js)
 * keeps keyboard focus on the tab, so the arrow keys go on through the strip. A panel
 * opened any other way, such as from a link, still takes focus to the page title.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const TABS = [
	['general', 'General'],
	['log', 'Changes'],
	['typography', 'Lettering and dark variant'],
]

const PAGE = `
	<section id="thematiq-page-header">
		<h1 id="thematiq-page-title" class="thematiq-page-header__title">General</h1>
		<nav class="thematiq-page-header__crumbs"></nav>
		<p class="thematiq-page-header__intro"></p>
	</section>
	<div class="thematiq-tabs" id="thematiq-tabs" role="tablist">
		${TABS.map(
			([id, label], index) =>
				`<button type="button" role="tab" id="thematiq-tab-button-${id}" data-thematiq-tab-button="${id}"
					aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}">${label}</button>`,
		).join('')}
	</div>
	<div data-thematiq-subtabs="log" hidden>
		<span data-thematiq-subtab="log" data-thematiq-landing hidden></span>
	</div>
	<a class="thematiq-card__link" href="#log">Changes</a>
	<div class="thematiq-action-row">
		<div id="thematiq-lead-line"></div>
		<div id="thematiq-tab-actions"></div>
	</div>
	<div id="settings-admin-theming"></div>
	<div id="nldesign-settings">
		<div class="thematiq-tab" data-thematiq-tab="general"></div>
		<div class="thematiq-tab" data-thematiq-tab="typography" hidden></div>
		<section data-thematiq-panel="log" hidden></section>
	</div>
`

let added = []

async function load() {
	window.history.replaceState(null, '', window.location.pathname + '#general')
	const original = window.addEventListener.bind(window)
	vi.spyOn(window, 'addEventListener').mockImplementation(
		(type, listener, options) => {
			added.push([type, listener, options])
			original(type, listener, options)
		},
	)
	vi.resetModules()
	await import('../../js/admin-panels.js?t=' + Math.random())
	await import('../../js/admin-tabs.js?t=' + Math.random())
	window.ThematiqPanels.register('log', { title: 'Changes' })
}

/** Announce the fragment the tab set, as the browser does after the handler returns. */
function announce() {
	window.dispatchEvent(new HashChangeEvent('hashchange'))
}

describe('a tab that opens a panel', () => {
	beforeEach(() => {
		window.t = (app, text) => text
		window.scrollTo = vi.fn()
		document.body.innerHTML = PAGE
	})

	afterEach(() => {
		vi.restoreAllMocks()
		added.forEach(([type, listener, options]) =>
			window.removeEventListener(type, listener, options),
		)
		added = []
		delete window.ThematiqPanels
		delete window.ThematiqTabs
		delete document.documentElement.dataset.thematiqOpenPanel
		delete document.documentElement.dataset.thematiqOpenTab
		window.history.replaceState(null, '', window.location.pathname)
	})

	it('keeps focus on the tab an arrow key opened', async () => {
		await load()
		const general = document.getElementById('thematiq-tab-button-general')
		general.focus()
		general.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
		)
		announce()
		expect(document.documentElement.dataset.thematiqOpenPanel).toBe('log')
		expect(document.activeElement.id).toBe('thematiq-tab-button-log')
	})

	it('keeps focus on the tab an arrow key moved to out of a panel', async () => {
		await load()
		const general = document.getElementById('thematiq-tab-button-general')
		general.focus()
		general.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
		)
		announce()
		const log = document.getElementById('thematiq-tab-button-log')
		log.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
		)
		announce()
		expect(document.documentElement.dataset.thematiqOpenPanel).toBeUndefined()
		expect(document.activeElement.id).toBe('thematiq-tab-button-typography')
	})

	it('still takes focus to the title when a link opens the panel', async () => {
		await load()
		document.body.focus()
		window.history.replaceState(null, '', window.location.pathname + '#log')
		announce()
		expect(document.documentElement.dataset.thematiqOpenPanel).toBe('log')
		expect(document.activeElement.id).toBe('thematiq-page-title')
	})
})
