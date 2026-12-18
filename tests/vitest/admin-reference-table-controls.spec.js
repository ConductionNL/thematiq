/**
 * @vitest-environment jsdom
 *
 * A fixed reference table gets no sort or filter in its headers (#2587): the
 * Environment marker's "What the marker looks like" table, taken from the
 * template, stays plain, while the Switches table keeps its controls.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-table-column-headers-sort-and-filter-req-aset-104
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const TEMPLATE = readFileSync(
	resolve(__dirname, '../../templates/settings/admin.php'),
	'utf8',
)

/**
 * The template's table with the given class, its PHP calls replaced by their text.
 *
 * @param {string} className A class of the table.
 * @return {string} The table's markup.
 */
function tableMarkup(className) {
	const start = TEMPLATE.lastIndexOf('<table', TEMPLATE.indexOf(className))
	const end = TEMPLATE.indexOf('</table>', start) + '</table>'.length
	return TEMPLATE.slice(start, end).replace(
		/<\?php p\(\$l->t\('([^']*)'\)\); \?>/g,
		'$1',
	)
}

describe('column controls on the reference table', () => {
	beforeEach(async () => {
		window.t = (app, text, vars) =>
			Object.keys(vars || {}).reduce(
				(acc, key) => acc.replace('{' + key + '}', vars[key]),
				text,
			)
		document.body.innerHTML = `<div id="nldesign-settings">${tableMarkup(
			'thematiq-environment-panel__table',
		)}${tableMarkup('thematiq-switches-panel__table')}</div>`
		await import('../../js/lib/tableColumnControls.js?t=' + Math.random())
	})

	afterEach(() => {
		document.body.innerHTML = ''
		delete window.ThematiqTableColumnControls
	})

	it('leaves the environment marker table out of the column controls', () => {
		const table = document.querySelector('.thematiq-environment-panel__table')
		expect(table.hasAttribute('data-column-controls')).toBe(false)
		const headers = Array.from(table.querySelectorAll('thead th'))
		expect(headers.map((th) => th.textContent)).toEqual([
			'Value in config.php',
			'Marker',
			'Tab title starts with',
		])
		expect(table.querySelector('.thematiq-column-head')).toBeNull()
		expect(table.querySelector('button')).toBeNull()
		expect(headers.some((th) => th.hasAttribute('aria-sort'))).toBe(false)
	})

	it('keeps sort and filter on the Switches table', () => {
		const table = document.querySelector('.thematiq-switches-panel__table')
		expect(table.hasAttribute('data-column-controls')).toBe(true)
		const first = table.querySelector('thead th')
		expect(
			first.querySelector('.thematiq-column-head__sort').textContent.trim(),
		).toBe('Token set')
		expect(
			first
				.querySelector('.thematiq-column-head__filter')
				.getAttribute('aria-label'),
		).toBe('Filter by Token set')
	})
})
