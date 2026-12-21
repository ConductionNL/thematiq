/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Board LpDepartment (zuiddrecht) draws the Team files names in the ink; the
 * NL Design link rule coloured them link blue. The set outweighs it on the
 * compact files list only and leaves the row height to the library.
 *
 * @spec openspec/specs/zuiddrecht-token-set/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const css = fs.readFileSync(
	path.resolve(__dirname, '../../css/token-overrides/zuiddrecht.css'),
	'utf8',
)

describe('zuiddrecht Team files names', () => {
	it('draws the compact files names in the ink, outweighing the link rule', () => {
		const rules = []
		postcss.parse(css).walkRules((rule) => {
			if (rule.selector.includes('a.cn-files-widget__row-name')) {
				rule.walkDecls('color', (d) =>
					rules.push({
						selector: rule.selector,
						value: d.value,
						important: d.important,
					}),
				)
			}
		})
		expect(rules).toHaveLength(1)
		expect(rules[0].value).toBe('var(--color-main-text)')
		expect(rules[0].important).toBe(true)
		expect(rules[0].selector).toContain('#launchpad-app')
		expect(rules[0].selector).toContain('.cn-files-widget--compact')
	})

	it('resolves that colour to the set ink, rgb(27, 28, 29)', () => {
		const read = (file) =>
			fs.readFileSync(path.resolve(__dirname, '../..', file), 'utf8')
		// The NL Design bridge points Nextcloud's main text at the set's text colour.
		expect(read('css/systems/nldesign/theme.css')).toMatch(
			/--color-main-text: var\(--nldesign-color-text\) !important;/,
		)
		// And zuiddrecht's text colour is its ink, #1B1C1D = rgb(27, 28, 29).
		const tokens = read('css/tokens/zuiddrecht.css')
		expect(tokens).toMatch(/--nldesign-color-text: #1B1C1D;/)
		expect(tokens).toMatch(/--zuiddrecht-color-ink: #1B1C1D;/)
	})

	it('leaves the row height to the library', () => {
		const padding = []
		postcss
			.parse(css)
			.walkDecls('--cn-files-row-padding-block', (d) => padding.push(d.value))
		expect(padding).toEqual([])
	})
})
