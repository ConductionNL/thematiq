/**
 * @vitest-environment jsdom
 *
 * js/admin.js, the summary of an overrides upload: it is written once the
 * editor has redrawn, so it is still on screen after the reload. Harness
 * copied from admin-theme-paste.spec.js.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-import-export/spec.md#requirement-import-result-feedback
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

function installGlobals() {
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
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) => (key === 'tokenSets' ? [] : fallback),
		},
	}
}

async function flush(rounds = 12) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

function routeBy(importAnswer) {
	global.fetch = vi.fn((url, options) => {
		const isImport = String(url).includes('/overrides/import')
		const data = isImport
			? importAnswer
			: { registry: {}, internal: {}, overrides: {}, count: 0 }
		return Promise.resolve({
			ok: true,
			status: 200,
			json: () => Promise.resolve(data),
		})
	})
}

async function uploadFile() {
	vi.resetModules()
	document.body.innerHTML =
		'<div id="nldesign-settings"><div id="nldesign-token-editor"></div></div>'
	await import('../../js/admin.js?t=' + Math.random())
	await flush()
	const input = document.getElementById('nldesign-import-input')
	const file = new File(['{}'], 'overrides.css', { type: 'text/css' })
	Object.defineProperty(input, 'files', { value: [file], configurable: true })
	input.dispatchEvent(new Event('change'))
	await flush()
}

describe('admin.js overrides upload summary', () => {
	beforeEach(() => {
		installGlobals()
	})

	afterEach(() => {
		document.body.innerHTML = ''
		vi.restoreAllMocks()
	})

	it('stays on screen after the editor has reloaded', async () => {
		routeBy({ status: 'ok', imported: 12, skipped: 3 })
		await uploadFile()

		const result = document.getElementById('nldesign-import-result')
		expect(result).not.toBeNull()
		expect(result.style.display).toBe('block')
		expect(result.textContent).toBe(
			'12 tokens imported, 3 tokens skipped (not recognized)',
		)
	})

	it('shows the failure toast for a refused upload and no summary', async () => {
		routeBy({ status: 'error', error: ' no good' })
		await uploadFile()

		const result = document.getElementById('nldesign-import-result')
		expect(result.style.display).toBe('none')
		expect(global.OC.Notification.showTemporary).toHaveBeenCalled()
	})
})
