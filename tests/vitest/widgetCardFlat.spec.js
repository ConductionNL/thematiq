// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * kvk and rijkshuisstijl each laid a bordered widget card on the main
 * background with no shadow, in their own token-overrides file. That is one
 * shared rule now, behind `--thematiq-widget-card-flat: 1` in
 * css/component-scopes.css; both sets set the flag and keep only their own
 * border and corners.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) =>
	text.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim()
const CARD =
	':is(#content, #content-vue) .cn-widget-wrapper:not(.cn-widget-wrapper--chromeless):not(.cn-widget-wrapper--borderless)'

/** The declarations of the card rule inside the flag's container query. */
function sharedCard(css) {
	const decls = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-widget-card-flat: 1')) {
			return
		}
		at.walkRules((rule) => {
			if (norm(rule.selector) === CARD) {
				rule.walkDecls((decl) => {
					decls[decl.prop] = decl.important
						? `${norm(decl.value)} !important`
						: norm(decl.value)
				})
			}
		})
	})
	return decls
}

describe('the flat widget card is shared', () => {
	it('component-scopes.css lays the card on the main background without a shadow', () => {
		expect(sharedCard(read('css/component-scopes.css'))).toEqual({
			'background-color': 'var(--color-main-background) !important',
			'box-shadow': 'none !important',
		})
	})

	it('the generator tail carries the same rule', () => {
		expect(
			sharedCard(read('scripts/mapping/component-scopes-tail.css')),
		).toEqual(sharedCard(read('css/component-scopes.css')))
	})

	for (const set of ['kvk', 'rijkshuisstijl']) {
		it(`${set} turns it on and no longer sets the card ground or shadow itself`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-widget-card-flat:\s*1;/)
			postcss.parse(css).walkRules((rule) => {
				if (norm(rule.selector).endsWith(CARD)) {
					rule.walkDecls((decl) => {
						expect(decl.prop).not.toBe('box-shadow')
						expect(decl.prop).not.toBe('background-color')
					})
				}
			})
		})
	}
})
