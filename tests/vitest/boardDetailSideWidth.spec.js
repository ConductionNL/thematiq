// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * frankendesk and rijkshuisstijl each set a board detail page's side column to
 * 360px in their own token-overrides file. That is one shared rule now, behind
 * `--thematiq-board-detail-side-fixed: 1` in css/component-scopes.css, sized
 * by `--thematiq-board-detail-side-width`; both sets set the flag.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const SIDE =
	':is(#content, #content-vue) .cn-look-board.cn-detail-page--with-side > .cn-detail-page__side'

/** Declarations per selector inside the flag's container query. */
function shared(css) {
	const rules = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-board-detail-side-fixed: 1')) {
			return
		}
		at.walkRules((rule) => {
			const decls = {}
			rule.walkDecls((decl) => {
				decls[decl.prop] = norm(
					`${decl.value}${decl.important ? ' !important' : ''}`,
				)
			})
			rules[norm(rule.selector)] = decls
		})
	})
	return rules
}

describe('the board detail side column width is shared', () => {
	it('component-scopes.css sizes the side column behind the flag', () => {
		expect(shared(read('css/component-scopes.css'))).toEqual({
			[`:root ${SIDE}`]: {
				flex: '0 0 var(--thematiq-board-detail-side-width, 360px) !important',
			},
		})
	})

	it('the generator tail carries the same rule', () => {
		expect(shared(read('scripts/mapping/component-scopes-tail.css'))).toEqual(
			shared(read('css/component-scopes.css')),
		)
	})

	for (const set of ['frankendesk', 'rijkshuisstijl']) {
		it(`${set} turns it on and no longer copies the rule`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-board-detail-side-fixed:\s*1;/)
			postcss.parse(css).walkRules((rule) => {
				if (norm(rule.selector).replace(/^:root /, '') === SIDE) {
					throw new Error(`${set} still sizes the side column`)
				}
			})
		})
	}
})
