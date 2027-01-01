/**
 * @vitest-environment jsdom
 *
 * js/header-search.js, search mode: with two or more characters the panel
 * asks every unified search provider 250 ms after the last keystroke,
 * shows a group per provider with entries in the providers' order, adds
 * "More results" for a cursor, and says so when nothing matches or every
 * request fails.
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

const PROVIDERS = [
	{ id: 'cases', name: 'Cases', order: 20 },
	{ id: 'files', name: 'Files', order: 10 },
]

const entry = (title) => ({ title, subline: 'in ' + title, resourceUrl: '/r/' + title, icon: 'icon-file' })

let answers
let calls
let added

/**
 * Answer a request from `answers`, keyed by route.
 *
 * @param {string} url The requested URL.
 * @return {Promise<object>} A fetch response.
 */
function fakeFetch(url) {
	calls.push(url)
	const route = Object.keys(answers).find((key) => url.includes(key))
	const answer = route ? answers[route] : null
	if (answer === 'fail' || answer === null) {
		return Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })
	}
	return Promise.resolve({
		ok: true,
		json: () => Promise.resolve({ ocs: { data: typeof answer === 'function' ? answer(url) : answer } }),
	})
}

const flush = async () => {
	for (let i = 0; i < 8; i++) {
		await Promise.resolve()
	}
}

/**
 * Type words into the field and let the debounce and the answers through.
 *
 * @param {string} words The words.
 */
async function type(words) {
	const input = document.querySelector('.thematiq-header-search__field')
	input.value = words
	input.dispatchEvent(new Event('input', { bubbles: true }))
	await vi.advanceTimersByTimeAsync(250)
	await flush()
}

const groups = () => [...document.querySelectorAll('.thematiq-header-search__group')]
const titles = (group) => [...group.querySelectorAll('.thematiq-header-search__title')].map((node) => node.textContent)
const status = () => document.querySelector('.thematiq-header-search__status').textContent

/**
 * Mount the panel with the given Ask availability.
 *
 * @param {boolean} ask Whether Ask AI is available.
 */
async function mountPanel(ask) {
	global.OCP = { InitialState: { loadState: () => ({ enabled: true, askAvailable: ask }) } }
	vi.resetModules()
	await import('../../js/header-search.js?t=' + Math.random())
}

describe('the search panel, search mode', () => {
	beforeEach(() => {
		vi.useFakeTimers()
		document.body.innerHTML = PAGE
		calls = []
		answers = {}
		global.t = (app, text, vars) => text.replace(/\{(\w+)\}/g, (all, name) => vars[name])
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

	it('asks nothing for one character and waits 250 ms after the last keystroke', async () => {
		answers['search/providers?'] = PROVIDERS
		await mountPanel(false)
		const input = document.querySelector('.thematiq-header-search__field')

		await type('l')
		expect(calls).toEqual([])

		input.value = 'ly'
		input.dispatchEvent(new Event('input'))
		await vi.advanceTimersByTimeAsync(200)
		input.value = 'lyo'
		input.dispatchEvent(new Event('input'))
		await vi.advanceTimersByTimeAsync(200)
		expect(calls).toEqual([])
		await vi.advanceTimersByTimeAsync(60)
		await flush()
		expect(calls.some((url) => url.includes('term=lyo'))).toBe(true)
		expect(calls.some((url) => url.includes('term=ly&'))).toBe(false)
	})

	it('shows a group per provider in the providers\' order, at most four rows, each linking to its entry', async () => {
		answers['search/providers?'] = PROVIDERS
		answers['providers/files/search'] = { entries: ['a', 'b', 'c', 'd', 'e'].map(entry), isPaginated: false }
		answers['providers/cases/search'] = { entries: [entry('lyon')], isPaginated: false }
		await mountPanel(false)

		await type('lyon')

		const shown = groups()
		expect(shown.map((group) => group.querySelector('h3').textContent)).toEqual(['Files', 'Cases'])
		expect(titles(shown[0])).toEqual(['a', 'b', 'c', 'd'])
		expect(shown[1].querySelector('a').getAttribute('href')).toBe('/r/lyon')
		expect(calls.filter((url) => url.includes('/search?')).every((url) => url.includes('limit=4'))).toBe(true)
	})

	it('adds the next four to the same group from "More results", leaving the others', async () => {
		answers['search/providers?'] = PROVIDERS
		answers['providers/files/search'] = (url) => (url.includes('cursor=4')
			? { entries: ['e', 'f'].map(entry), isPaginated: true, cursor: null }
			: { entries: ['a', 'b', 'c', 'd'].map(entry), isPaginated: true, cursor: 4 })
		answers['providers/cases/search'] = { entries: [entry('x')], isPaginated: false }
		await mountPanel(false)
		await type('lyon')

		const more = groups()[0].querySelector('.thematiq-header-search__more')
		more.click()
		await flush()

		expect(titles(groups()[0])).toEqual(['a', 'b', 'c', 'd', 'e', 'f'])
		expect(titles(groups()[1])).toEqual(['x'])
		expect(groups()[0].querySelector('.thematiq-header-search__more')).toBeNull()
	})

	it('says there are no exact matches, and offers Ask AI only when it is available', async () => {
		answers['search/providers?'] = PROVIDERS
		answers['providers/files/search'] = { entries: [], isPaginated: false }
		answers['providers/cases/search'] = { entries: [], isPaginated: false }

		await mountPanel(false)
		await type('zzqx')
		expect(status()).toBe('No exact matches for "zzqx".')
		expect(document.querySelector('.thematiq-header-search__ask-row')).toBeNull()

		document.body.innerHTML = PAGE
		await mountPanel(true)
		await type('zzqx')
		expect(document.querySelector('.thematiq-header-search__results').textContent)
			.toContain('Ask AI looks wider.')
		expect(document.querySelector('.thematiq-header-search__ask-row').textContent).toBe('Ask AI: "zzqx"')
	})

	it('says search is not available when every provider fails', async () => {
		answers['search/providers?'] = PROVIDERS
		answers['providers/files/search'] = 'fail'
		answers['providers/cases/search'] = 'fail'
		await mountPanel(false)

		await type('lyon')

		expect(status()).toBe('Search is not available right now. Try again.')
		expect(groups()).toEqual([])
	})

	it('keeps the groups that answered when one provider fails', async () => {
		answers['search/providers?'] = PROVIDERS
		answers['providers/files/search'] = 'fail'
		answers['providers/cases/search'] = { entries: [entry('lyon')], isPaginated: false }
		await mountPanel(false)

		await type('lyon')

		expect(groups().length).toBe(1)
		expect(status()).toBe('Results found: 1')
	})

	it('shows skeleton rows and says it is searching until the answers come', async () => {
		answers['search/providers?'] = PROVIDERS
		let release
		answers['providers/files/search'] = () => ({ entries: [], isPaginated: false })
		answers['providers/cases/search'] = () => ({ entries: [], isPaginated: false })
		const gate = new Promise((resolve) => { release = resolve })
		const inner = global.fetch
		global.fetch = vi.fn((url) => (url.includes('providers/files/search')
			? gate.then(() => inner(url))
			: inner(url)))
		await mountPanel(false)

		await type('lyon')

		const results = document.querySelector('.thematiq-header-search__results')
		expect(results.querySelectorAll('.thematiq-header-search__skeleton-row').length).toBe(3)
		expect(results.querySelector('.thematiq-header-search__skeleton').getAttribute('aria-hidden')).toBe('true')
		expect(status()).toBe('Searching…')

		release()
		await flush()
		await flush()
		await flush()

		expect(results.querySelector('.thematiq-header-search__skeleton')).toBeNull()
	})

	it('announces the number of rows in the polite status line', async () => {
		answers['search/providers?'] = PROVIDERS
		answers['providers/files/search'] = { entries: [entry('a'), entry('b')], isPaginated: false }
		answers['providers/cases/search'] = { entries: [entry('c')], isPaginated: false }
		await mountPanel(false)

		await type('lyon')

		expect(status()).toBe('Results found: 3')
		expect(document.querySelector('.thematiq-header-search__status').getAttribute('aria-live')).toBe('polite')
	})
})
