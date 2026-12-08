/**
 * @vitest-environment jsdom
 *
 * js/admin-documents.js, "What apps receive": a font is named as a reader
 * knows it, never as a CSS keyword, and an empty footer says "not set" (#2602).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/document-house-style/spec.md
 */

import { afterEach, describe, expect, it, vi } from 'vitest'

async function show(fonts, lines) {
	global.t = (app, text) => text
	global.OC = { generateUrl: (url) => url, requestToken: 'token' }
	const profile = {
		tokenSet: { id: 'nextcloud', name: 'Nextcloud (Base)' },
		logo: null,
		colours: { primary: '#00679e', text: '#222222' },
		fonts,
		footer: { lines },
		warnings: [],
	}
	global.fetch = vi.fn(() =>
		Promise.resolve({
			ok: true,
			json: () => Promise.resolve({ footerLine: '', assets: {}, profile }),
		}),
	)
	document.body.innerHTML = `
		<input id="nldesign-documents-footer-line">
		<button id="nldesign-documents-footer-save"></button>
		<div id="nldesign-documents-preview"></div>
		<span id="nldesign-documents-feedback"></span>`
	vi.resetModules()
	await import('../../js/admin-documents.js?t=' + Math.random())
	for (let i = 0; i < 6; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
	const values = {}
	document.querySelectorAll('.nldesign-documents-profile dt').forEach((dt) => {
		values[dt.textContent] = dt.nextElementSibling.textContent
	})
	return values
}

describe('What apps receive', () => {
	afterEach(() => {
		document.body.innerHTML = ''
		vi.restoreAllMocks()
	})

	it('names a system font stack "System font" and an empty footer "not set"', async () => {
		const values = await show(
			{
				heading: {
					family: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
					url: null,
				},
				body: { family: 'system-ui, sans-serif', url: null },
			},
			[],
		)
		expect(values['Font headings']).toBe('System font')
		expect(values['Font text']).toBe('System font')
		expect(values.Footer).toBe('not set')
	})

	it('treats every generic family as the system font', async () => {
		const values = await show(
			{
				heading: { family: 'fangsong', url: null },
				body: { family: 'math', url: null },
			},
			[],
		)
		expect(values['Font headings']).toBe('System font')
		expect(values['Font text']).toBe('System font')
	})

	it('keeps a real family, without its quotes, and joins the footer lines', async () => {
		const values = await show(
			{
				heading: {
					family: "'Fira Sans', -apple-system, sans-serif",
					url: null,
				},
				body: { family: null, url: null },
			},
			['Gemeente Voorbeeld', 'Postbus 1'],
		)
		expect(values['Font headings']).toBe('Fira Sans')
		expect(values['Font text']).toBe('not set')
		expect(values.Footer).toBe('Gemeente Voorbeeld · Postbus 1')
	})
})
