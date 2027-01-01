// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * kvk and rijkshuisstijl each took the rule off a widget's title row in their
 * own token-overrides file. That is one shared rule now, behind
 * `--thematiq-widget-header-ruleless: 1` in css/component-scopes.css; both sets
 * set the flag and no longer copy it.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const HEADER =
	':is(#content, #content-vue) .cn-widget-wrapper > .cn-widget-wrapper__header'

/** Declarations per selector inside the flag's container query. */
function shared(css) {
	const rules = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-widget-header-ruleless: 1')) {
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

describe('the ruleless widget header is shared', () => {
	it('component-scopes.css takes the rule off the title row behind the flag', () => {
		expect(shared(read('css/component-scopes.css'))).toEqual({
			[`:root ${HEADER}`]: { 'border-bottom': '0 !important' },
		})
	})

	it('the generator tail carries the same rule', () => {
		expect(shared(read('scripts/mapping/component-scopes-tail.css'))).toEqual(
			shared(read('css/component-scopes.css')),
		)
	})

	for (const set of ['kvk', 'rijkshuisstijl']) {
		it(`${set} turns it on and no longer copies the rule`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-widget-header-ruleless:\s*1;/)
			postcss.parse(css).walkRules((rule) => {
				const selector = norm(rule.selector).replace(/^:root /, '')
				if (selector === HEADER) {
					throw new Error(`${set} still takes the rule off the header`)
				}
			})
		})
	}
})
