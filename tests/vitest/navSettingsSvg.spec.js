/**
 * SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The settings foldout's icon glyph is two shared rules behind flags (2 Jan
 * 2027, upstreamed from frankendesk and kvk). `--thematiq-nav-settings-svg-inked: 1`
 * fills the glyph in the text colour, with a `:root` lift;
 * `--thematiq-nav-settings-svg-sized: 1` draws it --thematiq-nav-settings-svg-size
 * square, 20px by default. A set opts in with the flag in :root and no longer
 * repeats the rule; a set without a flag keeps the library's glyph.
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
const SVG = ":is(#content, #content-vue) #app-navigation-vue [data-testid='cn-nav-settings'] > :first-child .button-vue__icon svg"
const FLAGS = {
	'--thematiq-nav-settings-svg-inked': ['frankendesk'],
	'--thematiq-nav-settings-svg-sized': ['kvk'],
}
const SETS = ['baarn', 'frankendesk', 'kvk', 'rijkshuisstijl', 'zuiddrecht', 'conduction-new']

const parse = (file) => postcss.parse(fs.readFileSync(path.join(root, file), 'utf8'))
const norm = (selector) => selector.replace(/\s+/g, ' ').trim()

/** The rules inside `@container style(<flag>: 1)` of a sheet. */
function flagRules(sheet, flag) {
	const out = []
	sheet.walkAtRules('container', (at) => {
		if (at.params.replace(/\s+/g, ' ') === `style(${flag}: 1)`) {
			at.walkRules((rule) => out.push(rule))
		}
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
		if (rule.selector === ':root' && rule.parent.type === 'root') {
			rule.walkDecls(/^--/, (d) => {
				out[d.prop] = d.value.trim()
			})
		}
	})
	return out
}

describe('the settings icon glyph by flags', () => {
	for (const file of SHEETS) {
		it(`${file}: the inked rule fills the glyph in the text colour with a :root lift`, () => {
			const rules = flagRules(parse(file), '--thematiq-nav-settings-svg-inked')
			expect(rules).toHaveLength(1)
			expect(norm(rules[0].selector)).toBe(':root ' + SVG)
			expect(decls(rules[0])).toEqual({ fill: { value: 'currentcolor', important: false } })
		})

		it(`${file}: the sized rule draws the glyph at the token size, 20px by default`, () => {
			const rules = flagRules(parse(file), '--thematiq-nav-settings-svg-sized')
			expect(rules).toHaveLength(1)
			expect(norm(rules[0].selector)).toBe(SVG)
			const size = { value: 'var(--thematiq-nav-settings-svg-size, 20px)', important: true }
			expect(decls(rules[0])).toEqual({ width: size, height: size })
		})
	}

	for (const id of SETS) {
		it(`${id} sets exactly the flags it opts into and draws no glyph rule itself`, () => {
			const set = parse(`css/token-overrides/${id}.css`)
			const tokens = rootTokens(set)
			for (const [flag, sets] of Object.entries(FLAGS)) {
				expect(tokens[flag]).toBe(sets.includes(id) ? '1' : undefined)
			}
			const own = []
			set.walkRules((rule) => {
				if (rule.selectors.map(norm).some((s) => s.replace(/^:root /, '') === SVG)) {
					own.push(rule)
				}
			})
			expect(own).toHaveLength(0)
		})
	}
})
