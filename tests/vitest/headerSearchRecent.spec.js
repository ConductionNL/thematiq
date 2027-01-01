/**
 * @vitest-environment jsdom
 *
 * js/header-search.js, recent items: with an empty field the panel lists up
 * to five items the person opened, each with Remove, and Clear; opening a
 * result puts it first, once per url, through the `search_recent` preference.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const PAGE =
	'<header id="header"><div class="header-end">'
	+ '<div class="unified-search-menu"><button>Unified search</button></div>'
	+ '</div></header>'

const item = (n) => ({ title: 'Item ' + n, subline: 'in ' + n, url: '/r/' + n, icon: 'icon-file', provider: 'files' })

let stored
let puts
let added

/**
 * A fetch that serves the preference and one provider.
 *
 * @param {string} url The URL.
 * @param {object} [options] The fetch options.
 * @return {Promise<object>} A response.
 */
function fakeFetch(url, options = {}) {
	const answer = (data) => Promise.resolve({ ok: true, json: () => Promise.resolve(data) })
	if (url.includes('/api/preferences/search_recent')) {
		if (options.method === 'PUT') {
			const value = JSON.parse(options.body).value
			puts.push(value === '' ? [] : JSON.parse(value))
			stored = value === '' ? null : value
			return answer({ value: stored })
		}
		return answer({ value: stored })
	}
	if (url.includes('search/providers?')) {
		return answer({ ocs: { data: [{ id: 'files', name: 'Files', order: 1 }] } })
	}
	return answer({ ocs: { data: { entries: [{ title: 'Plan', subline: 'x', resourceUrl: '/r/plan', icon: 'icon-file' }], isPaginated: false } } })
}

const flush = async () => {
	for (let i = 0; i < 12; i++) {
		await Promise.resolve()
	}
}

/**
 * Mount the panel and focus the field.
 */
async function mountAndFocus() {
	global.OCP = { InitialState: { loadState: () => ({ enabled: true, askAvailable: false }) } }
	vi.resetModules()
	await import('../../js/header-search.js?t=' + Math.random())
	document.querySelector('.thematiq-header-search__field').focus()
	await flush()
}

const rows = () => [...document.querySelectorAll('.thematiq-header-search__recent .thematiq-header-search__title')].map((n) => n.textContent)

describe('the search panel, recent items', () => {
	beforeEach(() => {
		vi.useFakeTimers()
		document.body.innerHTML = PAGE
		puts = []
		stored = null
		global.t = (app, text) => text
		global.fetch = vi.fn(fakeFetch)
		added = []
		const original = document.addEventListener.bind(document)
		vi.spyOn(document, 'addEventListener').mockImplementation((type, listener, options) => {
			if (type !== 'DOMContentLoaded') {
				added.push([type, listener])
			}
			original(type, listener, options)
		})
	})

	afterEach(() => {
		added.forEach(([type, listener]) => document.removeEventListener(type, listener))
		vi.restoreAllMocks()
		vi.useRealTimers()
		document.body.innerHTML = ''
		delete global.OCP
		delete global.t
		delete global.fetch
	})

	it('lists at most five recent items, newest first, when the field is empty', async () => {
		stored = JSON.stringify([1, 2, 3, 4, 5, 6, 7].map(item))
		await mountAndFocus()

		expect(rows()).toEqual(['Item 1', 'Item 2', 'Item 3', 'Item 4', 'Item 5'])
		expect(document.querySelector('.thematiq-header-search__recent h3').textContent).toBe('Recent')
	})

	it('shows no Recent group when nothing is stored', async () => {
		await mountAndFocus()

		expect(document.querySelector('.thematiq-header-search__recent')).toBeNull()
	})

	it('Remove drops one item and Clear empties the list', async () => {
		stored = JSON.stringify([1, 2, 3].map(item))
		await mountAndFocus()

		document.querySelector('.thematiq-header-search__remove').click()
		await flush()
		expect(puts.at(-1).map((entry) => entry.url)).toEqual(['/r/2', '/r/3'])
		expect(rows()).toEqual(['Item 2', 'Item 3'])

		document.querySelector('.thematiq-header-search__clear').click()
		await flush()
		expect(puts.at(-1)).toEqual([])
		expect(document.querySelector('.thematiq-header-search__recent')).toBeNull()
	})

	it('opening a result stores it first, once per url, with its five fields', async () => {
		stored = JSON.stringify([{ ...item(1), url: '/r/plan' }, item(2)])
		await mountAndFocus()
		const input = document.querySelector('.thematiq-header-search__field')
		input.value = 'plan'
		input.dispatchEvent(new Event('input'))
		await vi.advanceTimersByTimeAsync(250)
		await flush()

		document.querySelector('.thematiq-header-search__group a').click()
		await flush()

		expect(puts.at(-1)).toEqual([
			{ title: 'Plan', subline: 'x', url: '/r/plan', icon: 'icon-file', provider: 'files' },
			item(2),
		])
	})
})
