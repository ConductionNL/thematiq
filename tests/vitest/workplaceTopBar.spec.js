/**
 * css/workplace-layout.css: the light layout's top bar is 68px, its app grid
 * button a 40px square and its search field a 44px pill with a control border
 * and a muted, regular-weight label.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const sheet = postcss.parse(
	fs.readFileSync(path.join(ROOT, 'css/workplace-layout.css'), 'utf8'),
)

/**
 * The declarations of the first rule whose selector list contains the given selector.
 *
 * @param {string} selector One selector of the rule, compared without extra whitespace.
 * @return {Record<string, string>} Property to value, with `!important` kept on the value.
 */
function declarationsOf(selector) {
	const wanted = selector.replace(/\s+/g, ' ').trim()
	let found = null
	sheet.walkRules((rule) => {
		if (
			found === null
			&& rule.selectors.some((s) => s.replace(/\s+/g, ' ').trim() === wanted)
		) {
			found = rule
		}
	})
	expect(found, `a rule for ${wanted}`).not.toBeNull()
	const values = {}
	found.walkDecls((decl) => {
		values[decl.prop] =
			decl.value.replace(/\s+/g, ' ').trim()
			+ (decl.important ? ' !important' : '')
	})
	return values
}

describe('the workplace top bar', () => {
	it('sets the bar to 68px', () => {
		expect(declarationsOf('body:not(#body-login)')['--header-height']).toBe(
			'68px',
		)
	})

	it('makes the grid button a 40px square through --button-size', () => {
		const button = declarationsOf(
			':where(body:not(#body-login)) #header .app-menu__waffle.button-vue',
		)
		expect(button['--button-size']).toBe('40px')
		for (const prop of ['width', 'min-width', 'height', 'min-height']) {
			expect(button[prop]).toBe('40px !important')
		}
		expect(button['border-radius']).toBe(
			'var(--border-radius-element) !important',
		)
	})

	it('makes the search field a 44px pill with a control border and a muted regular label', () => {
		const field = declarationsOf(
			':where(body:not(#body-login)) #header .unified-search-menu button',
		)
		expect(field.height).toBe(
			'var(--thematiq-bar-field-height, 44px) !important',
		)
		expect(field['min-height']).toBe(
			'var(--thematiq-bar-field-height, 44px) !important',
		)
		expect(field['border-radius']).toBe(
			'var(--thematiq-bar-field-radius, 22px) !important',
		)
		expect(field.border).toBe(
			'1px solid var(--thematiq-bar-field-border, var(--color-border-maxcontrast)) !important',
		)
		expect(field['font-weight']).toBe('400 !important')
		expect(field.color).toBe(
			'var(--thematiq-bar-muted, var(--color-text-maxcontrast)) !important',
		)

		const label = declarationsOf(
			':where(body:not(#body-login)) #header .unified-search-menu button .button-vue__text',
		)
		expect(label.color).toBe('var(--color-text-maxcontrast) !important')
		expect(label['font-weight']).toBe('400 !important')
	})
})
