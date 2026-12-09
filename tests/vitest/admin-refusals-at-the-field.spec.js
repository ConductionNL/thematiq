/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin.js: a refused configuration upload names the
 * server's reason and reads as an error (#2577), and a refused email footer
 * link marks the field it is about (#2601).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/config-portability/spec.md
 * @spec openspec/specs/email-theming/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let importAnswer
let emailAnswer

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
		dialogs: { confirm: vi.fn() },
	}
	global.OCP = { InitialState: { loadState: (app, key, fallback) => fallback } }
	global.fetch = vi.fn((url, options = {}) => {
		let answer = { status: 200, body: {} }
		if (url.indexOf('/settings/config/import') !== -1) {
			answer = importAnswer
		} else if (
			url.indexOf('/settings/email-theming') !== -1
			&& options.method === 'POST'
		) {
			answer = emailAnswer
		}
		return Promise.resolve({
			status: answer.status,
			ok: answer.status < 400,
			json: () => Promise.resolve(answer.body),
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
			<button type="button" id="nldesign-config-bundle-download-btn"></button>
			<input type="file" id="nldesign-config-bundle-input">
			<button type="button" id="nldesign-config-bundle-upload-btn"></button>
			<div id="nldesign-config-bundle-result" class="nldesign-import-result" style="display:none"></div>
			<div id="nldesign-email-theming">
				<input type="checkbox" id="nldesign-email-theming-enabled" checked>
				<input type="text" id="nldesign-email-footer-org-name">
				<input type="url" id="nldesign-email-footer-accessibility-url" value="ftp://example.org">
				<input type="url" id="nldesign-email-footer-privacy-url">
				<span id="nldesign-email-theming-feedback"></span>
				<button type="button" id="nldesign-email-theming-save">Save</button>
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

async function upload() {
	const input = $('nldesign-config-bundle-input')
	Object.defineProperty(input, 'files', {
		value: [new File(['not json'], 'bundle.json')],
		configurable: true,
	})
	input.dispatchEvent(new Event('change'))
	await flush()
	return $('nldesign-config-bundle-result')
}

describe('refusals shown where they belong', () => {
	beforeEach(() => {
		install()
	})

	afterEach(() => {
		document.body.innerHTML = ''
		delete window.ThematiqFieldError
		vi.restoreAllMocks()
	})

	it('names the reason a refused file gives, drawn as an error', async () => {
		importAnswer = {
			status: 400,
			body: { error: 'The uploaded file does not contain valid JSON' },
		}
		await load()
		const result = await upload()

		expect(result.textContent).toBe(
			'Import failed — nothing was applied: The uploaded file does not contain valid JSON.',
		)
		expect(result.classList.contains('nldesign-import-result--error')).toBe(true)
		expect(result.classList.contains('nldesign-import-result--success')).toBe(
			false,
		)
	})

	it('lists each refused section', async () => {
		importAnswer = {
			status: 400,
			body: {
				applied: false,
				errors: [
					{ section: 'config', message: 'Unresolvable token set "x".' },
				],
			},
		}
		await load()
		const result = await upload()

		expect(result.textContent).toBe(
			'Import failed — nothing was applied: [config] Unresolvable token set "x".',
		)
	})

	it('draws an applied import as a success', async () => {
		importAnswer = { status: 200, body: { applied: true, sections: {} } }
		await load()
		// The page reloads after the line; that timer is not run here.
		vi.spyOn(window, 'setTimeout').mockImplementation(() => 0)
		const input = $('nldesign-config-bundle-input')
		Object.defineProperty(input, 'files', {
			value: [new File(['{}'], 'bundle.json')],
			configurable: true,
		})
		input.dispatchEvent(new Event('change'))
		for (let i = 0; i < 10; i++) {
			await Promise.resolve()
		}

		const result = $('nldesign-config-bundle-result')
		expect(result.classList.contains('nldesign-import-result--success')).toBe(
			true,
		)
		expect(result.classList.contains('nldesign-import-result--error')).toBe(
			false,
		)
	})

	it('marks the refused footer link with the reason under it, until it changes', async () => {
		emailAnswer = {
			status: 422,
			body: {
				error: 'invalid_footer',
				field: 'accessibilityUrl',
				message: 'URL must use the http:// or https:// scheme.',
			},
		}
		await load()
		$('nldesign-email-theming-save').click()
		await flush()

		const field = $('nldesign-email-footer-accessibility-url')
		expect(field.getAttribute('aria-invalid')).toBe('true')
		expect($('nldesign-email-footer-accessibility-url-error').textContent).toBe(
			'Invalid footer URL — use an http:// or https:// address.',
		)
		expect(document.activeElement).toBe(field)
		expect(OC.Notification.showTemporary).not.toHaveBeenCalled()
		expect(
			$('nldesign-email-footer-privacy-url').hasAttribute('aria-invalid'),
		).toBe(false)

		field.value = 'https://example.org/a11y'
		field.dispatchEvent(new Event('input'))
		expect(field.hasAttribute('aria-invalid')).toBe(false)
	})

	it('says a footer value is too long when that is the reason', async () => {
		emailAnswer = {
			status: 422,
			body: {
				error: 'invalid_footer',
				field: 'orgName',
				message: 'Organization name exceeds the maximum length.',
			},
		}
		await load()
		$('nldesign-email-theming-save').click()
		await flush()

		expect($('nldesign-email-footer-org-name-error').textContent).toBe(
			'This value is too long.',
		)
	})
})
