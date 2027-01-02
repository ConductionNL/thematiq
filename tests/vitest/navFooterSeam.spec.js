/**
 * SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The footer list's seam with the navigation list above it is three shared
 * rules behind flags (2 Jan 2027, upstreamed from frankendesk and kvk).
 *
 * `--thematiq-nav-footer-flush: 1` drops the footer list's top padding with a
 * `:root` lift, so it outweighs the --thematiq-nav-list-padded rule;
 * `--thematiq-nav-footer-raised: 1` lifts the list by
 * --thematiq-nav-footer-raise (8px by default); `--thematiq-nav-footer-rounded: 1`
 * gives the list and its rows a --thematiq-nav-footer-radius (4px by default)
 * corner. A set opts in with the flag in :root and no longer repeats the rule;
 * a set without a flag keeps the library's footer.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SHEETS = [
	'css/component-scopes.css',
	'scripts/mapping/component-scopes-tail.css',
]
const FOOTER = ':is(#content, #content-vue) #app-navigation-vue .cn-app-nav__footer-list'
const ROWS = FOOTER + ' :is(li, .app-navigation-entry, .app-navigation-entry-link)'
const FLAGS = {
	'--thematiq-nav-footer-flush': ['frankendesk'],
	'--thematiq-nav-footer-raised': ['kvk'],
	'--thematiq-nav-footer-rounded': ['kvk'],
}
const SETS = ['baarn', 'frankendesk', 'kvk', 'rijkshuisstijl', 'zuiddrecht', 'conduction-new']

const parse = (file) => postcss.parse(fs.readFileSync(path.join(root, file), 'utf8'))
const norm = (selector) => selector.replace(/\s+/g, ' ').trim()

/** The rules inside `@container style(<flag>: 1)` of a sheet. */
function flagRules(sheet, flag) {
	const out = []
	sheet.walkAtRules('container', (at) => {
		if (at.params.replace(/\s+/g, ' ') !== `style(${flag}: 1)`) {
			return
		}
		at.walkRules((rule) => out.push(rule))
	})
	return out
}

/** The declarations of one rule, by property. */
function decls(rule) {
	const out = {}
	rule.walkDecls((d) => {
		out[d.prop] = { value: d.value.trim(), important: d.important === true }
	})
	return out
}

/** The top-level :root custom properties of a set file. */
function rootTokens(sheet) {
	const out = {}
	sheet.walkRules((rule) => {
		if (rule.selector !== ':root' || rule.parent.type !== 'root') {
			return
		}
		rule.walkDecls(/^--/, (d) => {
			out[d.prop] = d.value.trim()
		})
	})
	return out
}

/** Whether a set file still has a rule of its own on the footer list or its rows. */
function ownFooterRules(sheet) {
	const out = []
	sheet.walkRules((rule) => {
		const parts = rule.selectors.map(norm).map((s) => s.replace(/^:root /, ''))
		if (parts.some((s) => s === FOOTER || s === ROWS)) {
			out.push(rule)
		}
	})
	return out
}

describe('the footer list seam by flags', () => {
	for (const file of SHEETS) {
		it(`${file}: the flush rule drops the top padding with a :root lift`, () => {
			const rules = flagRules(parse(file), '--thematiq-nav-footer-flush')
			expect(rules).toHaveLength(1)
			expect(norm(rules[0].selector)).toBe(':root ' + FOOTER)
			expect(decls(rules[0])).toEqual({ 'padding-top': { value: '0', important: true } })
		})

		it(`${file}: the raised rule lifts the list by the token, 8px by default`, () => {
			const rules = flagRules(parse(file), '--thematiq-nav-footer-raised')
			expect(rules).toHaveLength(1)
			expect(norm(rules[0].selector)).toBe(FOOTER)
			expect(decls(rules[0])).toEqual({
				'margin-top': { value: 'calc(-1 * var(--thematiq-nav-footer-raise, 8px))', important: false },
			})
		})

		it(`${file}: the rounded rule gives the list and its rows the token corner, 4px by default`, () => {
			const rules = flagRules(parse(file), '--thematiq-nav-footer-rounded')
			expect(rules).toHaveLength(1)
			expect(rules[0].selectors.map(norm)).toEqual([FOOTER, ROWS])
			expect(decls(rules[0])).toEqual({
				'border-radius': { value: 'var(--thematiq-nav-footer-radius, 4px)', important: true },
			})
		})
	}

	for (const id of SETS) {
		it(`${id} sets exactly the flags it opts into and draws no footer rule itself`, () => {
			const set = parse(`css/token-overrides/${id}.css`)
			const tokens = rootTokens(set)
			for (const [flag, sets] of Object.entries(FLAGS)) {
				if (sets.includes(id)) {
					expect(tokens[flag]).toBe('1')
				} else {
					expect(tokens[flag]).toBeUndefined()
				}
			}
			expect(ownFooterRules(set)).toHaveLength(0)
		})
	}

	it('kvk keeps the defaults: no raise or radius token of its own', () => {
		const tokens = rootTokens(parse('css/token-overrides/kvk.css'))
		expect(tokens['--thematiq-nav-footer-raise']).toBeUndefined()
		expect(tokens['--thematiq-nav-footer-radius']).toBeUndefined()
	})
})
