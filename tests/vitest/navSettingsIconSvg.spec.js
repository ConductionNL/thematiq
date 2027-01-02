// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>

/**
 * kvk sized the glyph of the sidebar settings foldout and frankendesk coloured
 * it, each with its own copy of the rule. Both are shared rules now, behind
 * `--thematiq-nav-settings-icon-svg: 1` and `--thematiq-nav-settings-icon-inherit: 1`
 * in css/component-scopes.css. ConductionNL/thematiq#4652.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const SHEETS = [
	'css/component-scopes.css',
	'scripts/mapping/component-scopes-tail.css',
]
const SVG =
	":is(#content, #content-vue) #app-navigation-vue [data-testid='cn-nav-settings'] > :first-child .button-vue__icon svg"

/** Declarations per selector inside the container query of a flag. */
function shared(css, flag) {
	const rules = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes(flag)) {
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

/** The value of a token declared in the set's :root block. */
function rootToken(css, token) {
	let value
	postcss.parse(css).walkRules(':root', (rule) => {
		rule.walkDecls(token, (decl) => {
			value = decl.value
		})
	})
	return value
}

/** Rules of a set that style the settings glyph. */
function glyphRules(css) {
	const out = []
	postcss.parse(css).walkRules((rule) => {
		if (/cn-nav-settings.*\.button-vue__icon\s+svg$/.test(norm(rule.selector))) {
			out.push(norm(rule.selector))
		}
	})
	return out
}

describe('the settings foldout glyph', () => {
	it.each(SHEETS)('is sized by one shared rule in %s', (sheet) => {
		const rules = shared(read(sheet), '--thematiq-nav-settings-icon-svg: 1')
		expect(Object.keys(rules)).toEqual([SVG])
		expect(rules[SVG]).toEqual({
			width: 'var(--thematiq-nav-settings-icon-size, 20px) !important',
			height: 'var(--thematiq-nav-settings-icon-size, 20px) !important',
		})
	})

	it.each(SHEETS)('takes its button colour by one shared rule in %s', (sheet) => {
		const rules = shared(read(sheet), '--thematiq-nav-settings-icon-inherit: 1')
		expect(rules[`:root ${SVG}`]).toEqual({ fill: 'currentcolor' })
	})

	it('is sized by kvk through the flag and not by its own rule', () => {
		const css = read('css/token-overrides/kvk.css')
		expect(rootToken(css, '--thematiq-nav-settings-icon-svg')).toBe('1')
		expect(glyphRules(css)).toEqual([])
	})

	it('takes its colour in frankendesk through the flag and not by its own rule', () => {
		const css = read('css/token-overrides/frankendesk.css')
		expect(rootToken(css, '--thematiq-nav-settings-icon-inherit')).toBe('1')
		expect(glyphRules(css)).toEqual([])
	})

	it.each(['baarn', 'rijkshuisstijl', 'zuiddrecht', 'conduction-new'])(
		'keeps the library glyph in %s, which sets neither flag',
		(set) => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(
				rootToken(css, '--thematiq-nav-settings-icon-svg'),
			).toBeUndefined()
			expect(
				rootToken(css, '--thematiq-nav-settings-icon-inherit'),
			).toBeUndefined()
		},
	)
})
