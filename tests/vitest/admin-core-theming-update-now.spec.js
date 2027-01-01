/**
 * @vitest-environment jsdom
 *
 * "Update the Nextcloud theme now" on the Name, colour and logo tab
 * (js/admin-core-theming-cards.js) applies the active set to Nextcloud's theme once and
 * leaves "Keep the Nextcloud theme in line with the set" as it is (#2517).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-name-colour-and-logo-tab-is-drawn-as-tqadminnamecolourlogo-req-aset-107
 */

import { afterEach, describe, expect, it, vi } from 'vitest'

async function load(fetchImpl) {
	global.t = (app, text) => text
	global.OC = { generateUrl: (url) => url, requestToken: 'token' }
	global.fetch = vi.fn(fetchImpl)
	document.body.innerHTML = `
		<input type="checkbox" id="thematiq-core-theming-follows">
		<div id="thematiq-core-cards">
			<input type="checkbox" id="thematiq-core-follows-mirror">
			<button id="thematiq-core-update-now"></button>
			<button id="thematiq-core-back-to-standard"></button>
			<p id="thematiq-core-images-status"></p>
		</div>`
	vi.resetModules()
	await import('../../js/admin-core-theming-cards.js?t=' + Math.random())
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

afterEach(() => {
	document.body.innerHTML = ''
	vi.restoreAllMocks()
})

describe('Update the Nextcloud theme now', () => {
	// @spec openspec/specs/admin-settings/spec.md#scenario-updating-the-nextcloud-theme-once
	it('posts to the apply-once endpoint, never to the follow switch', async () => {
		await load(() =>
			Promise.resolve({
				ok: true,
				json: () =>
					Promise.resolve({ status: 'ok', follows: false, applied: [] }),
			}),
		)
		document.getElementById('thematiq-core-update-now').click()
		await settle()

		expect(global.fetch).toHaveBeenCalledTimes(1)
		const [url, options] = global.fetch.mock.calls[0]
		expect(url).toBe('/apps/thematiq/settings/core-theming-apply')
		expect(options.method).toBe('POST')
		expect(document.getElementById('thematiq-core-follows-mirror').checked).toBe(
			false,
		)
		expect(
			document.getElementById('thematiq-core-theming-follows').checked,
		).toBe(false)
	})

	it('is off, with its reason, while the active set is Nextcloud and follows a change of set', async () => {
		await load(() => Promise.reject(new Error('no call expected')))
		const button = document.getElementById('thematiq-core-update-now')
		const hint = document.createElement('p')
		hint.id = 'thematiq-core-update-now-hint'
		hint.hidden = true
		document.getElementById('thematiq-core-cards').appendChild(hint)
		const apply = (detail) =>
			document.dispatchEvent(
				new CustomEvent('thematiq:theme-applied', { detail }),
			)

		apply({ tokenSet: 'nextcloud', preview: false })
		expect(button.disabled).toBe(true)
		expect(hint.hidden).toBe(false)
		expect(button.getAttribute('aria-describedby')).toBe(hint.id)

		// A preview in my own session changes nothing here.
		apply({ tokenSet: 'lasuite', preview: true })
		expect(button.disabled).toBe(true)

		apply({ tokenSet: 'lasuite', preview: false })
		expect(button.disabled).toBe(false)
		expect(hint.hidden).toBe(true)
		expect(button.hasAttribute('aria-describedby')).toBe(false)
	})

	it('says why when the update fails and frees the buttons again', async () => {
		await load(() =>
			Promise.resolve({
				ok: false,
				status: 403,
				json: () => Promise.resolve({ error: 'locked' }),
			}),
		)
		const button = document.getElementById('thematiq-core-update-now')
		button.click()
		expect(button.disabled).toBe(true)
		await settle()
		await settle()

		expect(button.disabled).toBe(false)
		expect(
			document.getElementById('thematiq-core-images-status').textContent,
		).toBe('locked')
	})
})
