/**
 * @vitest-environment jsdom
 *
 * House styles of other organisations as a card (#2512): a search that filters
 * the rows by name and says how many show, an empty state, and a list that
 * scrolls inside the card at six rows and a half, so six always show.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-set-licences/spec.md#requirement-the-house-styles-of-other-organisations-are-a-searchable-card
 * @spec openspec/specs/token-set-licences/spec.md#scenario-a-search-filters-the-rows-by-name
 * @spec openspec/specs/token-set-licences/spec.md#scenario-nothing-matches
 * @spec openspec/specs/token-set-licences/spec.md#scenario-six-rows-show-beside-an-open-row
 * @spec openspec/specs/token-set-licences/spec.md#scenario-six-rows-show-without-a-search
 */

import { readFileSync } from 'fs'
import { resolve } from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const ROOT = resolve(__dirname, '../..')
const NAMES = [
	'Gemeente Súdwest-Fryslân',
	'Gemeente Utrecht',
	'Gemeente Den Haag',
	'Provincie Utrecht',
	'Rijkshuisstijl',
	'Gemeente Epe',
	'Duo',
	'xxllnc',
]

/** The card as templates/settings/admin.php draws it, with the PHP reduced to its English text. */
function cardMarkup() {
	const php = readFileSync(resolve(ROOT, 'templates/settings/admin.php'), 'utf8')
	const start = php.indexOf('<section class="thematiq-card nldesign-set-licences"')
	const end = php.indexOf('</section>', start) + '</section>'.length
	return php
		.slice(start, end)
		.replace(/<\?php p\(\$l->t\('([^']*)'\)\); \?>/g, '$1')
}

async function flush() {
	for (let i = 0; i < 8; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

function answer(body) {
	return Promise.resolve({
		ok: true,
		status: 200,
		json: () => Promise.resolve(body),
	})
}

async function loadScript() {
	vi.resetModules()
	await import('../../js/admin-set-licence.js?t=' + Math.random())
	await flush()
}

function type(text) {
	const search = document.getElementById('nldesign-set-licences-search')
	search.value = text
	search.dispatchEvent(new Event('input'))
}

function shownNames() {
	return Array.from(document.querySelectorAll('.nldesign-set-licence'))
		.filter((row) => !row.hidden)
		.map((row) => row.querySelector('.nldesign-set-licence-name').textContent)
}

describe('House styles of other organisations: the card', () => {
	beforeEach(() => {
		global.t = (app, text) => text
		global.n = (app, one, many, count, vars) =>
			(count === 1 ? one : many)
				.replace('%n', String(count))
				.replace(/{(\w+)}/g, (match, key) =>
					vars && key in vars ? String(vars[key]) : match,
				)
		global.OC = { generateUrl: (url) => url, requestToken: 'token' }
		const sets = NAMES.map((name, i) => ({
			id: 'set' + i,
			name,
			licence: {
				package: '@example/set' + i,
				version: '1.0.0',
				holder: name,
				restricted: true,
			},
			confirmation: null,
		}))
		global.fetch = vi.fn((url) =>
			answer(
				url.endsWith('/licences')
					? { sets, awaiting: [{ tokenSet: 'set5', appliedIn: [] }] }
					: { text: 'All rights reserved.' },
			),
		)
		document.body.innerHTML =
			'<div id="nldesign-settings">' + cardMarkup() + '</div>'
	})

	afterEach(() => {
		document.body.innerHTML = ''
	})

	it('is a card with a labelled search and a scroll area the keyboard reaches', () => {
		const card = document.getElementById('nldesign-set-licences')
		expect(card.tagName).toBe('SECTION')
		expect(card.classList.contains('thematiq-card')).toBe(true)
		const title = document.getElementById(card.getAttribute('aria-labelledby'))
		expect(title.textContent).toBe('House styles of other organisations')

		const search = document.getElementById('nldesign-set-licences-search')
		expect(search.type).toBe('search')
		expect(
			document.querySelector('label[for="nldesign-set-licences-search"]')
				.textContent,
		).toBe('Search house styles')

		const scroll = document.getElementById('nldesign-set-licences-scroll')
		expect(scroll.getAttribute('tabindex')).toBe('0')
		expect(scroll.getAttribute('role')).toBe('region')
		// Its own name: the title and the count, not the card's name again.
		expect(scroll.getAttribute('aria-labelledby')).toBe(
			title.id + ' nldesign-set-licences-count',
		)
	})

	it('fills the count before it becomes live, so loading the page announces nothing', async () => {
		const count = document.getElementById('nldesign-set-licences-count')
		expect(count.hasAttribute('aria-live')).toBe(false)
		await loadScript()
		expect(count.textContent).toBe('8 of 8 house styles')
		expect(count.getAttribute('aria-live')).toBe('polite')
	})

	it('counts in the plural form of the total', async () => {
		global.n = vi.fn(global.n)
		await loadScript()
		type('duo')
		expect(
			document.getElementById('nldesign-set-licences-count').textContent,
		).toBe('1 of 8 house styles')
		expect(global.n).toHaveBeenLastCalledWith(
			'thematiq',
			'{shown} of %n house style',
			'{shown} of %n house styles',
			8,
			{ shown: 1 },
		)
	})

	it('grows the list by the height of an open row, so six closed rows still show', async () => {
		await loadScript()
		const scroll = document.getElementById('nldesign-set-licences-scroll')
		const row = document.getElementById('nldesign-set-licence-set2')
		Object.defineProperty(row, 'offsetHeight', { value: 545 })

		row.open = true
		row.dispatchEvent(new Event('toggle'))
		expect(scroll.style.getPropertyValue('--thematiq-set-licences-open')).toBe(
			'545px',
		)

		// A search that hides the open row takes its height away again.
		type('duo')
		expect(scroll.style.getPropertyValue('--thematiq-set-licences-open')).toBe(
			'0px',
		)
	})

	it('puts the focus back on the row after a confirmation redraws the list', async () => {
		await loadScript()
		const row = document.getElementById('nldesign-set-licence-set3')
		row.open = true
		const check = row.querySelector('input[type="checkbox"]')
		check.checked = true
		check.dispatchEvent(new Event('change'))
		row.querySelector('.nldesign-set-licence-confirm button').click()
		await flush()

		const redrawn = document.getElementById('nldesign-set-licence-set3')
		expect(redrawn).not.toBe(row)
		expect(redrawn.open).toBe(true)
		expect(document.activeElement).toBe(redrawn.firstElementChild)
	})

	it('draws the licence text without a scroll or focus stop of its own', async () => {
		await loadScript()
		const text = document.querySelector('.nldesign-set-licence-text')
		expect(text.hasAttribute('tabindex')).toBe(false)
	})

	it('keeps a native disclosure per row, with the name and a status pill in its summary', async () => {
		await loadScript()
		const row = document.getElementById('nldesign-set-licence-set1')
		expect(row.tagName).toBe('DETAILS')
		const summary = row.firstElementChild
		expect(summary.tagName).toBe('SUMMARY')
		expect(summary.querySelector('.nldesign-set-licence-name').textContent).toBe(
			'Gemeente Utrecht',
		)
		expect(
			summary
				.querySelector('.nldesign-set-licence-status')
				.classList.contains('thematiq-token-sets__pill'),
		).toBe(true)
		expect(summary.querySelector('button, a, input')).toBe(null)
	})

	it('shows every house style and counts them before a search', async () => {
		await loadScript()
		expect(shownNames()).toEqual(NAMES)
		expect(
			document.getElementById('nldesign-set-licences-count').textContent,
		).toBe('8 of 8 house styles')
		expect(document.getElementById('nldesign-set-licences-empty').hidden).toBe(
			true,
		)
	})

	it('filters the rows by name, ignoring case and accents', async () => {
		await loadScript()
		type('UTRECHT')
		expect(shownNames()).toEqual(['Gemeente Utrecht', 'Provincie Utrecht'])
		expect(
			document.getElementById('nldesign-set-licences-count').textContent,
		).toBe('2 of 8 house styles')

		type('fryslan')
		expect(shownNames()).toEqual(['Gemeente Súdwest-Fryslân'])

		type('')
		expect(shownNames()).toEqual(NAMES)
	})

	it('shows the empty state and hides the list when nothing matches', async () => {
		await loadScript()
		type('amsterdam')
		expect(shownNames()).toEqual([])
		expect(document.getElementById('nldesign-set-licences-empty').hidden).toBe(
			false,
		)
		expect(
			document.getElementById('nldesign-set-licences-empty').textContent,
		).toBe('No house style matches your search.')
		expect(document.getElementById('nldesign-set-licences-scroll').hidden).toBe(
			true,
		)
		expect(
			document.getElementById('nldesign-set-licences-count').textContent,
		).toBe('0 of 8 house styles')

		type('epe')
		expect(document.getElementById('nldesign-set-licences-empty').hidden).toBe(
			true,
		)
		expect(document.getElementById('nldesign-set-licences-scroll').hidden).toBe(
			false,
		)
	})

	it('clears a search that hides the row a confirmation link opens', async () => {
		await loadScript()
		type('utrecht')
		document.querySelector('#nldesign-set-licences-awaiting a').click()

		const epe = document.getElementById('nldesign-set-licence-set5')
		expect(epe.hidden).toBe(false)
		expect(epe.open).toBe(true)
		expect(document.getElementById('nldesign-set-licences-search').value).toBe(
			'',
		)
		expect(shownNames()).toEqual(NAMES)
	})

	it('keeps the search after a confirmation redraws the list', async () => {
		await loadScript()
		type('gemeente')
		const row = document.getElementById('nldesign-set-licence-set1')
		const check = row.querySelector('input[type="checkbox"]')
		check.checked = true
		check.dispatchEvent(new Event('change'))
		row.querySelector('.nldesign-set-licence-confirm button').click()
		await flush()

		expect(shownNames()).toEqual([
			'Gemeente Súdwest-Fryslân',
			'Gemeente Utrecht',
			'Gemeente Den Haag',
			'Gemeente Epe',
		])
	})
})

describe('House styles of other organisations: the height of the list', () => {
	const css = readFileSync(resolve(ROOT, 'css/admin.css'), 'utf8')

	/** The declarations of one rule, by its exact selector. */
	function rule(selector) {
		const at = css.indexOf('\n' + selector + ' {')
		expect(at, selector).toBeGreaterThan(-1)
		return css.slice(at, css.indexOf('}', at))
	}

	it('shows at least six rows, and a part of the next one as a sign that it scrolls', () => {
		const scroll = rule('.nldesign-set-licences-scroll')
		const rows = Number(
			/--thematiq-set-licences-rows:\s*([\d.]+)/.exec(scroll)[1],
		)
		expect(rows).toBeGreaterThanOrEqual(6)
		expect(rows).toBeLessThan(7)
		// Six and a half rows, plus the whole height of the open rows.
		expect(scroll).toMatch(
			/max-height:\s*calc\(\s*var\(--thematiq-set-licences-rows\)\s*\*\s*var\(--thematiq-set-licence-row\)\s*\+\s*var\(--thematiq-set-licences-open,\s*0px\)\s*\)/,
		)
		expect(scroll).toMatch(/overflow-y:\s*auto/)
		// Scrolling at the end of the list goes on with the page.
		expect(scroll).not.toMatch(/overscroll-behavior/)
		// A maximum, not a height: a search that leaves fewer rows shrinks the list to fit them.
		expect(scroll).not.toMatch(/(^|[\s;])(min-)?height:/)
	})

	it('measures a row in em, against the font size of the list, so it follows text zoom', () => {
		const scroll = rule('.nldesign-set-licences-scroll')
		expect(scroll).toMatch(/--thematiq-set-licence-row:\s*[\d.]+em;/)
		expect(scroll).toMatch(/font-size:\s*14px/)
		expect(rule('.nldesign-set-licence-summary')).not.toMatch(/font-size/)
		const narrow = css.slice(css.indexOf('@container (max-width: 480px)'))
		expect(narrow).toMatch(/--thematiq-set-licence-row:\s*4em;/)
		expect(narrow).toMatch(/--thematiq-set-licence-row:\s*5\.2em;/)
	})

	it('draws every closed row at exactly one row height, and a long name cannot overflow it', () => {
		const summary = rule('.nldesign-set-licence-summary')
		expect(summary).toMatch(
			/height:\s*calc\(var\(--thematiq-set-licence-row\) - 1px\)/,
		)
		expect(summary).toMatch(/box-sizing:\s*border-box/)
		expect(summary).toMatch(/white-space:\s*nowrap/)
		expect(summary).toMatch(/line-height:\s*1\.4/)
		expect(rule('.nldesign-set-licence-name')).toMatch(
			/text-overflow:\s*ellipsis/,
		)
		expect(rule('.nldesign-set-licence-name')).toMatch(/overflow:\s*hidden/)
		expect(rule('.nldesign-set-licence')).toMatch(/border-bottom:\s*1px solid/)
		// Narrow: two lines of 1.4em fit 4em, three fit 5.2em.
		const narrow = css.slice(css.indexOf('@container (max-width: 480px)'))
		expect(narrow).toMatch(/-webkit-line-clamp:\s*2/)
		expect(narrow).toMatch(/-webkit-line-clamp:\s*3/)
	})

	it('gives the licence text no scroll of its own inside the list', () => {
		expect(rule('.nldesign-set-licence-text')).not.toMatch(
			/max-height|overflow:/,
		)
	})

	it('drops the browser marker for the app chevron', () => {
		expect(rule('.nldesign-set-licence-summary')).toMatch(/list-style:\s*none/)
		expect(
			rule('.nldesign-set-licence-summary::-webkit-details-marker'),
		).toMatch(/display:\s*none/)
	})
})
