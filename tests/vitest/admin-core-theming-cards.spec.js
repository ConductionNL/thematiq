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
				<label for="thematiq-core-url">Web link</label>
				<input name="url" id="thematiq-core-url" value="" data-saved="" aria-describedby="thematiq-core-url-hint">
				<span id="thematiq-core-url-hint">Where the logo goes on the login page</span>
				<span id="thematiq-core-url-error" hidden></span>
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

	// @spec openspec/specs/admin-settings/spec.md#scenario-saving-a-link
	it("saves the Legal notice link as Nextcloud's imprintUrl (Saving a link)", async () => {
		await load(() =>
			Promise.resolve({
				ok: true,
				json: () => Promise.resolve({ status: 'success' }),
			}),
		)
		const imprint = document.createElement('input')
		imprint.name = 'imprintUrl'
		imprint.id = 'thematiq-core-imprintUrl'
		imprint.value = 'https://www.zuiddrecht.nl/colofon'
		imprint.setAttribute('data-saved', '')
		document.getElementById('thematiq-core-links-form').prepend(imprint)
		submit()
		await settle()
		await settle()

		expect(global.fetch).toHaveBeenCalledTimes(1)
		const [url, options] = global.fetch.mock.calls[0]
		expect(url).toBe('/apps/theming/ajax/updateStylesheet')
		expect(JSON.parse(options.body)).toEqual({
			setting: 'imprintUrl',
			value: 'https://www.zuiddrecht.nl/colofon',
		})
		expect(imprint.getAttribute('data-saved')).toBe(
			'https://www.zuiddrecht.nl/colofon',
		)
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

	it("shows Nextcloud's own message as an error on the field it refuses (#2518)", async () => {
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

		const field = document.getElementById('thematiq-core-url')
		const error = document.getElementById('thematiq-core-url-error')
		const status = document.getElementById('thematiq-core-links-status')
		expect(error.hidden).toBe(false)
		expect(error.textContent).toBe('The given web address is not a valid URL')
		expect(field.getAttribute('aria-invalid')).toBe('true')
		expect(field.getAttribute('aria-describedby')).toBe(
			'thematiq-core-url-hint thematiq-core-url-error',
		)
		expect(document.activeElement).toBe(field)
		expect(status.textContent).toBe('{field} was not saved.')
		expect(status.classList.contains('thematiq-core-card__status--error')).toBe(
			true,
		)
		expect(field.getAttribute('data-saved')).toBe('')

		// Typing clears the mark; a later success reads as one again.
		field.value = 'https://www.zuiddrecht.nl'
		field.dispatchEvent(new Event('input', { bubbles: true }))
		expect(field.hasAttribute('aria-invalid')).toBe(false)
		expect(error.hidden).toBe(true)
		expect(field.getAttribute('aria-describedby')).toBe('thematiq-core-url-hint')
	})

	it('clears the error look once a save succeeds', async () => {
		let refuse = true
		await load(() =>
			Promise.resolve(
				refuse
					? {
							ok: false,
							status: 400,
							json: () =>
								Promise.resolve({ data: { message: 'Not a URL' } }),
						}
					: {
							ok: true,
							json: () => Promise.resolve({ status: 'success' }),
						},
			),
		)
		document.getElementById('thematiq-core-url').value = 'not a url'
		submit()
		await settle()
		await settle()
		refuse = false
		document.getElementById('thematiq-core-url').value = 'https://zuid.nl'
		submit()
		await settle()
		await settle()

		const status = document.getElementById('thematiq-core-links-status')
		expect(status.textContent).toBe('Saved.')
		expect(status.classList.contains('thematiq-core-card__status--error')).toBe(
			false,
		)
		expect(
			document
				.getElementById('thematiq-core-url')
				.hasAttribute('aria-invalid'),
		).toBe(false)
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
