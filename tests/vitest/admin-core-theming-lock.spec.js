/**
 * @vitest-environment jsdom
 *
 * While "Keep the Nextcloud theme in line with the set" is on, the fields of Nextcloud's own
 * theming form that the set fills are locked, under a note that points to the switch, and turning
 * the switch off unlocks them without a reload (js/admin-core-theming-cards.js, #2516).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-name-colour-and-logo-tab-is-drawn-as-tqadminnamecolourlogo-req-aset-107
 */

import { afterEach, describe, expect, it, vi } from 'vitest'

// Nextcloud's "Background and color" section as its Vue form draws it.
const FORM = `
	<div class="settings-section">
		<h2 class="settings-section__name">Background and color</h2>
		<div class="column">
			<div id="primary"><button>Primary color</button></div>
			<div id="background"><button>Background image</button><input type="file" name="background"></div>
			<div id="logo"><button>Logo</button><input type="file" name="logo"></div>
			<hr>
			<div id="user-theming"><input type="checkbox"> Disable user theming</div>
		</div>
	</div>`

async function load(follows, form = FORM) {
	global.t = (app, text) => text
	global.OC = { generateUrl: (url) => url, requestToken: 'token' }
	global.fetch = vi.fn(() => Promise.reject(new Error('no call expected')))
	document.body.innerHTML = `
		<input type="checkbox" id="thematiq-core-theming-follows">
		<div id="thematiq-core-cards">
			<input type="checkbox" id="thematiq-core-follows-mirror"${follows ? ' checked' : ''}>
		</div>
		<div id="settings-admin-theming">${form}</div>`
	vi.resetModules()
	await import('../../js/admin-core-theming-cards.js?t=' + Math.random())
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
const field = (id) => document.getElementById(id)
const note = () => document.querySelector('.thematiq-core-lock-note')

afterEach(() => {
	document.body.innerHTML = ''
	vi.restoreAllMocks()
})

describe("Nextcloud's theming fields while the theme follows the set", () => {
	it('locks the fields the set fills, not Disable user theming, under a note', async () => {
		await load(true)

		for (const id of ['primary', 'background', 'logo']) {
			expect(field(id).hasAttribute('inert')).toBe(true)
			expect(field(id).classList.contains('thematiq-core-locked')).toBe(true)
		}
		expect(field('user-theming').hasAttribute('inert')).toBe(false)
		expect(note()).not.toBeNull()
		expect(note().nextElementSibling).toBe(field('primary'))
		expect(note().getAttribute('role')).toBe('note')
		expect(note().textContent).toContain(
			'Keep the Nextcloud theme in line with the set',
		)
	})

	it('unlocks them as soon as the switch goes off, without a reload', async () => {
		await load(true)
		const general = field('thematiq-core-theming-follows')
		general.checked = false
		general.dispatchEvent(new Event('change'))
		await settle()

		for (const id of ['primary', 'background', 'logo']) {
			expect(field(id).hasAttribute('inert')).toBe(false)
			expect(field(id).classList.contains('thematiq-core-locked')).toBe(false)
		}
		expect(note()).toBeNull()
	})

	it('locks them when the switch goes on, also from the mirror on this tab', async () => {
		await load(false)
		expect(field('logo').hasAttribute('inert')).toBe(false)
		const mirror = field('thematiq-core-follows-mirror')
		mirror.checked = true
		mirror.dispatchEvent(new Event('change'))
		await settle()

		expect(field('logo').hasAttribute('inert')).toBe(true)
		expect(note()).not.toBeNull()
	})

	it('locks a form Nextcloud draws after the page loaded', async () => {
		await load(true, '')
		expect(note()).toBeNull()
		field('settings-admin-theming').innerHTML = FORM
		await settle()

		expect(field('logo').hasAttribute('inert')).toBe(true)
		expect(document.querySelectorAll('.thematiq-core-lock-note')).toHaveLength(1)
	})
})
