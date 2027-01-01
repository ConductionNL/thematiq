// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * baarn and zuiddrecht each drew the sidebar card square on the content
 * surface colour, and an entry under the pointer in that same grey. That is
 * one shared rule now, behind `--thematiq-nav-workspace-grey: 1` in
 * css/component-scopes.css; both sets set the flag and no longer copy it.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const NAV = ':is(#content, #content-vue) #app-navigation-vue'
const HOVER = `${NAV} .app-navigation-entry:not(.active):hover`
const GREY = (fallback) =>
	`var( --nldesign-component-content-surface-background-color, var(${fallback}) )`

/** Declarations per selector inside the flag's container query. */
function shared(css) {
	const rules = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-nav-workspace-grey: 1')) {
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

describe('the sidebar card and entry hover grey are shared', () => {
	it('component-scopes.css draws the square card and the hover grey', () => {
		expect(shared(read('css/component-scopes.css'))).toEqual({
			[NAV]: {
				'--cn-nav-card-background': GREY('--color-main-background'),
				'--cn-nav-card-radius': '0px',
			},
			[HOVER]: {
				'background-color': `${GREY('--color-background-hover')} !important`,
			},
		})
	})

	it('the generator tail carries the same rules', () => {
		expect(shared(read('scripts/mapping/component-scopes-tail.css'))).toEqual(
			shared(read('css/component-scopes.css')),
		)
	})

	for (const set of ['baarn', 'zuiddrecht']) {
		it(`${set} turns it on and no longer copies the rules`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-nav-workspace-grey:\s*1;/)
			postcss.parse(css).walkRules((rule) => {
				const sel = norm(rule.selector)
				if (sel === HOVER) {
					throw new Error(`${set} still sets ${sel}`)
				}
				if (sel === NAV) {
					rule.walkDecls(/^--cn-nav-card-/, (decl) => {
						throw new Error(`${set} still sets ${decl.prop}`)
					})
				}
			})
		})
	}
})
