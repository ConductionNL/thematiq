/**
 * @vitest-environment jsdom
 *
 * The header line of Custom CSS and Email and documents says what is saved,
 * not what the form says: "On" only after a save that went through, and
 * still "Off" after a refused one (#2600).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const HEADER = `
	<section id="thematiq-page-header">
		<h1 class="thematiq-page-header__title">Themes and appearance</h1>
		<div id="thematiq-lead-line"></div>
		<div class="thematiq-tab-actions" id="thematiq-tab-actions"></div>
		<nav class="thematiq-page-header__crumbs"></nav>
		<p class="thematiq-page-header__intro"></p>
	</section>`

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
const lead = () => document.querySelector('#thematiq-lead-line').textContent
const $ = (id) => document.getElementById(id)

let added = []

async function open(page, script, hash) {
	window.t = (app, text, vars) =>
		String(text).replace(/\{(\w+)\}/g, (all, key) =>
			vars && key in vars ? String(vars[key]) : all,
		)
	window.scrollTo = vi.fn()
	document.body.innerHTML = HEADER + page
	window.history.replaceState(null, '', window.location.pathname)
	for (const target of [window, document]) {
		const original = target.addEventListener.bind(target)
		vi.spyOn(target, 'addEventListener').mockImplementation(
			(type, listener, options) => {
				added.push([target, type, listener])
				original(type, listener, options)
			},
		)
	}
	vi.resetModules()
	await import('../../js/admin-panels.js?t=' + Math.random())
	await import('../../js/' + script + '?t=' + Math.random())
	window.history.replaceState(null, '', hash)
	window.dispatchEvent(new HashChangeEvent('hashchange'))
}

afterEach(() => {
	vi.restoreAllMocks()
	added.forEach(([target, type, listener]) =>
		target.removeEventListener(type, listener),
	)
	added = []
	document.body.innerHTML = ''
	delete window.ThematiqPanels
	delete document.documentElement.dataset.thematiqOpenPanel
})

describe('Custom CSS header line', () => {
	beforeEach(async () => {
		await open(
			`<div id="nldesign-settings">
				<section class="thematiq-panel" data-thematiq-panel="css" hidden>
					<input type="checkbox" id="nldesign-custom-css-enabled">
					<div class="thematiq-css-panel__gutter"></div>
					<textarea id="nldesign-custom-css-input" rows="3"></textarea>
					<span id="nldesign-custom-css-feedback"></span>
					<button type="button" id="nldesign-custom-css-save"></button>
				</section>
			</div>`,
			'admin-custom-css-panel.js',
			'#css',
		)
		// js/admin.js has loaded: no CSS, off.
		saved(false, '')
	})

	/**
	 * What js/admin.js says once the CSS is loaded or a save went through.
	 *
	 * @param {boolean} enabled Whether the CSS is on.
	 * @param {string} css The stylesheet.
	 */
	function saved(enabled, css) {
		document.dispatchEvent(
			new CustomEvent('thematiq:custom-css', { detail: { enabled, css } }),
		)
	}

	it('stays off when the switch is ticked and the save is refused', async () => {
		expect(lead()).toBe('Off, 0 lines')
		$('nldesign-custom-css-enabled').click()
		const input = $('nldesign-custom-css-input')
		input.value = '@import url(https://example.org/x.css);'
		input.dispatchEvent(new Event('input'))
		expect(lead()).toBe('Off, 0 lines')

		// A refusal: js/admin.js shows it in red and says nothing is saved.
		const feedback = $('nldesign-custom-css-feedback')
		feedback.textContent = '@import is not allowed.'
		feedback.style.color = 'red'
		await flush()
		expect(lead()).toBe('Off, 0 lines')
	})

	it('says on after a save that went through', () => {
		$('nldesign-custom-css-enabled').click()
		saved(true, 'a { color: red; }')
		expect(lead()).toBe('On, 1 line')
	})
})

describe('Email and documents header line', () => {
	beforeEach(async () => {
		await open(
			`<div id="nldesign-settings">
				<section class="thematiq-panel" data-thematiq-panel="email" hidden>
					<section id="nldesign-email-theming" data-state="disabled">
						<input type="checkbox" id="nldesign-email-theming-enabled">
					</section>
					<div id="nldesign-documents-preview"></div>
				</section>
			</div>`,
			'admin-email-panel.js',
			'#email',
		)
	})

	it('stays off when the switch is ticked and the save is refused', () => {
		expect(lead()).toBe('Email template off, no document logo')
		$('nldesign-email-theming-enabled').click()
		expect(lead()).toBe('Email template off, no document logo')
		// invalid_footer: js/admin.js only reports it; data-state stays.
		document.dispatchEvent(
			new CustomEvent('thematiq:email-theming', { detail: { state: null } }),
		)
		expect(lead()).toBe('Email template off, no document logo')
	})

	it('says on after a save that went through', () => {
		$('nldesign-email-theming-enabled').click()
		$('nldesign-email-theming').setAttribute('data-state', 'enabled')
		document.dispatchEvent(
			new CustomEvent('thematiq:email-theming', {
				detail: { state: { state: 'enabled' } },
			}),
		)
		expect(lead()).toBe('Email template on, no document logo')
	})
})
