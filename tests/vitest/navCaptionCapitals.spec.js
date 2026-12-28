/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A navigation group caption is set in capitals behind
 * `--thematiq-nav-caption-capitals: 1` (thematiq#3742). Frankendesk, kvk,
 * rijkshuisstijl and zuiddrecht each carried their own `text-transform` on the
 * Vue navigation caption; they turn the flag on instead.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')
const FLAG = '--thematiq-nav-caption-capitals'
const CAPITAL_SETS = ['frankendesk', 'kvk', 'rijkshuisstijl', 'zuiddrecht']

/** The declarations of rules inside `@container style(<flag>: 1)`. */
function flagged(css) {
	const found = []
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes(`${FLAG}: 1`)) return
		at.walkRules((rule) => {
			const decls = {}
			rule.walkDecls((decl) => {
				decls[decl.prop] = decl.value
			})
			found.push({
				selector: rule.selector.replace(/\s+/g, ' ').trim(),
				decls,
			})
		})
	})
	return found
}

/** Vue navigation caption rules of a set that set text-transform. */
function ownCapitals(css) {
	const found = []
	postcss.parse(css).walkRules((rule) => {
		const selectors = rule.selectors.map((s) => s.replace(/\s+/g, ' ').trim())
		const vueCaption = selectors.some(
			(s) =>
				s.includes('#app-navigation-vue')
				&& s.endsWith('.app-navigation-caption__name'),
		)
		const onlyVue = selectors.every((s) => s.includes('#app-navigation-vue'))
		if (!vueCaption || !onlyVue) return
		rule.walkDecls('text-transform', (decl) => found.push(rule.selector))
	})
	return found
}

describe('navigation caption capitals', () => {
	it('the generated scope sheet and its source hold the rule behind the flag', () => {
		for (const sheet of [
			'css/component-scopes.css',
			'scripts/mapping/component-scopes-tail.css',
		]) {
			const rules = flagged(read(sheet))
			expect(rules).toHaveLength(1)
			expect(rules[0].selector).toBe(
				':root :is(#content, #content-vue) #app-navigation-vue .app-navigation-caption__name',
			)
			expect(rules[0].decls['text-transform']).toBe('uppercase')
		}
	})

	for (const set of CAPITAL_SETS) {
		it(`${set} turns the flag on and sets no capitals on the Vue caption itself`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toContain(`${FLAG}: 1;`)
			expect(ownCapitals(css)).toEqual([])
		})
	}

	it('no other set turns the flag on', () => {
		const sets = fs
			.readdirSync(path.join(root, 'css/token-overrides'))
			.filter((f) => f.endsWith('.css'))
			.filter((f) => read(`css/token-overrides/${f}`).includes(`${FLAG}: 1`))
			.map((f) => f.replace(/\.css$/, ''))
			.sort()
		expect(sets).toEqual(CAPITAL_SETS)
	})
})
