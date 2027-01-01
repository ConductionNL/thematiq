/**
 * SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The app navigation's list and footer list take their padding from a token
 * (1 Jan 2027, upstreamed from frankendesk and rijkshuisstijl).
 *
 * One shared rule in the component scopes behind `--thematiq-nav-list-padded: 1`
 * pads `.app-navigation__list` and `.cn-app-nav__footer-list` with
 * `--thematiq-nav-list-padding`. A set that opts in sets the flag and the token
 * in :root and no longer repeats the rule; a set without the flag keeps the
 * library's padding. The rule has no `:root` lift, so frankendesk's own
 * footer `padding-top: 0` keeps winning although this sheet loads later.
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
const FLAG = '--thematiq-nav-list-padded: 1'
const OPTED_IN = {
	frankendesk: '8px 14px',
	rijkshuisstijl: '22px 14px 8px',
}
const NOT_OPTED_IN = ['baarn', 'kvk', 'zuiddrecht', 'conduction-new']

const parse = (file) => postcss.parse(fs.readFileSync(path.join(root, file), 'utf8'))

/** Rules that pad both navigation lists in a sheet. */
function listPaddingRules(sheet) {
	const out = []
	sheet.walkRules((rule) => {
		const s = rule.selector.replace(/\s+/g, ' ')
		if (!s.includes(':is(.app-navigation__list, .cn-app-nav__footer-list)')) {
			return
		}
		let padded = false
		rule.walkDecls('padding', () => {
			padded = true
		})
		if (padded) {
			out.push(rule)
		}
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

describe('navigation list padding by token', () => {
	for (const file of SHEETS) {
		it(`${file} has one shared rule behind the flag that reads the token`, () => {
			const rules = listPaddingRules(parse(file)).filter(
				(rule) =>
					rule.parent.type === 'atrule'
					&& rule.parent.params.includes(FLAG),
			)
			expect(rules).toHaveLength(1)
			const [rule] = rules
			expect(rule.parent.name).toBe('container')
			expect(rule.selector.trim().startsWith(':root')).toBe(false)
			const decls = []
			rule.walkDecls('padding', (d) => decls.push(d))
			expect(decls).toHaveLength(1)
			expect(decls[0].value.trim()).toBe('var(--thematiq-nav-list-padding)')
			expect(decls[0].important).toBe(true)
		})
	}

	for (const [id, padding] of Object.entries(OPTED_IN)) {
		it(`${id} opts in with the token and pads the lists no more itself`, () => {
			const set = parse(`css/token-overrides/${id}.css`)
			const tokens = rootTokens(set)
			expect(tokens['--thematiq-nav-list-padded']).toBe('1')
			expect(tokens['--thematiq-nav-list-padding']).toBe(padding)
			expect(listPaddingRules(set)).toHaveLength(0)
		})
	}

	it("frankendesk's footer keeps its stronger padding-top: 0", () => {
		const set = parse('css/token-overrides/frankendesk.css')
		let found = false
		set.walkRules((rule) => {
			const s = rule.selector.replace(/\s+/g, ' ').trim()
			if (
				s
				=== ':root :is(#content, #content-vue) #app-navigation-vue .cn-app-nav__footer-list'
			) {
				rule.walkDecls('padding-top', (d) => {
					found = d.value.trim() === '0' && d.important
				})
			}
		})
		expect(found).toBe(true)
	})

	for (const id of NOT_OPTED_IN) {
		it(`${id} does not set the flag`, () => {
			const tokens = rootTokens(parse(`css/token-overrides/${id}.css`))
			expect(tokens['--thematiq-nav-list-padded']).toBeUndefined()
		})
	}
})
