/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The baarn set draws a launchpad people list's name and sub lines on a 1.5
 * line height (22.5px and 19.5px at the component's 15px and 13px); no other
 * set changes them.
 *
 * @spec openspec/specs/baarn-people-rows/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const NAME = '.cn-people-widget__name'
const SUB = '.cn-people-widget__sub'

/** The line-height declared for a people-list class, per set stylesheet. */
const lineHeightFor = (css, cls) => {
	const values = []
	postcss.parse(css).walkRules((rule) => {
		const selectors = rule.selector.split(',').map((s) => s.trim())
		if (selectors.some((s) => s.endsWith(cls))) {
			rule.walkDecls('line-height', (d) => values.push(d.value))
		}
	})
	return values
}

describe('baarn people rows', () => {
	const baarn = read('css/token-overrides/baarn.css')

	it('sets the name line on a 1.5 line height', () => {
		expect(lineHeightFor(baarn, NAME)).toEqual(['1.5'])
	})

	it('sets the sub line on a 1.5 line height', () => {
		expect(lineHeightFor(baarn, SUB)).toEqual(['1.5'])
	})

	it('scopes the rule to launchpad', () => {
		postcss.parse(baarn).walkRules((rule) => {
			if (rule.selector.includes(NAME) || rule.selector.includes(SUB)) {
				expect(rule.selector).toContain('#launchpad-app')
			}
		})
	})

	it.each(['zuiddrecht', 'kvk', 'rijkshuisstijl'])(
		'leaves the %s set on the component line height',
		(set) => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(lineHeightFor(css, NAME)).toEqual([])
			expect(lineHeightFor(css, SUB)).toEqual([])
		},
	)
})
