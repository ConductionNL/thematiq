/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin.js: the Scheduled switches form shows each refusal
 * at the field it is about (#2579), an overlap at the form, the restricted
 * set refusal in words (#2578), and a switch whose start passed as waiting
 * for the next run (#2575).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/scheduled-switch/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let calls
let createAnswer
let switches

function install() {
	calls = []
	createAnswer = { status: 201, body: { switch: { id: 'new1' } } }
	switches = []
	global.t = (app, text, params) =>
		params === undefined
			? text
			: Object.keys(params).reduce(
					(acc, key) => acc.replace('{' + key + '}', params[key]),
					text,
				)
	global.n = (app, singular, plural, count) => (count === 1 ? singular : plural)
	global.OC = {
		generateUrl: (url) => url,
		linkTo: (app, path) => path,
		requestToken: 'test-token',
		Notification: { showTemporary: vi.fn() },
		dialogs: { confirm: vi.fn() },
	}
	global.OCP = { InitialState: { loadState: (app, key, fallback) => fallback } }
	global.fetch = vi.fn((url, options) => {
		const method = (options && options.method) || 'GET'
		calls.push({ url, method })
		let status = 200
		let body = {}
		if (url.indexOf('/settings/scheduled-switches') !== -1) {
			if (method === 'GET') {
				body = {
					switches,
					status: { activeTokenSet: 'rijkshuisstijl', cronWarning: false },
				}
			} else if (method === 'POST') {
				status = createAnswer.status
				body = createAnswer.body
			}
		}
		return Promise.resolve({
			status,
			ok: status < 400,
			json: () => Promise.resolve(body),
		})
	})
}

async function flush(rounds = 10) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

async function load() {
	document.body.innerHTML = `
		<div id="nldesign-settings" class="section">
			<div id="nldesign-scheduled-switches">
				<p id="nldesign-scheduled-status"></p>
				<form id="nldesign-scheduled-form">
					<select id="nldesign-scheduled-set"><option value="utrecht">Gemeente Utrecht</option></select>
					<input type="datetime-local" id="nldesign-scheduled-start">
					<input type="datetime-local" id="nldesign-scheduled-end" aria-describedby="end-hint">
					<span id="end-hint">Leave empty.</span>
					<div class="thematiq-css-panel__actions">
						<button type="submit" id="nldesign-scheduled-submit">Schedule</button>
					</div>
				</form>
				<table><tbody id="nldesign-scheduled-list"></tbody></table>
			</div>
		</div>
	`
	vi.resetModules()
	window.ThematiqFieldError = (
		await import('../../js/lib/fieldError.js?t=' + Math.random())
	).default
	await import('../../js/admin.js?t=' + Math.random())
	await flush()
}

const $ = (id) => document.getElementById(id)

async function submit(start, end) {
	$('nldesign-scheduled-start').value = start || ''
	$('nldesign-scheduled-end').value = end || ''
	$('nldesign-scheduled-form').dispatchEvent(
		new Event('submit', { cancelable: true }),
	)
	await flush()
}

const posted = () => calls.filter((c) => c.method === 'POST')

describe('admin.js scheduled switch refusals', () => {
	beforeEach(() => {
		install()
	})

	afterEach(() => {
		document.body.innerHTML = ''
		delete window.ThematiqFieldError
		vi.restoreAllMocks()
	})

	it('marks an empty Start without asking the server, and clears it when the field changes', async () => {
		await load()
		await submit('', '')

		const start = $('nldesign-scheduled-start')
		expect(posted()).toHaveLength(0)
		expect(start.getAttribute('aria-invalid')).toBe('true')
		expect($('nldesign-scheduled-start-error').textContent).toBe(
			'Enter the start as a date and a time.',
		)
		expect(start.getAttribute('aria-describedby')).toBe(
			'nldesign-scheduled-start-error',
		)
		expect(document.activeElement).toBe(start)
		expect(OC.Notification.showTemporary).not.toHaveBeenCalled()

		start.value = '2027-05-01T10:00'
		start.dispatchEvent(new Event('input', { bubbles: true }))
		expect(start.hasAttribute('aria-invalid')).toBe(false)
		expect($('nldesign-scheduled-start-error')).toBeNull()
	})

	it('marks an End before the Start, keeping the End hint', async () => {
		await load()
		await submit('2027-05-02T10:00', '2027-05-01T10:00')

		const end = $('nldesign-scheduled-end')
		expect(posted()).toHaveLength(0)
		expect(end.getAttribute('aria-invalid')).toBe('true')
		expect($('nldesign-scheduled-end-error').textContent).toBe(
			'The end must be after the start.',
		)
		expect(end.getAttribute('aria-describedby')).toBe(
			'nldesign-scheduled-end-error end-hint',
		)
	})

	it('marks the Start field when the server refuses a start in the past', async () => {
		createAnswer = {
			status: 400,
			body: { error: 'The start must be in the future.', field: 'startAt' },
		}
		await load()
		await submit('2020-01-05T09:00', '')

		expect(posted()).toHaveLength(1)
		expect($('nldesign-scheduled-start').getAttribute('aria-invalid')).toBe(
			'true',
		)
		expect($('nldesign-scheduled-start-error').textContent).toBe(
			'The start must be in the future.',
		)
	})

	it('shows an overlap at the form, and clears it when a field changes', async () => {
		createAnswer = {
			status: 400,
			body: {
				error: 'This window overlaps the planned switch to (EXAMPLE) Basisschool. Change the times or cancel that switch first.',
				field: '',
			},
		}
		await load()
		await submit('2027-05-05T00:00', '')

		const slot = $('nldesign-scheduled-form-error')
		expect(slot.hidden).toBe(false)
		expect(slot.getAttribute('role')).toBe('alert')
		expect(slot.textContent).toContain('(EXAMPLE) Basisschool')
		expect(slot.nextElementSibling.className).toBe('thematiq-css-panel__actions')

		$('nldesign-scheduled-end').dispatchEvent(
			new Event('input', { bubbles: true }),
		)
		expect(slot.hidden).toBe(true)
	})

	it('says where to confirm a restricted set instead of showing its code', async () => {
		createAnswer = {
			status: 403,
			body: { error: 'restricted_set_not_confirmed', tokenSet: 'utrecht' },
		}
		await load()
		await submit('2027-05-05T00:00', '')

		const message = $('nldesign-scheduled-set-error').textContent
		expect(message).toBe(
			'Confirm first that your organisation may use this house style. You do that under House styles of other organisations.',
		)
		expect(document.body.textContent).not.toContain(
			'restricted_set_not_confirmed',
		)
		expect($('nldesign-scheduled-set').getAttribute('aria-invalid')).toBe('true')
	})

	it('lists a switch whose start passed as starting on the next run, not as scheduled', async () => {
		switches = [
			{
				id: 'p1',
				tokenSet: 'utrecht',
				startAt: '2020-01-05T08:00:00Z',
				endAt: null,
				status: 'planned',
			},
			{
				id: 'p2',
				tokenSet: 'utrecht',
				startAt: '2099-01-05T08:00:00Z',
				endAt: null,
				status: 'planned',
			},
		]
		await load()

		const pills = document.querySelectorAll('.thematiq-switches-panel__status')
		expect(pills[0].textContent).toBe('Starts on the next run')
		expect(pills[1].textContent).toBe('Scheduled')
		expect($('nldesign-scheduled-status').textContent).toMatch(
			/^From the next run: .+, until you switch back\.$/,
		)
	})
})
