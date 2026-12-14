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

	it('leaves the row height to the library', () => {
		const padding = []
		postcss
			.parse(css)
			.walkDecls('--cn-files-row-padding-block', (d) => padding.push(d.value))
		expect(padding).toEqual([])
	})
})
