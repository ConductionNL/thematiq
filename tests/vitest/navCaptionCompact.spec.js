/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A navigation group caption is one 16px line with no box of its own behind
 * `--thematiq-nav-caption-compact: 1` (thematiq#3742). Baarn and zuiddrecht
 * each carried the same six declarations on the Vue navigation caption; they
 * turn the flag on instead.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')
const FLAG = '--thematiq-nav-caption-compact'
const COMPACT_SETS = ['baarn', 'zuiddrecht']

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

/** Vue navigation caption rules of a set that set the caption box. */
function ownBox(css) {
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
		rule.walkDecls(
			/^(display|height|min-height|margin|padding|line-height)$/,
			() => found.push(rule.selector),
		)
	})
	return found
}

describe('navigation caption compact box', () => {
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
			expect(rules[0].decls).toEqual({
				display: 'block',
				height: 'auto',
				'min-height': '0',
				margin: '0',
				padding: '0',
				'line-height': '16px',
			})
		}
	})

	for (const set of COMPACT_SETS) {
		it(`${set} turns the flag on and sets no caption box of its own`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toContain(`${FLAG}: 1;`)
			expect(ownBox(css)).toEqual([])
		})
	}

	it('no other set turns the flag on', () => {
		const sets = fs
			.readdirSync(path.join(root, 'css/token-overrides'))
			.filter((f) => f.endsWith('.css'))
			.filter((f) => read(`css/token-overrides/${f}`).includes(`${FLAG}: 1`))
			.map((f) => f.replace(/\.css$/, ''))
			.sort()
		expect(sets).toEqual(COMPACT_SETS)
	})
})
