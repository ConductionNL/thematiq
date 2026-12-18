/**
 * @vitest-environment jsdom
 *
 * An arrow key in the tab strip leaves focus on the tab it opens (#2522). A
 * browser following the new fragment focuses the element with that id
 * (Nextcloud's #nextcloud logo link) or the page, so js/admin-tabs.js puts
 * focus back on the tab after it sets the fragment. jsdom does not move focus
 * on a fragment, so the spec also checks the focus comes after the fragment.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const TABS = ['general', 'nextcloud', 'sets', 'layout']

const PAGE = `
	<header><a id="nextcloud" href="/apps/dashboard/">Nextcloud</a></header>
	<div class="thematiq-tabs" id="thematiq-tabs" role="tablist">
		${TABS.map(
			(id, index) =>
				`<button type="button" role="tab" id="thematiq-tab-button-${id}" data-thematiq-tab-button="${id}"
					aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}">${id}</button>`,
		).join('')}
	</div>
	<div id="settings-admin-theming"></div>
	<div class="thematiq-tab" data-thematiq-tab="general"></div>
	<div class="thematiq-tab" data-thematiq-tab="layout" hidden></div>
`

let listeners = []

function press(key) {
	document.activeElement.dispatchEvent(
		new KeyboardEvent('keydown', { key, bubbles: true }),
	)
}

describe('arrow keys in the tab strip', () => {
	let focusCalls

	beforeEach(async () => {
		document.body.innerHTML = PAGE
		window.history.replaceState(null, '', window.location.pathname + '#general')
		const original = window.addEventListener.bind(window)
		vi.spyOn(window, 'addEventListener').mockImplementation(
			(type, listener, options) => {
				listeners.push([type, listener, options])
				original(type, listener, options)
			},
		)
		focusCalls = []
		const focus = HTMLElement.prototype.focus
		vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(
			function (options) {
				focusCalls.push([this.id, window.location.hash])
				return focus.call(this, options)
			},
		)
		vi.resetModules()
		await import('../../js/admin-tabs.js?t=' + Math.random())
		document.getElementById('thematiq-tab-button-general').focus()
	})

	afterEach(() => {
		vi.restoreAllMocks()
		listeners.forEach(([type, listener, options]) =>
			window.removeEventListener(type, listener, options),
		)
		listeners = []
		document.body.innerHTML = ''
		delete window.ThematiqTabs
	})

	it('leaves focus on the next tab button after ArrowRight', () => {
		press('ArrowRight')
		expect(window.location.hash).toBe('#nextcloud')
		expect(document.activeElement.id).toBe('thematiq-tab-button-nextcloud')
		// Focused once the fragment is set, so the logo link cannot keep it.
		expect(focusCalls.at(-1)).toEqual([
			'thematiq-tab-button-nextcloud',
			'#nextcloud',
		])

		press('ArrowRight')
		expect(window.location.hash).toBe('#sets')
		expect(document.activeElement.id).toBe('thematiq-tab-button-sets')
		expect(focusCalls.at(-1)).toEqual(['thematiq-tab-button-sets', '#sets'])
	})

	it('does not take focus when the fragment changes without a tab focused', () => {
		document.getElementById('nextcloud').focus()
		document.getElementById('thematiq-tab-button-layout').click()
		expect(window.location.hash).toBe('#layout')
		expect(document.activeElement.id).toBe('nextcloud')
	})
})
