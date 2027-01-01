// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * kvk and zuidwaard each rounded the open create menu to 8px with a rule of
 * their own. The shared menu rule in css/header-workplace.css now reads
 * `--thematiq-quick-add-menu-radius` first, so both sets set the token and no
 * longer draw the corners themselves. A set without it keeps the menu radius.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) =>
	text.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim()

/** The border-radius values of rules whose selector ends in the menu. */
function menuRadii(css) {
	const out = []
	postcss.parse(css).walkRules((rule) => {
		if (norm(rule.selector).endsWith('.thematiq-quick-add__menu')) {
			rule.walkDecls('border-radius', (decl) => {
				out.push(norm(decl.value))
			})
		}
	})
	return out
}

/** The value a sheet gives a custom property, or undefined. */
function tokenOf(css, prop) {
	let value
	postcss.parse(css).walkDecls(prop, (decl) => {
		value = norm(decl.value)
	})
	return value
}

describe('the create menu radius is a token', () => {
	it('the shared menu rule reads the token before the menu radius', () => {
		expect(menuRadii(read('css/header-workplace.css'))).toEqual([
			'var(--thematiq-quick-add-menu-radius, var(--thematiq-menu-radius, var(--border-radius-container-large, 12px)))',
		])
	})

	for (const set of ['kvk', 'zuidwaard']) {
		it(`${set} sets 8px as the token and no longer rounds the menu itself`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(tokenOf(css, '--thematiq-quick-add-menu-radius')).toBe('8px')
			expect(menuRadii(css)).toEqual([])
		})
	}
})
