// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * baarn, kvk and rijkshuisstijl each squared the corners of a bordered widget
 * card in their own token-overrides file. That is one shared rule now, behind
 * `--thematiq-widget-card-square: 1` in css/component-scopes.css; the three
 * sets set the flag and no longer draw the corner themselves.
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
	'.cn-widget-wrapper:not(.cn-widget-wrapper--chromeless):not(.cn-widget-wrapper--borderless)'

/** The declarations of the card rule inside the flag's container query. */
function sharedCard(css) {
	const decls = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-widget-card-square: 1')) {
			return
		}
		at.walkRules((rule) => {
			if (norm(rule.selector) === `:is(#content, #content-vue) ${CARD}`) {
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

describe('the square widget card is shared', () => {
	it('component-scopes.css squares the card and keeps a placement radius', () => {
		expect(sharedCard(read('css/component-scopes.css'))).toEqual({
			'border-radius': 'var(--cn-widget-radius, 0) !important',
		})
	})

	it('the generator tail carries the same rule', () => {
		expect(
			sharedCard(read('scripts/mapping/component-scopes-tail.css')),
		).toEqual(sharedCard(read('css/component-scopes.css')))
	})

	for (const set of ['baarn', 'kvk', 'rijkshuisstijl']) {
		it(`${set} turns it on and no longer sets the card corners itself`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-widget-card-square:\s*1;/)
			postcss.parse(css).walkRules((rule) => {
				if (norm(rule.selector).endsWith(CARD)) {
					rule.walkDecls((decl) => {
						expect(decl.prop).not.toBe('border-radius')
					})
				}
			})
		})
	}
})
