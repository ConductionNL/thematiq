/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin.js: the scheduled switches panel. It lists the
 * planned switches as table rows with a status and a cancel button each, shows when the job last ran
 * and warns on AJAX cron, plans a switch with the times converted to UTC,
 * shows a refusal, and cancels through DELETE.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/scheduled-switch/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let calls
let state
let createAnswer

function install() {
	calls = []
	createAnswer = { status: 201, body: { switch: { id: 'new1' } } }
	state = {
		switches: [
			{
				id: 'a1',
				tokenSet: 'koningsdag-oranje',
				startAt: '2027-04-26T16:00:00Z',
				endAt: '2027-04-28T06:00:00Z',
				status: 'planned',
			},
			{
				id: 'f1',
				tokenSet: 'custom-campagne',
				startAt: '2027-05-01T00:00:00Z',
				endAt: null,
				status: 'failed',
				failureReason:
					'The token set custom-campagne no longer exists, so the switch was not applied.',
			},
		],
		status: {
			activeTokenSet: 'rijkshuisstijl',
			activeUntil: null,
			revertTo: null,
			lastRun: '2027-04-20T12:00:00Z',
			cronMode: 'ajax',
			cronWarning: true,
		},
	}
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
		calls.push({ url, method, body: options && options.body })
		let status = 200
		let body = {}
		if (url.indexOf('/settings/scheduled-switches') !== -1) {
			if (method === 'GET') {
				body = state
			} else if (method === 'POST') {
				status = createAnswer.status
				body = createAnswer.body
			} else if (method === 'DELETE') {
				body = { status: 'ok' }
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
			<p id="nldesign-token-set-switch-note" hidden></p>
			<div id="nldesign-scheduled-switches">
				<p id="nldesign-scheduled-status"></p>
				<p id="nldesign-scheduled-cron-warning" hidden>AJAX</p>
				<form id="nldesign-scheduled-form">
					<select id="nldesign-scheduled-set"><option value="koningsdag-oranje">Koningsdag</option></select>
					<input type="datetime-local" id="nldesign-scheduled-start">
					<input type="datetime-local" id="nldesign-scheduled-end">
					<p id="nldesign-scheduled-zone"></p>
					<button type="submit" id="nldesign-scheduled-submit">Plan switch</button>
				</form>
				<table><tbody id="nldesign-scheduled-list"></tbody></table>
				<span id="nldesign-scheduled-last-run"></span>
				<span class="thematiq-switches-panel__active"></span>
			</div>
		</div>
	`
	vi.resetModules()
	await import('../../js/admin.js?t=' + Math.random())
	await flush()
}

describe('admin.js planned switches', () => {
	beforeEach(() => {
		// Before the planned starts: a start that passed is listed as due.
		vi.useFakeTimers({ toFake: ['Date'] })
		vi.setSystemTime(new Date('2027-04-20T12:00:00Z'))
		install()
	})

	afterEach(() => {
		document.body.innerHTML = ''
		vi.useRealTimers()
		vi.restoreAllMocks()
	})

	it('lists the switches with a cancel button each and the failure reason', async () => {
		await load()

		const items = document.querySelectorAll('#nldesign-scheduled-list tr')
		expect(items).toHaveLength(2)
		expect(items[0].textContent).toContain('koningsdag-oranje')
		expect(
			items[0].querySelector('button').getAttribute('aria-label'),
		).toContain('koningsdag-oranje')
		expect(items[1].textContent).toContain('no longer exists')
		expect(
			items[0].querySelector('.thematiq-switches-panel__status').textContent,
		).toBe('Scheduled')
		expect(
			items[1].querySelector('.thematiq-switches-panel__status').textContent,
		).toBe('Failed')
		expect(items[1].children[2].textContent).toBe('no end')
		// TqSwitches: the set's swatch before its name, the planned pill in
		// the primary tint, the actions behind one menu button.
		expect(
			items[0].querySelector('.thematiq-switches-panel__swatch'),
		).not.toBeNull()
		expect(
			items[0].querySelector('.thematiq-switches-panel__status--planned'),
		).not.toBeNull()
		expect(
			items[0]
				.querySelector('.thematiq-switches-panel__toggle')
				.getAttribute('aria-haspopup'),
		).toBe('menu')
		expect(
			items[0].querySelector('.nldesign-scheduled-cancel').textContent,
		).toBe('Cancel switch')
	})

	it('shows the last run and warns on AJAX cron', async () => {
		await load()

		expect(
			document.getElementById('nldesign-scheduled-cron-warning').hidden,
		).toBe(false)
		expect(
			document.getElementById('nldesign-scheduled-last-run').textContent,
		).toContain('last run')
		expect(
			document.getElementById('nldesign-scheduled-status').textContent,
		).toMatch(
			/^After the switch of .+: koningsdag-oranje until .+, then rijkshuisstijl again\.$/,
		)
	})

	it('says no switch runs when none is running or planned', async () => {
		state.switches = state.switches.filter((entry) => entry.status !== 'planned')
		await load()

		expect(
			document.getElementById('nldesign-scheduled-status').textContent,
		).toBe('No switch is running now.')
	})

	it('says beside the dropdown that a running switch puts its set back, and nothing when none runs', async () => {
		await load()
		const note = document.getElementById('nldesign-token-set-switch-note')
		expect(note.hidden).toBe(true)

		state.status.runningTokenSet = 'koningsdag-oranje'
		state.status.activeUntil = '2027-04-28T06:00:00Z'
		await load()

		const running = document.getElementById('nldesign-token-set-switch-note')
		expect(running.hidden).toBe(false)
		expect(running.textContent).toContain(
			'A planned switch to koningsdag-oranje is running until',
		)
		expect(running.textContent).toContain('put back within five minutes')
	})

	it('shows what is active until when during a running switch', async () => {
		state.status.activeTokenSet = 'koningsdag-oranje'
		state.status.activeUntil = '2027-04-28T06:00:00Z'
		state.status.revertTo = 'rijkshuisstijl'
		state.status.cronWarning = false
		await load()

		const status = document.getElementById('nldesign-scheduled-status')
		expect(status.textContent).toContain('koningsdag-oranje is active until')
		expect(status.textContent).toContain('rijkshuisstijl')
		expect(
			document.getElementById('nldesign-scheduled-cron-warning').hidden,
		).toBe(true)
	})

	it('names the sets in the status and the list, unescaped', async () => {
		const tokenSets = [
			{ id: 'koningsdag-oranje', name: "Koningsdag 's-Hertogenbosch" },
			{ id: 'rijkshuisstijl', name: 'Rijkshuisstijl' },
		]
		global.OCP = {
			InitialState: {
				loadState: (app, key, fallback) =>
					key === 'tokenSets' ? tokenSets : fallback,
			},
		}
		const translate = global.t
		global.t = vi.fn(translate)
		state.status.activeTokenSet = 'koningsdag-oranje'
		state.status.activeUntil = '2027-04-28T06:00:00Z'
		state.status.revertTo = 'rijkshuisstijl'
		await load()

		const status = document.getElementById('nldesign-scheduled-status')
		expect(status.textContent).toContain(
			"Koningsdag 's-Hertogenbosch is active until",
		)
		expect(status.textContent).toContain('then Rijkshuisstijl comes back')
		const item = document.querySelector('#nldesign-scheduled-list tr')
		expect(item.querySelector('strong').textContent).toBe(
			"Koningsdag 's-Hertogenbosch",
		)
		expect(
			document.querySelector('.thematiq-switches-panel__active').textContent,
		).toBe("Koningsdag 's-Hertogenbosch")
		expect(
			item
				.querySelector('.thematiq-switches-panel__toggle')
				.getAttribute('aria-label'),
		).toBe("Actions for Koningsdag 's-Hertogenbosch: cancel switch")
		expect(
			item
				.querySelector('.nldesign-scheduled-cancel')
				.getAttribute('aria-label'),
		).toBe("Cancel the switch to Koningsdag 's-Hertogenbosch")
		// Nextcloud's t() escapes placeholder values unless told not to, and
		// these strings go into textContent and aria-label.
		const cancelCall = global.t.mock.calls.find(
			(call) => call[1] === 'Cancel the switch to {set}',
		)
		expect(cancelCall[4]).toEqual({ escape: false })
	})

	it('plans a switch with the local times sent as UTC', async () => {
		await load()

		document.getElementById('nldesign-scheduled-start').value =
			'2027-04-26T18:00'
		document.getElementById('nldesign-scheduled-end').value = '2027-04-28T08:00'
		document
			.getElementById('nldesign-scheduled-form')
			.dispatchEvent(new Event('submit', { cancelable: true }))
		await flush()

		const post = calls.find((c) => c.method === 'POST')
		const body = new URLSearchParams(post.body)
		expect(body.get('tokenSet')).toBe('koningsdag-oranje')
		expect(body.get('startAt')).toBe(new Date('2027-04-26T18:00').toISOString())
		expect(body.get('endAt')).toBe(new Date('2027-04-28T08:00').toISOString())
		// No option to send: every switch brings the Nextcloud logo and colours.
		expect(body.has('syncCoreTheming')).toBe(false)
		// The list is loaded again after planning.
		expect(calls.filter((c) => c.method === 'GET')).toHaveLength(2)
	})

	it('shows the reason when a plan is refused', async () => {
		createAnswer = {
			status: 400,
			body: { error: 'This window overlaps the planned switch to x.' },
		}
		await load()

		document.getElementById('nldesign-scheduled-start').value =
			'2027-05-05T00:00'
		document
			.getElementById('nldesign-scheduled-form')
			.dispatchEvent(new Event('submit', { cancelable: true }))
		await flush()

		expect(OC.Notification.showTemporary).toHaveBeenCalledWith(
			'This window overlaps the planned switch to x.',
		)
	})

	it('cancels a switch through DELETE and reloads the list', async () => {
		await load()

		const row = document.querySelector('#nldesign-scheduled-list tr')
		const toggle = row.querySelector('.thematiq-switches-panel__toggle')
		const menu = row.querySelector('[role="menu"]')
		expect(menu.hidden).toBe(true)
		toggle.click()
		expect(menu.hidden).toBe(false)
		expect(toggle.getAttribute('aria-expanded')).toBe('true')
		menu.querySelector('.nldesign-scheduled-cancel').click()
		await flush()
		expect(menu.hidden).toBe(true)

		const del = calls.find((c) => c.method === 'DELETE')
		expect(del.url).toContain('/settings/scheduled-switches/a1')
		expect(calls.filter((c) => c.method === 'GET')).toHaveLength(2)
	})
})
