/**
 * SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The sidebar's create button takes its type size and weight from tokens
 * (1 Jan 2027, upstreamed from frankendesk and rijkshuisstijl).
 *
 * One shared rule in the component scopes behind
 * `--thematiq-nav-create-button-type: 1` sets the font size and weight of the
 * button and of its label and icon. A set that opts in sets the flag and two
 * tokens in :root and keeps only the colours in its own rules, because they
 * change with the scheme on `body`. A set without the flag keeps the library's
 * button.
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
const FLAG = '--thematiq-nav-create-button-type: 1'
const OPTED_IN = {
	frankendesk: { fontSize: '15px', fontWeight: '500' },
	rijkshuisstijl: { fontSize: '20px', fontWeight: '700' },
}
const NOT_OPTED_IN = ['baarn', 'kvk', 'zuiddrecht', 'conduction-new']
const SHARED = {
	'font-size': ['var(--thematiq-nav-create-button-font-size)', true],
	'font-weight': ['var(--thematiq-nav-create-button-font-weight)', true],
}

const parse = (file) => postcss.parse(fs.readFileSync(path.join(root, file), 'utf8'))

/** Rules whose subject is the create button or its label and icon. */
function primaryActionRules(sheet) {
	const out = []
	sheet.walkRules((rule) => {
		const s = rule.selector.replace(/\s+/g, ' ')
		if (
			/\.cn-app-nav__primary-action \.button-vue( :is\(\.button-vue__text, \.button-vue__icon\))?$/.test(
				s,
			)
		) {
			out.push(rule)
		}
	})
	return out
}

/** The declarations of a rule as prop -> [value, important]. */
function decls(rule) {
	const out = {}
	rule.walkDecls((d) => {
		out[d.prop] = [d.value.trim(), Boolean(d.important)]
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

describe('create button type by tokens', () => {
	for (const file of SHEETS) {
		it(`${file} has a shared rule for the button and one for its label and icon`, () => {
			const rules = primaryActionRules(parse(file)).filter(
				(rule) =>
					rule.parent.type === 'atrule'
					&& rule.parent.params.includes(FLAG),
			)
			expect(rules).toHaveLength(2)
			for (const rule of rules) {
				expect(rule.parent.name).toBe('container')
				expect(rule.selector.trim().startsWith(':root')).toBe(true)
				expect(decls(rule)).toEqual(SHARED)
			}
		})
	}

	for (const [id, want] of Object.entries(OPTED_IN)) {
		it(`${id} opts in with tokens and keeps only the colours itself`, () => {
			const set = parse(`css/token-overrides/${id}.css`)
			const tokens = rootTokens(set)
			expect(tokens['--thematiq-nav-create-button-type']).toBe('1')
			expect(tokens['--thematiq-nav-create-button-font-size']).toBe(
				want.fontSize,
			)
			expect(tokens['--thematiq-nav-create-button-font-weight']).toBe(
				want.fontWeight,
			)
			const own = primaryActionRules(set).map(decls)
			expect(own.length).toBeGreaterThan(0)
			for (const d of own) {
				for (const prop of Object.keys(SHARED)) {
					expect(d[prop]).toBeUndefined()
				}
			}
			expect(own.some((d) => d.color && d.color[1] === true)).toBe(true)
		})
	}

	for (const id of NOT_OPTED_IN) {
		it(`${id} does not set the flag`, () => {
			const tokens = rootTokens(parse(`css/token-overrides/${id}.css`))
			expect(tokens['--thematiq-nav-create-button-type']).toBeUndefined()
		})
	}
})
