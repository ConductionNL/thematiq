/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Two kvk widget card details (boards kvk/LpTeamLead and kvk/Dashboard):
 * - "Termijnen in gevaar", a widget table with a drawn head: the table runs
 *   to the card's sides, the head and the first column 14px in, and the case
 *   title in the first column reads at 500 while its number keeps the muted
 *   second line's weight;
 * - a card with a title icon puts the glyph on a 32px light petrol tile left
 *   of its title.
 *
 * @spec openspec/specs/kvk-widget-table/spec.md
 * @spec openspec/specs/kvk-widget-icon-tile/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const kvk = read('css/token-overrides/kvk.css')
const tokens = read('css/tokens/kvk.css')
const token = (name) => tokens.match(new RegExp(`${name}:\\s*([^;]+);`))[1].trim()

const flat = (s) => s.replace(/\s+/g, ' ').trim()

const rules = []
postcss.parse(kvk).walkRules((rule) => {
	if (rule.parent.type !== 'root') {
		return
	}
	const decls = {}
	rule.walkDecls((d) => {
		decls[d.prop] = d.value
	})
	rules.push({ selectors: rule.selectors.map(flat), decls })
})

const HEADED = ':has(thead:not(.cn-data-table__hidden-head) th)'

describe('kvk widget table card', () => {
	it("runs a headed table to the card's sides, its head and first column text 14px in", () => {
		const body = rules.filter(
			(r) =>
				r.selectors.some(
					(s) => s.includes(HEADED) && !s.includes(':not(:has('),
				) && r.decls['padding-inline'] !== undefined,
		)
		expect(body.map((r) => r.decls['padding-inline'])).toEqual(['0'])

		const head = rules.find((r) =>
			r.selectors.includes(
				'#app-content-vue .cn-widget-wrapper .cn-data-table thead:not(.cn-data-table__hidden-head) th',
			),
		)
		expect(head.decls.padding).toBe('10px 14px')
		const cell = rules.find((r) =>
			r.selectors.includes(
				'#app-content-vue .cn-widget-wrapper .cn-data-table td',
			),
		)
		expect(cell.decls.padding).toBe('12px 14px')
	})

	it("sets the case title of a headed table's first column at 500, the muted number under it excepted", () => {
		const name = rules.find(
			(r) =>
				r.decls['font-weight'] === '500'
				&& r.selectors.some((s) =>
					s.endsWith(`.cn-data-table${HEADED} tbody td:first-child`),
				),
		)
		expect(name).toBeDefined()
		// Every selector of the rule leaves the muted second line out, or names
		// the cell itself (whose own text is the title).
		for (const s of name.selectors) {
			expect(
				s.endsWith('td:first-child')
					|| s.endsWith('td:first-child :not(.cn-table-cell__secondary)'),
			).toBe(true)
		}
		// No kvk rule gives the second line the title's weight.
		for (const r of rules) {
			if (
				r.selectors.some(
					(s) =>
						s.includes('cn-table-cell__secondary')
						&& !s.includes(':not(.cn-table-cell__secondary)'),
				)
			) {
				expect(r.decls['font-weight']).not.toBe('500')
			}
		}
	})

	it('puts a title icon on a 32px light petrol tile left of the title, the glyph in petrol', () => {
		const tile = rules.find((r) =>
			r.selectors.includes(
				'#app-content-vue .cn-widget-wrapper .cn-widget-wrapper__title-icon:first-child',
			),
		)
		expect(tile.decls.width).toBe('32px')
		expect(tile.decls.height).toBe('32px')
		expect(tile.decls['background-color']).toBe(
			'var(--kvk-basis-color-accent-1-bg-subtle)',
		)
		expect(token('--kvk-basis-color-accent-1-bg-subtle')).toBe('#e6f2f5')
		expect(tile.decls.color).toBe('var(--kvk-basis-heading-color)')
		expect(token('--kvk-basis-heading-color')).toBe('#00526e')
	})
})
