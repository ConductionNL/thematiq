/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The create button at the top of the app navigation takes its height and
 * radius from tokens (19 Dec 2026, upstreamed from conduction-new and baarn).
 *
 * Both markups, NcAppNavigationNew (`.app-navigation-new`) and CnAppNav
 * (`.cn-app-nav__primary-action`), are sized by one shared nldesign rule behind
 * `--thematiq-nav-new-sized: 1`. A set that opts in sets the flag, the height
 * and the radius in :root and no longer repeats the rule; a set without the
 * flag keeps the shell canon's 34px and the library's radius.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SHEET = 'css/systems/nldesign/element-overrides.css'
const FLAG = '--thematiq-nav-new-sized: 1'
const OPTED_IN = {
	'conduction-new': { height: '44px', radius: '6px' },
	baarn: { height: '42px', radius: '0' },
	rijkshuisstijl: { height: '48px', radius: '0' },
}

const parse = (file) => postcss.parse(fs.readFileSync(path.join(root, file), 'utf8'))

/** Rules that size the create button (height or radius) in a sheet. */
function sizingRules(sheet) {
	const out = []
	sheet.walkRules((rule) => {
		const s = rule.selector.replace(/\s+/g, ' ')
		if (
			!/(app-navigation-new|cn-app-nav__primary-action).*\.button-vue$/.test(s)
		) {
			return
		}
		let sizes = false
		rule.walkDecls(/^(height|min-height|border-radius)$/, () => {
			sizes = true
		})
		if (sizes) {
			out.push(rule)
		}
	})
	return out
}

/** The :root custom properties of a set file. */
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

describe('navigation create button sized by tokens', () => {
	const rules = sizingRules(parse(SHEET))

	it('has one shared rule, behind the flag, for both markups', () => {
		expect(rules).toHaveLength(1)
		const rule = rules[0]
		expect(rule.parent.type).toBe('atrule')
		expect(rule.parent.name).toBe('container')
		expect(rule.parent.params).toContain(FLAG)
		expect(rule.selector).toContain('.app-navigation-new')
		expect(rule.selector).toContain('.cn-app-nav__primary-action')
		expect(rule.selector.trim().startsWith(':root')).toBe(true)
	})

	it('reads height and radius from the tokens, !important', () => {
		const want = {
			height: 'var(--thematiq-nav-new-height)',
			'min-height': 'var(--thematiq-nav-new-height)',
			'border-radius': 'var(--thematiq-nav-new-radius)',
		}
		for (const [prop, value] of Object.entries(want)) {
			let seen = false
			rules[0].walkDecls(prop, (d) => {
				seen = true
				expect(d.value.trim()).toBe(value)
				expect(d.important, `${prop} is !important`).toBe(true)
			})
			expect(seen, prop).toBe(true)
		}
	})

	for (const [id, want] of Object.entries(OPTED_IN)) {
		it(`${id} opts in with tokens and no sizing rule of its own`, () => {
			const set = parse(`css/token-overrides/${id}.css`)
			const tokens = rootTokens(set)
			expect(tokens['--thematiq-nav-new-sized']).toBe('1')
			expect(tokens['--thematiq-nav-new-height']).toBe(want.height)
			expect(tokens['--thematiq-nav-new-radius']).toBe(want.radius)
			expect(sizingRules(set)).toHaveLength(0)
		})
	}
})
