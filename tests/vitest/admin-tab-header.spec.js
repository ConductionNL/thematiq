/**
 * @vitest-environment jsdom
 *
 * The head of the Theming page on every tab (js/admin-panels.js with js/admin-tabs.js):
 * a tab without a panel open is named in the head as a panel is, with the same
 * breadcrumb and scope line, so the head keeps one layout from tab to tab.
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
	['typography', 'Lettering and dark variant'],
	['log', 'Changes'],
]

const PAGE = `
	<section id="thematiq-page-header">
		<h1 class="thematiq-page-header__title">General</h1>
		<nav class="thematiq-page-header__crumbs"></nav>
		<p class="thematiq-page-header__intro"></p>
	</section>
	<div class="thematiq-tabs" role="tablist">
		${TABS.map(
			([id, label]) =>
				`<button type="button" role="tab" data-thematiq-tab-button="${id}">${label}</button>`,
		).join('')}
	</div>
	<div data-thematiq-subtabs="log" hidden>
		<span data-thematiq-subtab="log" data-thematiq-landing hidden></span>
	</div>
	<div data-thematiq-subtabs="typography" hidden>
		<span data-thematiq-subtab="fonts" hidden></span>
	</div>
	<div class="thematiq-action-row">
		<div id="thematiq-lead-line"></div>
		<div id="thematiq-tab-actions"></div>
	</div>
	<div id="settings-admin-theming"></div>
	<div id="nldesign-settings">
		<div class="thematiq-tab" data-thematiq-tab="general"></div>
		<div class="thematiq-tab" data-thematiq-tab="typography" hidden></div>
		<section data-thematiq-panel="log" hidden></section>
		<section data-thematiq-panel="fonts" hidden></section>
	</div>
`

let added = []

/** Load both scripts on a fragment, keeping their listeners so the next test starts clean. */
async function load(hash = '') {
	window.history.replaceState(
		null,
		'',
		hash === '' ? window.location.pathname : hash,
	)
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
	window.ThematiqPanels.register('fonts', { title: 'Typefaces' })
}

/** Change the fragment and announce it once, as the browser does. */
function hashTo(hash) {
	window.history.replaceState(
		null,
		'',
		hash === '#' ? window.location.pathname + '#' : hash,
	)
	window.dispatchEvent(new HashChangeEvent('hashchange'))
}

/** The head: its title, the names in the breadcrumb and the scope line. */
function head() {
	return {
		title: document.querySelector('.thematiq-page-header__title').textContent,
		crumbs: [
			...document.querySelectorAll(
				'.thematiq-page-header__crumbs > :not([aria-hidden])',
			),
		].map((el) => el.textContent),
		scope: document.querySelector('.thematiq-page-header__intro').textContent,
	}
}

describe('the head on every tab', () => {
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

	it('names General on arrival the way a panel names itself', async () => {
		await load()
		expect(head()).toEqual({
			title: 'General',
			crumbs: [
				'Administration settings',
				'Themes and appearance',
				'Thematiq',
				'General',
			],
			scope: 'applies to the whole organisation',
		})
	})

	it('titles a tab without a panel with its own label', async () => {
		await load('#typography')
		expect(head().title).toBe('Lettering and dark variant')
		expect(head().crumbs.at(-1)).toBe('Lettering and dark variant')
		hashTo('#nextcloud')
		expect(head().title).toBe('Name, colour and logo')
	})

	it('gives the tab its head back when a panel closes on another tab', async () => {
		await load('#log')
		expect(head().title).toBe('Changes')
		expect(document.documentElement.dataset.thematiqOpenPanel).toBe('log')
		hashTo('#typography')
		expect(document.documentElement.dataset.thematiqOpenPanel).toBeUndefined()
		expect(head()).toEqual({
			title: 'Lettering and dark variant',
			crumbs: [
				'Administration settings',
				'Themes and appearance',
				'Thematiq',
				'Lettering and dark variant',
			],
			scope: 'applies to the whole organisation',
		})
	})

	it('opens General on a bare # instead of an empty page (#2574)', async () => {
		await load('#log')
		hashTo('#')
		expect(document.documentElement.dataset.thematiqOpenPanel).toBeUndefined()
		expect(document.documentElement.dataset.thematiqOpenTab).toBe('general')
		expect(document.querySelector('[data-thematiq-tab="general"]').hidden).toBe(
			false,
		)
		expect(head().title).toBe('General')
	})

	it('leads Themes and appearance and a bare # crumb to General (#2574)', async () => {
		await load()
		window.ThematiqPanels.register('fonts', {
			title: 'Typefaces',
			crumbs: [{ text: 'Token sets', href: '#' }],
		})
		hashTo('#fonts')
		const links = [
			...document.querySelectorAll('.thematiq-page-header__crumbs a'),
		].map((a) => [a.textContent, a.getAttribute('href')])
		expect(links).toEqual([
			['Themes and appearance', '#general'],
			['Token sets', '#general'],
		])
	})

	it('keeps the panel in the head while it is open on its own tab', async () => {
		await load('#typography')
		hashTo('#fonts')
		expect(head().title).toBe('Typefaces')
		hashTo('#typography')
		expect(head().title).toBe('Lettering and dark variant')
	})
})
