/**
 * @vitest-environment jsdom
 *
 * js/admin.js, custom CSS: it says what is saved with a `thematiq:custom-css`
 * event once it has loaded the CSS and after a save that went through, never
 * after a refused one, so the panel's header line follows the saved state
 * (#2600).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let saveAnswer
let events

function onSaved(event) {
	events.push(event.detail)
}

async function flush(rounds = 8) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

describe('custom CSS saved-state event', () => {
	beforeEach(async () => {
		events = []
		document.addEventListener('thematiq:custom-css', onSaved)
		global.OCP = {
			InitialState: {
				loadState: (app, key, fallback) =>
					({
						tokenSets: [{ id: 'nextcloud', name: 'Nextcloud' }],
						currentTokenSet: 'nextcloud',
						activePreview: null,
						iconPackSource: '',
					})[key] ?? fallback,
			},
		}
		global.t = (app, text) => text
		global.n = (app, singular, plural, count) =>
			count === 1 ? singular : plural
		global.OC = {
			generateUrl: (url) => url,
			linkTo: (app, path) => path,
			requestToken: 'test-token',
			Notification: { showTemporary: vi.fn() },
			dialogs: { confirm: vi.fn() },
		}
		global.fetch = vi.fn((url, options) => {
			if (url.indexOf('/settings/custom-css') !== -1) {
				const answer =
					options && options.method === 'POST'
						? saveAnswer
						: { status: 200, body: { css: 'a {}', enabled: false } }
				return Promise.resolve({
					status: answer.status,
					ok: answer.status === 200,
					json: () => Promise.resolve(answer.body),
				})
			}
			return Promise.resolve({
				status: 200,
				ok: true,
				json: () => Promise.resolve({}),
			})
		})
		document.body.innerHTML = `
			<div id="nldesign-settings" class="section">
				<select id="nldesign-token-set-select">
					<option value="nextcloud" selected>Nextcloud</option>
				</select>
				<input type="checkbox" id="nldesign-custom-css-enabled">
				<textarea id="nldesign-custom-css-input"></textarea>
				<span id="nldesign-custom-css-feedback"></span>
				<button type="button" id="nldesign-custom-css-save"></button>
			</div>`
		vi.resetModules()
		await import('../../js/admin.js?t=' + Math.random())
		document.dispatchEvent(new Event('DOMContentLoaded'))
		await flush()
	})

	afterEach(() => {
		document.removeEventListener('thematiq:custom-css', onSaved)
		document.body.innerHTML = ''
		vi.restoreAllMocks()
	})

	it('says what is saved once loaded', () => {
		expect(events).toEqual([{ enabled: false, css: 'a {}' }])
	})

	it('says nothing after a refused save', async () => {
		saveAnswer = { status: 422, body: { errors: ['@import is not allowed.'] } }
		document.getElementById('nldesign-custom-css-enabled').checked = true
		document.getElementById('nldesign-custom-css-save').click()
		await flush()
		expect(events).toHaveLength(1)
	})

	it('says what was saved after a save that went through', async () => {
		saveAnswer = {
			status: 200,
			body: { status: 'ok', bytes: 9, enabled: true },
		}
		document.getElementById('nldesign-custom-css-enabled').checked = true
		document.getElementById('nldesign-custom-css-input').value = 'b {}\nc {}'
		document.getElementById('nldesign-custom-css-save').click()
		await flush()
		expect(events[1]).toEqual({ enabled: true, css: 'b {}\nc {}' })
	})
})
