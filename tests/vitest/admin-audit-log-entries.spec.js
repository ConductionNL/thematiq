/**
 * @vitest-environment jsdom
 *
 * Unit tests for what the Changes table shows (js/admin.js with js/lib/auditFormat.js): the newest
 * entry on top with who, the old and the new set and when, an empty log that says so, and entry
 * content drawn as text, never parsed as HTML.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let entries

function install() {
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
	}
	global.OCP = { InitialState: { loadState: (app, key, fallback) => fallback } }
	global.fetch = vi.fn((url) => {
		const body = url.indexOf('/settings/audit') !== -1 ? { entries } : {}
		return Promise.resolve({
			status: 200,
			ok: true,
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
			<table><tbody id="nldesign-audit-table-body"></tbody></table>
		</div>
	`
	vi.resetModules()
	window.ThematiqAuditFormat = (
		await import('../../js/lib/auditFormat.js?t=' + Math.random())
	).default
	await import('../../js/dialogs/admin-dialog.js?t=' + Math.random())
	await import('../../js/admin.js?t=' + Math.random())
	await flush()
}

const body = () => document.getElementById('nldesign-audit-table-body')
const rows = () => body().querySelectorAll('tr')

describe('the Changes table entries', () => {
	beforeEach(() => {
		install()
	})

	afterEach(() => {
		document.body.innerHTML = ''
		delete window.ThematiqAuditFormat
		vi.restoreAllMocks()
	})

	// @spec openspec/specs/admin-settings/spec.md#scenario-recent-entries-are-shown-after-a-change
	it('puts the token set change on top with the admin, the old and the new set', async () => {
		entries = [
			{
				ts: '2026-12-01T12:13:39Z',
				actor: 'admin',
				action: 'token_set_changed',
				old: 'nextcloud',
				new: 'zuiddrecht',
			},
			{ ts: '2026-12-01T12:00:00Z', actor: 'admin', action: 'setup_skipped' },
		]
		await load()

		const top = rows()[0]
		expect(top.querySelector('.nldesign-audit-actor-name').textContent).toBe(
			'admin',
		)
		expect(
			top.querySelector('.nldesign-audit-action').getAttribute('data-action'),
		).toBe('token_set_changed')
		const values = Array.from(top.querySelectorAll('.nldesign-audit-value')).map(
			(cell) => cell.textContent,
		)
		expect(values[0]).toContain('nextcloud')
		expect(values[1]).toContain('zuiddrecht')
		expect(top.querySelector('.nldesign-audit-date').textContent).not.toBe('')
		expect(rows()).toHaveLength(2)
	})

	// @spec openspec/specs/admin-settings/spec.md#scenario-empty-state
	it('says that nothing was recorded instead of drawing an empty table', async () => {
		entries = []
		await load()

		expect(rows()).toHaveLength(1)
		expect(rows()[0].textContent).toBe(
			'No theming changes have been recorded yet.',
		)
		expect(rows()[0].querySelector('.settings-hint')).not.toBeNull()
	})

	// @spec openspec/specs/admin-settings/spec.md#scenario-entry-content-is-escaped
	it('draws markup-like content as literal text and parses none of it', async () => {
		entries = [
			{
				ts: '2026-12-01T12:13:39Z',
				actor: '<b>admin</b>',
				action: 'token_set_changed',
				old: 'nextcloud',
				new: '<img src=x>',
			},
		]
		await load()

		expect(body().querySelector('img')).toBeNull()
		expect(body().querySelector('b')).toBeNull()
		expect(body().textContent).toContain('<img src=x>')
		expect(body().textContent).toContain('<b>admin</b>')
	})
})
