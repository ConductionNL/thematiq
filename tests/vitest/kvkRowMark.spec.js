/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * In the kvk set a marked first cell of a widget table keeps its row mark
 * clear: the 4px bar plus a 12px gap of start padding, over the 14px a plain
 * widget table cell has. Only the kvk overrides carry the rule.
 *
 * @spec openspec/specs/kvk-row-mark/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const SELECTOR =
	'#app-content-vue .cn-widget-wrapper .cn-data-table td.cn-table-col--marked'

const declsFor = (css, selector) => {
	const out = {}
	postcss.parse(css).walkRules((rule) => {
		if (rule.selector.replace(/\s+/g, ' ') === selector) {
			rule.walkDecls((d) => {
				out[d.prop] = d.important ? `${d.value} !important` : d.value
			})
		}
	})
	return out
}

describe('kvk row mark', () => {
	const marked = declsFor(read('css/token-overrides/kvk.css'), SELECTOR)

	it('keeps the text clear of the bar: start padding is bar width plus gap', () => {
		expect(marked['padding-inline-start'].replace(/\s+/g, '')).toBe(
			'calc(var(--cn-row-mark-width,4px)+var(--cn-row-mark-gap,12px))!important',
		)
	})

	it('defaults to a 4px bar and a 12px gap, so the text starts 16px in', () => {
		const value = marked['padding-inline-start']
		expect(value).toContain('--cn-row-mark-width, 4px')
		expect(value).toContain('--cn-row-mark-gap, 12px')
	})

	it('spans the row between the cells 12px block padding', () => {
		expect(marked['--cn-row-mark-inset']).toBe('12px')
	})

	it('only touches a marked cell: a table without a mark keeps its 14px padding', () => {
		const plain = declsFor(
			read('css/token-overrides/kvk.css'),
			'#app-content-vue .cn-widget-wrapper .cn-data-table td',
		)
		expect(plain.padding).toBe('12px 14px !important')
		expect(SELECTOR).toContain('.cn-table-col--marked')
	})

	it('leaves other sets unchanged', () => {
		expect(
			declsFor(read('css/token-overrides/zuiddrecht.css'), SELECTOR),
		).toEqual({})
	})
})
