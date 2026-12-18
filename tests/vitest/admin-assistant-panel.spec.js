/**
 * @vitest-environment jsdom
 *
 * The AI assistant panel (js/admin-assistant-panel.js, the TqAiAssistant
 * board): the preview mirrored into the sample panel, the header line and
 * the save's answer as a pill.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const PAGE = `
	<section id="thematiq-page-header">
		<h1 class="thematiq-page-header__title">Themes and appearance</h1>
		<div id="thematiq-lead-line"></div>
		<div class="thematiq-tab-actions" id="thematiq-tab-actions"></div>
		<nav class="thematiq-page-header__crumbs"></nav>
		<p class="thematiq-page-header__intro"></p>
	</section>
	<div id="nldesign-settings">
		<section class="thematiq-panel" data-thematiq-panel="assistant" hidden>
			<input type="checkbox" id="nldesign-assistant-mark-enabled" checked>
			<div id="nldesign-assistant-mark-preview"><p class="nldesign-assistant-mark-sample">Approved by Zuiddrecht</p></div>
			<span id="nldesign-assistant-mark-feedback"></span>
			<div class="thematiq-assistant-panel__sample-foot"></div>
		</section>
	</div>
`

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('AI assistant panel', () => {
	let added = []

	beforeEach(async () => {
		window.t = (app, text) => text
		window.scrollTo = vi.fn()
		document.body.innerHTML = PAGE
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
		await import('../../js/admin-assistant-panel.js?t=' + Math.random())
		window.history.replaceState(null, '', '#assistant')
		window.dispatchEvent(new HashChangeEvent('hashchange'))
	})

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

	const lead = () => document.querySelector('#thematiq-lead-line').textContent
	const saved = (enabled) =>
		document.dispatchEvent(
			new CustomEvent('thematiq:assistant-mark', { detail: { enabled } }),
		)

	it('opens with the title and whether the saved mark is on', () => {
		expect(
			document.querySelector('.thematiq-page-header__title').textContent,
		).toBe('AI assistant')
		expect(lead()).toBe('On, users see the approved mark')
		saved(false)
		expect(lead()).toBe('Off, users see no mark')
	})

	it('does not follow the checkbox before a save, nor after a refused one (#2580)', () => {
		saved(false)
		const toggle = document.getElementById('nldesign-assistant-mark-enabled')
		toggle.checked = true
		toggle.dispatchEvent(new Event('change'))
		expect(lead()).toBe('Off, users see no mark')
		// A refusal unticks the box in script and saves nothing: still off.
		toggle.checked = false
		expect(lead()).toBe('Off, users see no mark')
		saved(true)
		expect(lead()).toBe('On, users see the approved mark')
	})

	it('shows the preview in the footer of the sample panel, also after a change', async () => {
		const foot = () =>
			document.querySelector('.thematiq-assistant-panel__sample-foot')
		expect(foot().textContent).toBe('Approved by Zuiddrecht')
		const preview = document.getElementById('nldesign-assistant-mark-preview')
		preview.innerHTML =
			'<p class="nldesign-assistant-mark-sample">Approved by Utrecht</p>'
		await flush()
		expect(foot().textContent).toBe('Approved by Utrecht')
		// The note that there is no mark stays in the preview.
		preview.innerHTML =
			'<p class="nldesign-assistant-mark-none">Off, users see no mark</p>'
		await flush()
		expect(foot().textContent).toBe('')
	})

	it('marks a refused save', async () => {
		const feedback = document.getElementById('nldesign-assistant-mark-feedback')
		feedback.textContent = 'Set a name first.'
		await flush()
		expect(
			feedback.classList.contains('thematiq-css-panel__feedback--error'),
		).toBe(true)
		feedback.textContent = 'AI assistant settings saved.'
		await flush()
		expect(
			feedback.classList.contains('thematiq-css-panel__feedback--error'),
		).toBe(false)
	})
})
