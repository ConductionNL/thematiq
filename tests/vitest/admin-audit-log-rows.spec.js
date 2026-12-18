/**
 * @vitest-environment jsdom
 *
 * Unit tests for the Changes table (js/admin.js with js/lib/auditFormat.js):
 * one translated label per action (#2561), an option change that names its
 * option with on and off (#2562), the restore action in its own column
 * (#2563), and a restore dialog that offers nothing to restore when the
 * version matches and shows the time as the table does (#2564).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/theming-audit/spec.md
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import format from '../../js/lib/auditFormat.js'

const ENTRIES = [
	{
		ts: '2026-12-01T12:13:39Z',
		actor: 'admin',
		action: 'toggle_changed',
		key: 'core_theming_follows_set',
		old: '',
		new: '1',
		versionId: '20261201121339-0001',
	},
	{
		ts: '2026-12-01T12:10:00Z',
		actor: 'admin',
		action: 'toggle_changed',
		key: 'core_theming_follows_set',
		old: '1',
		new: '0',
	},
	{ ts: '2026-12-01T12:00:00Z', actor: 'admin', action: 'setup_skipped' },
]

let preview

function install() {
	preview = { valid: true, errors: [], changes: [], missingFonts: [] }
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
		let body = {}
		if (url.indexOf('/settings/audit') !== -1) {
			body = { entries: ENTRIES }
		} else if (url.indexOf('/preview') !== -1) {
			body = preview
		}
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

const rows = () => document.querySelectorAll('#nldesign-audit-table-body tr')
const cells = (row) => Array.from(row.cells).map((cell) => cell.textContent)

describe('the Changes table', () => {
	beforeEach(() => {
		install()
	})

	afterEach(() => {
		document.body.innerHTML = ''
		delete window.ThematiqAuditFormat
		vi.restoreAllMocks()
	})

	it('shows the label with the stored code under it, and filters by the label alone', async () => {
		await load()

		const action = rows()[2].querySelector('.nldesign-audit-action')
		expect(action.querySelector('.nldesign-audit-pill').textContent).toBe(
			'First-time setup skipped',
		)
		expect(action.querySelector('code.nldesign-audit-code').textContent).toBe(
			'setup_skipped',
		)
		expect(action.getAttribute('data-sort-value')).toBe(
			'First-time setup skipped',
		)
		expect(action.getAttribute('data-action')).toBe('setup_skipped')
	})

	it('names the option an option change changed, with on and off and a dash for nothing', async () => {
		await load()

		const [first, second] = rows()
		expect(cells(first).slice(3, 6)).toEqual([
			'—',
			'On',
			'Keep the Nextcloud theme in line with the set',
		])
		expect(cells(second).slice(3, 6)).toEqual([
			'On',
			'Off',
			'Keep the Nextcloud theme in line with the set',
		])
	})

	it('puts the restore action at the start of its cell, named for the time the table shows', async () => {
		await load()

		const moment = format.formatAuditMoment(ENTRIES[0].ts)
		const button = rows()[0].querySelector('button.nldesign-audit-restore')
		expect(button.closest('td').className).toBe('nldesign-audit-restore-cell')
		expect(button.getAttribute('aria-label')).toBe(
			'Restore the configuration from ' + moment.date + ' ' + moment.time,
		)
		expect(button.getAttribute('aria-label')).not.toContain('UTC')
	})

	it('offers only Close when the version matches the current configuration', async () => {
		await load()
		rows()[0].querySelector('button.nldesign-audit-restore').click()
		await flush()

		const dialog = document.getElementById('nldesign-restore-version-dialog')
		const moment = format.formatAuditMoment(ENTRIES[0].ts)
		expect(dialog.textContent).toContain(
			'This version matches the current configuration.',
		)
		expect(dialog.querySelector('.nldesign-dialog-confirm')).toBeNull()
		expect(
			dialog.querySelector('.nldesign-dialog-cancel').textContent,
		).toContain('Close')
		expect(
			dialog.querySelector('.thematiq-admin-dialog__eyebrow').textContent,
		).toBe('Log, version of ' + moment.date + ' ' + moment.time)
	})

	it('still offers Restore version when the version differs', async () => {
		preview.changes = [{ field: 'tokenSet', from: 'a', to: 'b' }]
		await load()
		rows()[0].querySelector('button.nldesign-audit-restore').click()
		await flush()

		const dialog = document.getElementById('nldesign-restore-version-dialog')
		expect(dialog.querySelector('.nldesign-dialog-confirm')).not.toBeNull()
		expect(
			dialog.querySelector('.nldesign-dialog-cancel').textContent,
		).toContain('Cancel')
	})
})

describe('the audit vocabulary and its labels', () => {
	it('has a label for every action the backend can log', () => {
		const php = readFileSync(
			resolve(__dirname, '../../lib/Service/ThemingAuditService.php'),
			'utf8',
		)
		const block = /const VOCABULARY = \[([\s\S]*?)\];/.exec(php)[1]
		const vocabulary = Array.from(block.matchAll(/'([a-z_]+)'/g), (m) => m[1])

		expect(vocabulary.length).toBeGreaterThan(15)
		const unlabelled = vocabulary.filter(
			(action) => format.formatAuditAction(action).label === action,
		)
		expect(unlabelled).toEqual([])
	})

	it('labels the first-time setup actions', () => {
		expect(format.formatAuditAction('setup_completed').label).toBe(
			'First-time setup completed',
		)
		expect(format.formatAuditAction('setup_skipped').label).toBe(
			'First-time setup skipped',
		)
	})

	it('keeps an option without a name by its key, and reads 1 and 0 as on and off only for options', () => {
		expect(format.formatAuditOption('some_new_key')).toBe('some_new_key')
		expect(format.formatAuditSide({ action: 'toggle_changed' }, '0')).toBe('Off')
		expect(format.formatAuditSide({ action: 'token_set_changed' }, '0')).toBe(
			'0',
		)
		expect(format.formatAuditValue('')).toBe('—')
	})
})
