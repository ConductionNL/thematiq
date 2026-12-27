/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Board officeeu/FilesSearch: the column heads are 600 and the view toggle is
 * a 44px button. Nextcloud draws the sort label in its own span at normal
 * weight, and its icon-only button at 34px, so the set takes both back.
 *
 * @spec openspec/specs/workplace-app-sheets/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const officeeu = fs.readFileSync(
	path.resolve(__dirname, '../../css/token-overrides/officeeu.css'),
	'utf8',
)

function declsOf(match) {
	const decls = {}
	postcss.parse(officeeu).walkRules((rule) => {
		if (match(rule.selector.replace(/\s+/g, ' '))) {
			rule.walkDecls((d) => {
				decls[d.prop] = d.value
			})
		}
	})
	return decls
}

describe('officeeu Files column heads', () => {
	it('gives the sort label span the heads 600, not Nextcloud normal weight', () => {
		const decls = declsOf((s) =>
			s.includes('.files-list__thead th .files-list__column-sort-button-text'),
		)
		expect(decls['font-weight']).toBe('600')
		expect(decls['font-size']).toBe('12px')
	})
})

describe('officeeu Files view toggle size', () => {
	it('draws the grid toggle at the 44px of board FilesSearch, not Nextcloud 34px', () => {
		const decls = declsOf(
			(s) =>
				s
				=== ':is(#content, #content-vue).app-files .files-list__header-grid-button',
		)
		expect(decls['--button-size']).toBe('44px')
		expect(decls['--default-clickable-area']).toBe('44px')
		expect(decls.width).toBe('44px')
		expect(decls.height).toBe('44px')
		expect(decls['min-height']).toBe('44px')
	})
})

describe('officeeu Files sort buttons', () => {
	it('draws the column sort buttons square, as on board FilesSearch', () => {
		const decls = declsOf(
			(s) =>
				s
				=== ':is(#content, #content-vue).app-files .files-list__thead .files-list__column-sort-button',
		)
		expect(decls['border-radius']).toBe('0')
	})
})

describe('officeeu Files search term chip', () => {
	it('pads the chip 10px before its text and 2px after, as on board FilesSearch', () => {
		const chip = declsOf(
			(s) => s === ':is(#content, #content-vue).app-files .files-list__filters .nc-chip',
		)
		expect(chip['padding-inline']).toBe('10px 2px')
		const text = declsOf(
			(s) => s === ':is(#content, #content-vue).app-files .files-list__filters .nc-chip__text',
		)
		expect(text['padding-inline-start']).toBe('0')
	})
})

describe('officeeu Files Naam head', () => {
	it('drops the empty icon cell, so the label starts after the checkbox', () => {
		const decls = declsOf(
			(s) =>
				s
				=== ':is(#content, #content-vue).app-files .files-list__thead .files-list__row-name > .files-list__row-icon',
		)
		expect(decls.display).toBe('none')
	})

	it('pulls the sort button 3px back, so the label sits 60px in', () => {
		const decls = declsOf(
			(s) =>
				s
				=== ':is(#content, #content-vue).app-files .files-list__thead .files-list__row-name > .files-list__column-sort-button',
		)
		expect(decls['margin-inline-start']).toBe('-3px')
	})
})
