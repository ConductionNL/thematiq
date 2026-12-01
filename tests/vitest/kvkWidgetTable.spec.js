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
	const head = declsFor(kvk, '#app-content-vue .cn-widget-wrapper .cn-data-table thead:not(.cn-data-table__hidden-head) th')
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

	it('leaves a head hidden for a screen reader (hideHeader) unstyled', () => {
		postcss.parse(kvk).walkRules((rule) => {
			if (/\.cn-data-table\b.*\bth\b/.test(rule.selector) && rule.selector.includes('thead')) {
				expect(rule.selector).toContain('thead:not(.cn-data-table__hidden-head)')
			}
		})
		expect(kvk).not.toMatch(/\.cn-widget-wrapper \.cn-data-table th\s*\{/)
	})

	it('colours a row mark with kvk tokens and starts the marked cell after it', () => {
		const vars = declsFor(kvk, '#app-content-vue .cn-widget-wrapper .cn-data-table')
		expect(vars['--cn-row-mark-overdue']).toBe('var(--kvk-basis-color-negative-border-default)')
		expect(vars['--cn-row-mark-soon']).toBe('var(--kvk-basis-color-warning-border-default)')
		expect(vars['--cn-row-mark-ok']).toBe('var(--kvk-basis-color-accent-1-border-default)')
		const marked = declsFor(kvk, '#app-content-vue .cn-widget-wrapper .cn-data-table td.cn-table-col--marked')
		expect(marked['padding-inline-start']).toBe('calc(var(--cn-row-mark-width, 4px) + var(--cn-row-mark-gap, 12px))')
	})

	it('leaves the zuiddrecht overrides alone', () => {
		const zd = read('css/token-overrides/zuiddrecht.css')
		expect(zd).not.toContain('.cn-widget-wrapper .cn-data-table th')
	})
})

describe('kvk table card', () => {
	const kvk = read('css/token-overrides/kvk.css')

	it('runs a table with a visible head to the card sides', () => {
		let found = null
		postcss.parse(kvk).walkRules((rule) => {
			if (rule.selector.includes(':has(thead:not(.cn-data-table__hidden-head) th)') && !rule.selector.includes(':not(:has(')) {
				rule.walkDecls('padding-inline', (d) => { found = d.value })
			}
		})
		expect(found).toBe('0')
	})
})
