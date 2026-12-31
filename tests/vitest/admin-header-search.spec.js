/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin-header-search.js: the "Search and Ask AI" block
 * fills from the server, disables Ask AI with its reason when Context Chat
 * is missing, and saves the lines of each language.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const BLOCK = `
<section id="thematiq-header-search">
	<input type="checkbox" id="thematiq-header-search-enabled">
	<input type="checkbox" id="thematiq-header-search-ask">
	<p id="thematiq-header-search-ask-hint"></p>
	<textarea id="thematiq-header-search-suggestions-en"></textarea>
	<textarea id="thematiq-header-search-suggestions-nl"></textarea>
	<p id="thematiq-header-search-provider"></p>
	<p id="thematiq-header-search-ratings"></p>
	<span id="thematiq-header-search-feedback"></span>
	<button type="button" id="thematiq-header-search-save"></button>
</section>`

const SETTINGS = {
	enabled: false,
	ask: false,
	askPossible: false,
	suggestions: { en: [], nl: [] },
	provider: null,
}

async function flush() {
	for (let i = 0; i < 8; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

function answer(body, ok = true) {
	return Promise.resolve({ ok, json: () => Promise.resolve(body) })
}

async function start(fetchImpl) {
	document.body.innerHTML = BLOCK
	global.fetch = vi.fn(fetchImpl)
	global.OC = { generateUrl: (path) => path, requestToken: 'token' }
	global.t = (app, text, vars) =>
		vars
			? Object.keys(vars).reduce(
					(out, key) => out.replaceAll('{' + key + '}', vars[key]),
					text,
				)
			: text
	delete window.ThematiqWhenShown
	vi.resetModules()
	await import('../../js/admin-header-search.js?t=' + Math.random())
	await flush()
}

describe('admin header search block', () => {
	beforeEach(() => {
		document.body.innerHTML = ''
	})

	afterEach(() => {
		document.body.innerHTML = ''
	})

	it('disables Ask AI with its reason when no provider can answer', async () => {
		await start(() => answer(SETTINGS))

		expect(document.getElementById('thematiq-header-search-ask').disabled).toBe(
			true,
		)
		expect(
			document.getElementById('thematiq-header-search-ask-hint').textContent,
		).toBe('Install Context Chat and an AI provider to offer Ask AI.')
		expect(
			document.getElementById('thematiq-header-search-provider').textContent,
		).toBe('No AI provider answers text questions yet.')
	})

	it('names the provider and fills the questions when Ask AI is possible', async () => {
		await start(() =>
			answer({
				...SETTINGS,
				enabled: true,
				ask: true,
				askPossible: true,
				suggestions: { en: ['One', 'Two'], nl: ['Een'] },
				provider: 'OpenAI and LocalAI integration',
			}),
		)

		expect(document.getElementById('thematiq-header-search-ask').disabled).toBe(
			false,
		)
		expect(document.getElementById('thematiq-header-search-ask').checked).toBe(
			true,
		)
		expect(
			document.getElementById('thematiq-header-search-suggestions-en').value,
		).toBe('One\nTwo')
		expect(
			document.getElementById('thematiq-header-search-provider').textContent,
		).toBe(
			'Answers are written by OpenAI and LocalAI integration from passages Context Chat finds in what each person can read. '
				+ 'Questions and those passages leave this server only if that provider sends them elsewhere. '
				+ 'Check where OpenAI and LocalAI integration processes data before you turn Ask AI on. '
				+ "Follow-ups in the Assistant reach people's documents only when a Context Agent provider is installed.",
		)
	})

	it('shows the Helpful and Not helpful counts per month, newest first', async () => {
		await start(() =>
			answer({
				...SETTINGS,
				feedback: {
					'2027-01': { helpful: 1, notHelpful: 0 },
					'2026-12': { helpful: 4, notHelpful: 2 },
				},
			}),
		)

		expect(
			document.getElementById('thematiq-header-search-ratings').textContent,
		).toBe('2027-01: 1 helpful, 0 not helpful. 2026-12: 4 helpful, 2 not helpful')
	})

	it('shows no counts before anyone rated an answer', async () => {
		await start(() => answer({ ...SETTINGS, feedback: [] }))

		expect(
			document.getElementById('thematiq-header-search-ratings').textContent,
		).toBe('')
	})

	it('saves the switches and the non-empty lines of each language', async () => {
		await start(() => answer(SETTINGS))
		document.getElementById('thematiq-header-search-enabled').checked = true
		document.getElementById('thematiq-header-search-suggestions-en').value =
			' A \n\nB'
		document.getElementById('thematiq-header-search-suggestions-nl').value = 'C'
		global.fetch.mockImplementation(() => answer({ ...SETTINGS, enabled: true }))

		document.getElementById('thematiq-header-search-save').click()
		await flush()

		const [url, init] = global.fetch.mock.calls.at(-1)
		expect(url).toBe('/apps/thematiq/settings/header-search')
		expect(init.method).toBe('POST')
		expect(JSON.parse(init.body)).toEqual({
			enabled: true,
			ask: false,
			suggestions: { en: ['A', 'B'], nl: ['C'] },
		})
		expect(
			document.getElementById('thematiq-header-search-feedback').textContent,
		).toBe('Search settings saved.')
	})

	it('shows the refusal the server gives', async () => {
		await start(() => answer(SETTINGS))
		global.fetch.mockImplementation(() =>
			answer({ error: 'Not possible.' }, false),
		)

		document.getElementById('thematiq-header-search-save').click()
		await flush()

		expect(
			document.getElementById('thematiq-header-search-feedback').textContent,
		).toBe('Not possible.')
	})
})
