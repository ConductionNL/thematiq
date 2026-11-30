/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The set holds the greeting heading on the page ground at 32px (DqDashboard),
 * but a heading with the greeting on a line under it keeps its own 26px
 * (LpVandaag), and a header on its own band keeps the library's 22px
 * (LpDemoKcc).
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

describe('zuiddrecht greeting heading', () => {
	it('sizes the ground heading at 32px, not in greeting-line mode and not on a band', () => {
		const selectors = []
		postcss.parse(css).walkRules((rule) => {
			if (rule.selector.includes('.cn-header-widget__title')) {
				// The formatter may wrap a long selector, so collapse its whitespace.
				rule.walkDecls('font-size', (d) =>
					selectors.push(
						`${rule.selector.replace(/\s+/g, ' ')} ${d.value}`,
					),
				)
			}
		})
		expect(selectors).toEqual([
			'#app-content-vue .cn-header-widget--ground:not(.cn-header-widget--greeting-line) .cn-header-widget__title 32px',
		])
	})
})
