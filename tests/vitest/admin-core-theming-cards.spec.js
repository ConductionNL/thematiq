/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin-core-theming-cards.js: the Name and links card saves only what changed
 * through Nextcloud's theming endpoint and shows Nextcloud's message on a refusal; the Colours and
 * images switch hands its change to General's switch.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-name-colour-and-logo-tab-is-drawn-as-tqadminnamecolourlogo-req-aset-107
 */

import { afterEach, describe, expect, it, vi } from 'vitest'

function markup() {
	document.body.innerHTML = `
		<input type="checkbox" id="thematiq-core-theming-follows" checked>
		<div id="thematiq-core-cards">
			<form id="thematiq-core-links-form">
				<input name="name" id="thematiq-core-name" value="Zuiddrecht" data-saved="Zuiddrecht">
				<input name="url" id="thematiq-core-url" value="" data-saved="">
				<span id="thematiq-core-links-status"></span>
				<button type="submit">Save</button>
			</form>
			<input type="checkbox" id="thematiq-core-follows-mirror" checked>
			<button id="thematiq-core-update-now"></button>
			<button id="thematiq-core-back-to-standard"></button>
			<p id="thematiq-core-images-status"></p>
		</div>`
}

async function load(fetchImpl) {
	global.t = (app, text) => text
	global.OC = { generateUrl: (url) => url, requestToken: 'token' }
	global.fetch = vi.fn(fetchImpl)
	markup()
	vi.resetModules()
	await import('../../js/admin-core-theming-cards.js?t=' + Math.random())
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

function submit() {
	document
		.getElementById('thematiq-core-links-form')
		.dispatchEvent(new Event('submit', { cancelable: true }))
}

afterEach(() => {
	document.body.innerHTML = ''
	vi.restoreAllMocks()
})

describe('Name and links', () => {
	it("sends only the fields that changed, to Nextcloud's theming endpoint", async () => {
		await load(() =>
			Promise.resolve({
				ok: true,
				json: () => Promise.resolve({ status: 'success' }),
			}),
		)
		document.getElementById('thematiq-core-url').value =
			'https://www.zuiddrecht.nl '
		submit()
		await settle()
		await settle()

		expect(global.fetch).toHaveBeenCalledTimes(1)
		const [url, options] = global.fetch.mock.calls[0]
		expect(url).toBe('/apps/theming/ajax/updateStylesheet')
		expect(JSON.parse(options.body)).toEqual({
			setting: 'url',
			value: 'https://www.zuiddrecht.nl',
		})
		expect(
			document.getElementById('thematiq-core-url').getAttribute('data-saved'),
		).toBe('https://www.zuiddrecht.nl')
		expect(
			document.getElementById('thematiq-core-links-status').textContent,
		).toBe('Saved.')
	})

	it('says nothing changed and sends nothing when no field changed', async () => {
		await load(() => Promise.reject(new Error('no call expected')))
		submit()
		await settle()

		expect(global.fetch).not.toHaveBeenCalled()
		expect(
			document.getElementById('thematiq-core-links-status').textContent,
		).toBe('Nothing changed.')
	})

	it("shows Nextcloud's own message when it refuses a value", async () => {
		await load(() =>
			Promise.resolve({
				ok: false,
				status: 400,
				json: () =>
					Promise.resolve({
						data: {
							message: 'The given web address is not a valid URL',
						},
					}),
			}),
		)
		document.getElementById('thematiq-core-url').value = 'not a url'
		submit()
		await settle()
		await settle()

		expect(
			document.getElementById('thematiq-core-links-status').textContent,
		).toBe('The given web address is not a valid URL')
		expect(
			document.getElementById('thematiq-core-url').getAttribute('data-saved'),
		).toBe('')
	})
})

describe('Colours and images', () => {
	it("hands the switch to General's, which saves the setting", async () => {
		await load(() => Promise.reject(new Error('no call expected')))
		const general = document.getElementById('thematiq-core-theming-follows')
		const changed = vi.fn()
		general.addEventListener('change', changed)
		const mirror = document.getElementById('thematiq-core-follows-mirror')

		mirror.checked = false
		mirror.dispatchEvent(new Event('change'))

		expect(general.checked).toBe(false)
		expect(changed).toHaveBeenCalledTimes(1)
	})
})
