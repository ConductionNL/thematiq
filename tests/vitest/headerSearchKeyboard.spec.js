/**
 * @vitest-environment jsdom
 *
 * js/header-search.js, keyboard: the arrow keys walk the result rows across
 * groups, Home and End jump to the ends, Enter follows the row and the field
 * names the row in aria-activedescendant.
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

describe('the search panel, keyboard', () => {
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

	const press = (key) => {
		const input = document.querySelector('.thematiq-header-search__field')
		const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
		input.dispatchEvent(event)
		return event
	}
	const activeTitle = () => {
		const input = document.querySelector('.thematiq-header-search__field')
		const id = input.getAttribute('aria-activedescendant')
		return id ? document.getElementById(id).querySelector('.thematiq-header-search__title').textContent : null
	}

	async function ready() {
		answers['search/providers?'] = PROVIDERS
		answers['providers/files/search'] = { entries: ['a', 'b'].map(entry), isPaginated: false }
		answers['providers/cases/search'] = { entries: [entry('lyon')], isPaginated: false }
		await mountPanel(false)
		document.querySelector('.thematiq-header-search__field').dispatchEvent(new Event('focus'))
		await type('ly')
	}

	it('walks the rows across groups with ArrowDown and wraps at the end', async () => {
		await ready()
		expect(activeTitle()).toBe(null)
		press('ArrowDown')
		expect(activeTitle()).toBe('a')
		press('ArrowDown')
		press('ArrowDown')
		expect(activeTitle()).toBe('lyon')
		press('ArrowDown')
		expect(activeTitle()).toBe('a')
	})

	it('goes up with ArrowUp, wrapping to the last row, and jumps with Home and End', async () => {
		await ready()
		press('ArrowUp')
		expect(activeTitle()).toBe('lyon')
		press('Home')
		expect(activeTitle()).toBe('a')
		press('End')
		expect(activeTitle()).toBe('lyon')
	})

	it('marks the active row as selected and gives every row the option role', async () => {
		await ready()
		press('ArrowDown')
		const rows = [...document.querySelectorAll('.thematiq-header-search__link')]
		expect(rows.every((row) => row.getAttribute('role') === 'option')).toBe(true)
		expect(rows.map((row) => row.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false'])
		expect(document.querySelector('.thematiq-header-search__results').getAttribute('role')).toBe('listbox')
	})

	it('follows the active row on Enter and does nothing on Enter without one', async () => {
		await ready()
		const clicks = []
		document.querySelectorAll('.thematiq-header-search__link').forEach((row) => {
			row.addEventListener('click', (event) => {
				event.preventDefault()
				clicks.push(row.querySelector('.thematiq-header-search__title').textContent)
			})
		})
		press('Enter')
		expect(clicks).toEqual([])
		press('ArrowDown')
		press('ArrowDown')
		const event = press('Enter')
		expect(clicks).toEqual(['b'])
		expect(event.defaultPrevented).toBe(true)
	})

	it('forgets the active row when the person types again', async () => {
		await ready()
		press('ArrowDown')
		const input = document.querySelector('.thematiq-header-search__field')
		input.dispatchEvent(new Event('input', { bubbles: true }))
		expect(input.hasAttribute('aria-activedescendant')).toBe(false)
	})
})
