/**
 * The "Start from your colours" form of Own sets: its fields sit in columns
 * of at least 280px, Choose logo stays on one line with the file name beside
 * or under it, and the main button hint speaks plain words.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/simple-brand-form/spec.md
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '../..')
const read = (file) => readFileSync(resolve(root, file), 'utf8')

/**
 * The declarations of the first rule whose selector ends in `selector`.
 *
 * @param {string} css The stylesheet.
 * @param {string} selector The end of the selector, up to its brace.
 * @return {string} The declarations.
 */
function rule(css, selector) {
	const start = css.indexOf(selector + ' {')
	expect(start).toBeGreaterThan(-1)
	return css.slice(start, css.indexOf('}', start))
}

describe('Start from your colours', () => {
	const css = read('css/admin-panels.css')

	it('lays the fields out in columns of at least 280px', () => {
		expect(rule(css, '.nldesign-brand-form .nldesign-fields')).toContain(
			'grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));',
		)
	})

	it('top-aligns the fields and gives the name its own row', () => {
		// The shared .nldesign-fields row bottom-aligns; the grid must not inherit that.
		expect(rule(css, '.nldesign-brand-form .nldesign-fields')).toContain(
			'align-items: start;',
		)
		expect(
			rule(css, '.nldesign-fields\n\t> .nldesign-field:first-child'),
		).toContain('grid-column: 1 / -1;')
	})

	it('keeps Choose logo on one line and lets the file name wrap under it', () => {
		expect(rule(css, '.nldesign-brand-form\n\t.nldesign-file-pick')).toContain(
			'flex-wrap: wrap;',
		)
		expect(
			rule(css, '.nldesign-brand-form\n\t.nldesign-file-pick\n\t.button'),
		).toContain('white-space: nowrap;')
	})

	it('words the main button hint without a CSS variable', () => {
		const template = read('templates/settings/admin.php')
		const start = template.indexOf('id="thematiq-own-sets-action-hint"')
		const hint = template.slice(start, template.indexOf('</span>', start))
		expect(hint).toContain('it takes the colour you choose here.')
		expect(hint).not.toContain('--nldesign')
	})
})
