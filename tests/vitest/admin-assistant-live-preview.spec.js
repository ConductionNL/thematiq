/**
 * @vitest-environment jsdom
 *
 * js/admin-assistant-mark.js: the preview follows the form before it is saved
 * (#2581), says so when there is no mark, and the saved state reaches the
 * panel's header line only from the server's answer (#2580).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/assistant-approved-mark/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let settings
let saveAnswer
let announced

async function flush() {
	for (let i = 0; i < 6; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

const $ = (id) => document.getElementById(id)
const preview = () => $('nldesign-assistant-mark-preview')

function onAnnounce(event) {
	announced.push(event.detail.enabled)
}

describe('AI assistant mark, before saving', () => {
	beforeEach(async () => {
		global.t = (app, text) => text
		global.OC = { generateUrl: (url) => url, requestToken: 'token' }
		settings = {
			enabled: false,
			organisation: '',
			organisationDefault: '',
			logo: '',
			logoDefault: '/apps/thematiq/img/logos/voorbeeld.svg',
		}
		saveAnswer = null
		announced = []
		document.addEventListener('thematiq:assistant-mark', onAnnounce)
		global.fetch = vi.fn((url, options) => {
			if (options && options.method === 'POST') {
				return Promise.resolve({
					ok: saveAnswer.ok,
					json: () => Promise.resolve(saveAnswer.body),
				})
			}
			return Promise.resolve({
				ok: true,
				json: () => Promise.resolve(settings),
			})
		})
		document.body.innerHTML = `
			<input type="checkbox" id="nldesign-assistant-mark-enabled">
			<input id="nldesign-assistant-mark-organisation">
			<input id="nldesign-assistant-mark-logo">
			<div id="nldesign-assistant-mark-preview"></div>
			<button id="nldesign-assistant-mark-save"></button>
			<span id="nldesign-assistant-mark-feedback"></span>`
		vi.resetModules()
		await import('../../js/admin-assistant-mark.js?t=' + Math.random())
		await flush()
	})

	afterEach(() => {
		document.removeEventListener('thematiq:assistant-mark', onAnnounce)
		document.body.innerHTML = ''
		vi.useRealTimers()
		vi.restoreAllMocks()
	})

	it('announces the saved state once loaded', () => {
		expect(announced).toEqual([false])
	})

	it('follows the checkbox, the name and the logo field', () => {
		const toggle = $('nldesign-assistant-mark-enabled')
		toggle.checked = true
		toggle.dispatchEvent(new Event('change'))
		// On, but no name anywhere: the preview says what is missing.
		expect(preview().textContent).toBe(
			'Enter the organisation name before you turn on the approved mark.',
		)

		const name = $('nldesign-assistant-mark-organisation')
		name.value = 'Gemeente Voorbeeld'
		name.dispatchEvent(new Event('change'))
		expect(preview().textContent).toBe('Approved by Gemeente Voorbeeld')
		// An empty logo field takes the house style's logo, as the server does.
		expect(preview().querySelector('img').getAttribute('src')).toBe(
			'/apps/thematiq/img/logos/voorbeeld.svg',
		)
		expect(preview().querySelector('img').alt).toBe('Gemeente Voorbeeld logo')

		const logo = $('nldesign-assistant-mark-logo')
		logo.value = 'https://example.org/logo.svg'
		logo.dispatchEvent(new Event('change'))
		expect(preview().querySelector('img').getAttribute('src')).toBe(
			'https://example.org/logo.svg',
		)
		// An address the server would refuse is not loaded.
		logo.value = 'http://example.org/logo.svg'
		logo.dispatchEvent(new Event('change'))
		expect(preview().querySelector('img')).toBeNull()

		toggle.checked = false
		toggle.dispatchEvent(new Event('change'))
		expect(preview().textContent).toBe('Off, users see no mark')
		expect(announced).toEqual([false])
	})

	it('redraws while typing, once the typing settles', () => {
		vi.useFakeTimers()
		const toggle = $('nldesign-assistant-mark-enabled')
		toggle.checked = true
		toggle.dispatchEvent(new Event('change'))
		const name = $('nldesign-assistant-mark-organisation')
		name.value = 'Gemeente'
		name.dispatchEvent(new Event('input'))
		name.value = 'Gemeente Noorddam'
		name.dispatchEvent(new Event('input'))
		expect(preview().textContent).not.toContain('Gemeente')
		vi.advanceTimersByTime(300)
		expect(preview().textContent).toBe('Approved by Gemeente Noorddam')
	})

	it('does not draw an unchanged mark again, so the live region stays quiet', () => {
		const toggle = $('nldesign-assistant-mark-enabled')
		toggle.checked = true
		toggle.dispatchEvent(new Event('change'))
		const name = $('nldesign-assistant-mark-organisation')
		name.value = 'Gemeente Voorbeeld'
		name.dispatchEvent(new Event('change'))
		const drawn = preview().firstChild
		name.value = 'Gemeente Voorbeeld '
		name.dispatchEvent(new Event('change'))
		expect(preview().firstChild).toBe(drawn)
	})

	it('keeps the name as typed and skips half-typed or broken logos', () => {
		const toggle = $('nldesign-assistant-mark-enabled')
		toggle.checked = true
		const name = $('nldesign-assistant-mark-organisation')
		name.value = 'Gemeente $& Co'
		const logo = $('nldesign-assistant-mark-logo')
		logo.value = 'https://exa'
		logo.dispatchEvent(new Event('change'))
		expect(preview().textContent).toBe('Approved by Gemeente $& Co')
		expect(preview().querySelector('img')).toBeNull()

		logo.value = 'https://example.org/logo.svg'
		logo.dispatchEvent(new Event('change'))
		const img = preview().querySelector('img')
		expect(img.alt).toBe('Gemeente $& Co logo')
		img.dispatchEvent(new Event('error'))
		expect(preview().querySelector('img')).toBeNull()
	})

	it('shows the mark off again after a refused save and announces nothing', async () => {
		saveAnswer = {
			ok: false,
			body: {
				error: 'Enter the organisation name before you turn on the approved mark.',
			},
		}
		const toggle = $('nldesign-assistant-mark-enabled')
		toggle.checked = true
		toggle.dispatchEvent(new Event('change'))
		$('nldesign-assistant-mark-save').click()
		await flush()
		expect(toggle.checked).toBe(false)
		expect(preview().textContent).toBe('Off, users see no mark')
		expect(announced).toEqual([false])
	})

	it('announces the mark on after a save that went through', async () => {
		saveAnswer = {
			ok: true,
			body: Object.assign({}, settings, {
				enabled: true,
				organisation: 'Gemeente Voorbeeld',
			}),
		}
		const toggle = $('nldesign-assistant-mark-enabled')
		toggle.checked = true
		$('nldesign-assistant-mark-save').click()
		await flush()
		expect(announced).toEqual([false, true])
		expect(preview().textContent).toBe('Approved by Gemeente Voorbeeld')
	})
})
