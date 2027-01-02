/**
 * SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The create button at the top of the app navigation takes its label's size
 * and weight from tokens (1 Jan 2027, upstreamed from baarn and kvk).
 *
 * One shared nldesign rule behind `--thematiq-nav-new-font: 1` sets the button
 * and its label for both markups, NcAppNavigationNew (`.app-navigation-new`)
 * and CnAppNav (`.cn-app-nav__primary-action`). A set that opts in sets the
 * flag and both tokens in :root and no longer repeats the rule; a set without
 * the flag keeps the shell canon's 14px semibold.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SHEET = 'css/systems/nldesign/element-overrides.css'
const FLAG = '--thematiq-nav-new-font: 1'
const OPTED_IN = {
	baarn: { size: '15px', weight: '400' },
	kvk: { size: '15px', weight: '500' },
}
const NOT_OPTED_IN = [
	'zuiddrecht',
	'frankendesk',
	'rijkshuisstijl',
	'conduction-new',
]

const parse = (file) => postcss.parse(fs.readFileSync(path.join(root, file), 'utf8'))

/** Rules that set the create button's or its label's font in a sheet. */
function fontRules(sheet) {
	const out = []
	sheet.walkRules((rule) => {
		const s = rule.selector.replace(/\s+/g, ' ')
		if (
			!/(app-navigation-new|cn-app-nav__primary-action)[^,]*\.button-vue/.test(
				s,
			)
		) {
			return
		}
		let font = false
		rule.walkDecls(/^font-(size|weight)$/, () => {
			font = true
		})
		if (font) {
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

/** The value and importance of one declaration in a rule. */
function decl(rule, prop) {
	let found = null
	rule.walkDecls(prop, (d) => {
		found = { value: d.value.trim(), important: Boolean(d.important) }
	})
	return found
}

describe('navigation create button type by tokens', () => {
	const rules = fontRules(parse(SHEET)).filter(
		(rule) => rule.parent.type === 'atrule' && rule.parent.params.includes(FLAG),
	)

	it('has one shared rule for the button and one for its label, behind the flag', () => {
		expect(rules).toHaveLength(2)
		for (const rule of rules) {
			expect(rule.parent.name).toBe('container')
			expect(rule.selector).toContain('.app-navigation-new')
			expect(rule.selector).toContain('.cn-app-nav__primary-action')
			expect(rule.selector.trim().startsWith(':root')).toBe(true)
		}
		expect(
			rules.some((rule) => rule.selector.includes('.button-vue__text')),
		).toBe(true)
	})

	it('reads the size and the weight from the tokens, the weight !important', () => {
		for (const rule of rules) {
			expect(decl(rule, 'font-size')).toEqual({
				value: 'var(--thematiq-nav-new-font-size)',
				important: false,
			})
			expect(decl(rule, 'font-weight')).toEqual({
				value: 'var(--thematiq-nav-new-font-weight)',
				important: true,
			})
		}
	})

	for (const [id, want] of Object.entries(OPTED_IN)) {
		it(`${id} opts in with tokens and no font rule of its own`, () => {
			const set = parse(`css/token-overrides/${id}.css`)
			const tokens = rootTokens(set)
			expect(tokens['--thematiq-nav-new-font']).toBe('1')
			expect(tokens['--thematiq-nav-new-font-size']).toBe(want.size)
			expect(tokens['--thematiq-nav-new-font-weight']).toBe(want.weight)
			expect(fontRules(set)).toHaveLength(0)
		})
	}

	for (const id of NOT_OPTED_IN) {
		it(`${id} does not set the flag`, () => {
			const tokens = rootTokens(parse(`css/token-overrides/${id}.css`))
			expect(tokens['--thematiq-nav-new-font']).toBeUndefined()
		})
	}
})
