/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The kvk set draws a table inside a widget as board kvk/LpTeamLead does:
 * a white head in 13px 500 muted text, 15px body cells, set tokens only.
 *
 * @spec openspec/changes/kvk-widget-table/specs/kvk-widget-table/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) => fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const declsFor = (css, selector) => {
	const out = {}
	postcss.parse(css).walkRules((rule) => {
		if (rule.selector === selector) {
			rule.walkDecls((d) => {
				out[d.prop] = d.value
			})
		}
	})
	return out
}

describe('kvk widget table', () => {
	const kvk = read('css/token-overrides/kvk.css')
	const head = declsFor(kvk, '#app-content-vue .cn-widget-wrapper .cn-data-table th')
	const cell = declsFor(kvk, '#app-content-vue .cn-widget-wrapper .cn-data-table td')

	it('draws a white head in 13px 500 muted text', () => {
		expect(head.background).toBe('var(--color-main-background)')
		expect(head['font-size']).toBe('13px')
		expect(head['font-weight']).toBe('500')
		expect(head.color).toBe('var(--kvk-basis-color-default-color-subtle)')
	})

	it('draws body cells at 15px with a ground-coloured rule', () => {
		expect(cell['font-size']).toBe('15px')
		expect(cell['border-bottom']).toBe('1px solid var(--kvk-basis-color-default-bg-subtle)')
	})

	it('leaves the zuiddrecht overrides alone', () => {
		const zd = read('css/token-overrides/zuiddrecht.css')
		expect(zd).not.toContain('.cn-widget-wrapper .cn-data-table th')
	})
})
