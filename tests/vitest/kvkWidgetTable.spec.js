/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The kvk set draws a table inside a widget as board kvk/LpTeamLead does:
 * a white head in 13px 500 muted text, 15px body cells, set tokens only.
 *
 * @spec openspec/changes/kvk-widget-table/specs/kvk-widget-table/spec.md
 * @spec openspec/changes/kvk-row-mark/specs/kvk-row-mark/spec.md
 * @spec openspec/specs/kvk-hidden-table-head/spec.md#scenario-an-object-list-with-hideheader-in-a-kvk-card
 * @spec openspec/specs/kvk-hidden-table-head/spec.md#scenario-a-table-with-a-drawn-head
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'
import { sharedListBody } from './helpers/sharedListBody.js'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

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
	const head = declsFor(
		kvk,
		'#app-content-vue .cn-widget-wrapper .cn-data-table thead:not(.cn-data-table__hidden-head) th',
	)
	const cell = declsFor(
		kvk,
		'#app-content-vue .cn-widget-wrapper .cn-data-table td',
	)

	it('draws a white head in 13px 500 muted text', () => {
		expect(head.background).toBe('var(--color-main-background)')
		expect(head['font-size']).toBe('13px')
		expect(head['font-weight']).toBe('500')
		expect(head.color).toBe('var(--kvk-basis-color-default-color-subtle)')
	})

	it('draws body cells at 15px with a ground-coloured rule', () => {
		expect(cell['font-size']).toBe('15px')
		expect(cell['border-bottom']).toBe(
			'1px solid var(--kvk-basis-color-default-bg-subtle)',
		)
	})

	it('leaves a head hidden for a screen reader (hideHeader) unstyled', () => {
		postcss.parse(kvk).walkRules((rule) => {
			if (
				/\.cn-data-table\b.*\bth\b/.test(rule.selector)
				&& rule.selector.includes('thead')
			) {
				expect(rule.selector).toContain(
					'thead:not(.cn-data-table__hidden-head)',
				)
			}
		})
		expect(kvk).not.toMatch(/\.cn-widget-wrapper \.cn-data-table th\s*\{/)
	})

	it('keeps a marked first cell clear of its row mark', () => {
		const marked = declsFor(
			kvk,
			'#app-content-vue .cn-widget-wrapper .cn-data-table td.cn-table-col--marked',
		)
		expect(marked['padding-inline-start']).toBe(
			'calc(var(--cn-row-mark-width, 4px) + var(--cn-row-mark-gap, 12px))',
		)
		expect(marked['--cn-row-mark-inset']).toBe('12px')
		expect(kvk).not.toContain('cn-cell-renderer__mark')
		expect(cell.padding).toBe('12px 14px')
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
			if (
				rule.selector.includes(
					':has(thead:not(.cn-data-table__hidden-head) th)',
				)
				&& !rule.selector.includes(':not(:has(')
			) {
				rule.walkDecls('padding-inline', (d) => {
					found = d.value
				})
			}
		})
		expect(found).toBe('0')
	})

	it('rules the first row of a card without a drawn head, so a hidden head gets the rule and a drawn head none', () => {
		// The rule is the shared list-card rule (component-scopes.css), resolved
		// against kvk's tokens; kvk itself draws no other first-row rule.
		const ruled = []
		const shared = sharedListBody('kvk')
		if (
			shared.selector.includes('.cn-widget-wrapper__content:not(')
			&& shared.selector.includes('thead:not(.cn-data-table__hidden-head) th')
		) {
			ruled.push(shared.decls['border-top'])
		}
		postcss.parse(kvk).walkRules((rule) => {
			rule.walkDecls('border-top', (decl) => {
				if (
					rule.selector.includes('.cn-widget-wrapper__content:not(')
					&& rule.selector.includes(
						'thead:not(.cn-data-table__hidden-head) th',
					)
				) {
					ruled.push(decl.value.replace(/\s+/g, ' '))
				}
			})
		})
		expect(ruled).toEqual([
			'var(--cn-widget-body-rule-width, 1px) solid var(--kvk-basis-color-default-bg-subtle)',
		])
	})
})
