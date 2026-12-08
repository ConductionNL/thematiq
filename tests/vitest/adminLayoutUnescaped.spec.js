/**
 * @vitest-environment jsdom
 *
 * Layout and options (js/admin-layout-panel.js) sets its translated strings
 * as text, so it asks Nextcloud's t() for them unescaped: an apostrophe shows
 * as an apostrophe, not as &#39;.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-layout-and-options-wait-for-save-req-aset-105
 */

import { afterEach, describe, expect, it, vi } from 'vitest'

let listeners = []

describe('TqLayout translations', () => {
	afterEach(() => {
		document.body.innerHTML = ''
		delete window.OCP
		delete window.ThematiqPanels
		delete window.t
		listeners.forEach(([type, listener, options]) =>
			document.removeEventListener(type, listener, options),
		)
		listeners = []
		vi.unstubAllGlobals()
	})

	it("shows Nextcloud's own width with its apostrophe", async () => {
		document.body.innerHTML = `
			<select id="nldesign-token-set-select"><option value="nextcloud" selected>Nextcloud</option></select>
			<section class="thematiq-panel" data-thematiq-panel="layout">
				<form>
					<div class="nldesign-option" id="width">
						<input type="number" id="thematiq-navigation-width-input" value="">
					</div>
					<span class="thematiq-layout-panel__website"></span>
					<a class="thematiq-layout-panel__website-link"></a>
				</form>
				<aside class="thematiq-panel__aside">
					<span class="thematiq-panel__count"></span>
					<span class="thematiq-layout-panel__summary"></span>
					<div class="thematiq-layout-panel__changes"></div>
				</aside>
			</section>`
		window.OCP = {
			InitialState: {
				loadState: (app, key, fallback) =>
					key === 'tokenSets'
						? [{ id: 'nextcloud', name: 'Nextcloud (Base)', layout: {} }]
						: fallback,
			},
		}
		// Nextcloud's t() escapes for HTML unless asked not to.
		window.t = vi.fn((app, text, vars, count, options) => {
			const filled = text.replace(/{(\w+)}/g, (match, key) =>
				vars && key in vars ? String(vars[key]) : match,
			)
			return options && options.escape === false
				? filled
				: filled.replace(/'/g, '&#39;')
		})
		let panel = null
		window.ThematiqPanels = {
			register: (hash, config) => {
				panel = config
			},
		}
		vi.stubGlobal(
			'fetch',
			vi.fn(() => Promise.resolve({ ok: false })),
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
		panel.onOpen()

		expect(
			document.querySelector('#width .thematiq-panel__now').textContent,
		).toBe("The theme says: Nextcloud's own width")
	})
})
