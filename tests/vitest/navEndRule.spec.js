// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * baarn and kvk each drew the rule on the sidebar column's end on the
 * navigation box, in their own token-overrides file. That is one shared rule
 * now, behind `--thematiq-nav-end-rule: 1` in css/component-scopes.css; both
 * sets set the flag and no longer copy it.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const OUTER =
	':is(#content, #content-vue) .app-navigation:has(#app-navigation-vue), :is(#content, #content-vue) #app-navigation-vue.app-navigation'

/** Declarations per selector inside the flag's container query. */
function shared(css) {
	const rules = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-nav-end-rule: 1')) {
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

describe('the sidebar end rule is shared', () => {
	it('component-scopes.css draws it on the navigation box', () => {
		expect(shared(read('css/component-scopes.css'))).toEqual({
			[OUTER]: {
				'border-inline-end': '1px solid var(--color-border) !important',
			},
		})
	})

	it('the generator tail carries the same rule', () => {
		expect(shared(read('scripts/mapping/component-scopes-tail.css'))).toEqual(
			shared(read('css/component-scopes.css')),
		)
	})

	for (const set of ['baarn', 'kvk']) {
		it(`${set} turns it on and no longer copies the rule`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-nav-end-rule:\s*1;/)
			postcss.parse(css).walkRules((rule) => {
				if (norm(rule.selector) === OUTER) {
					throw new Error(`${set} still sets the end rule`)
				}
			})
		})
	}
})
