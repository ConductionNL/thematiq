/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The nldesign layer hands the button weight, corner and border width tokens
 * to buttons without `!important`: to an NcButton through the two Nextcloud
 * variables it reads, in a rule with no specificity, and to core's plain
 * buttons through a rule of core's own specificity. An app's own rule can
 * therefore outrank them.
 *
 * @spec openspec/specs/button-tokens-not-forced/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const THEME = path.resolve(__dirname, '../../css/systems/nldesign/theme.css')
const root = postcss.parse(fs.readFileSync(THEME, 'utf8'))

/**
 * The rules whose selector satisfies a test and that declare a property.
 *
 * @param {(selector: string) => boolean} matches Selector test.
 * @param {RegExp} prop The property name to look for.
 * @return {Array<{selector: string, prop: string, important: boolean}>} The declarations.
 */
function declarations(matches, prop) {
	const found = []
	root.walkRules((rule) => {
		if (!matches(rule.selector.replace(/\s+/g, ' '))) {
			return
		}
		rule.walkDecls(prop, (decl) => {
			found.push({
				selector: rule.selector.replace(/\s+/g, ' '),
				prop: decl.prop,
				important: decl.important === true,
			})
		})
	})
	return found
}

describe('button tokens are handed over, not forced', () => {
	it('gives an NcButton its weight and corner through the two Nextcloud variables, in a rule with no specificity', () => {
		const found = declarations(
			(selector) => selector.startsWith(':where(.button-vue'),
			/^--(font-weight|border-radius)-element$/,
		)

		expect(found.map((d) => d.prop).sort()).toEqual([
			'--border-radius-element',
			'--font-weight-element',
		])
		expect(found.filter((d) => d.important)).toEqual([])
	})

	it('gives the border width to an NcButton and the weight, corner and width to a plain button, none of them forced', () => {
		const ncButton = declarations(
			(selector) => selector.startsWith('.button-vue:not(.action-button)'),
			'border-width',
		)
		const plain = declarations(
			(selector) => selector.startsWith('button:not(.button-vue'),
			/^(font-weight|border-radius|border-width)$/,
		)

		expect(ncButton).toHaveLength(1)
		expect(plain.map((d) => d.prop).sort()).toEqual(['border-radius', 'border-width', 'font-weight'])
		expect([...ncButton, ...plain].filter((d) => d.important)).toEqual([])
	})
})
