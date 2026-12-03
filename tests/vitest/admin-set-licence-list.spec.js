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
		expect(scroll.getAttribute('aria-labelledby')).toBe(title.id)
		expect(
			document
				.getElementById('nldesign-set-licences-count')
				.getAttribute('aria-live'),
		).toBe('polite')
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
		expect(scroll).toMatch(
			/max-height:\s*calc\(\s*var\(--thematiq-set-licences-rows\)\s*\*\s*var\(--thematiq-set-licence-row\)\s*\)/,
		)
		expect(scroll).toMatch(/overflow-y:\s*auto/)
		// A maximum, not a height: a search that leaves fewer rows shrinks the list to fit them.
		expect(scroll).not.toMatch(/(^|[\s;])(min-)?height:/)
	})

	it('draws every closed row at exactly one row height, on one line', () => {
		const summary = rule('.nldesign-set-licence-summary')
		expect(summary).toMatch(
			/height:\s*calc\(var\(--thematiq-set-licence-row\) - 1px\)/,
		)
		expect(summary).toMatch(/box-sizing:\s*border-box/)
		expect(summary).toMatch(/white-space:\s*nowrap/)
		expect(rule('.nldesign-set-licence')).toMatch(/border-bottom:\s*1px solid/)
	})

	it('drops the browser marker for the app chevron', () => {
		expect(rule('.nldesign-set-licence-summary')).toMatch(/list-style:\s*none/)
		expect(
			rule('.nldesign-set-licence-summary::-webkit-details-marker'),
		).toMatch(/display:\s*none/)
	})
})
