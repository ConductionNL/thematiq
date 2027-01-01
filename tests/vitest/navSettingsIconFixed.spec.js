// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>

/**
 * baarn, frankendesk and kvk each set the height of the sidebar settings
 * foldout's icon to 20px with their own copy of the rule. That is one shared
 * rule now, behind `--thematiq-nav-settings-icon-fixed: 1` in
 * css/component-scopes.css, with the height from
 * --thematiq-nav-settings-icon-size (20px by default). ConductionNL/thematiq#4652.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const FLAG = '--thematiq-nav-settings-icon-fixed: 1'
const ICON =
	":is(#content, #content-vue) #app-navigation-vue [data-testid='cn-nav-settings'] > :first-child .button-vue__icon"

/** Declarations per selector inside the flag's container query. */
function shared(css) {
	const rules = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes(FLAG)) {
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

/** Custom properties a set declares in its `:root` blocks. */
function rootTokens(css) {
	const tokens = {}
	postcss.parse(css).walkRules((rule) => {
		if (norm(rule.selector) !== ':root' || rule.parent.type !== 'root') {
			return
		}
		rule.walkDecls(/^--/, (decl) => {
			tokens[decl.prop] = decl.value.trim()
		})
	})
	return tokens
}

/** Declarations on the settings icon in a set's own sheet, outside container queries. */
function iconHeights(css) {
	const heights = []
	postcss.parse(css).walkRules((rule) => {
		const selector = norm(rule.selector)
		if (
			!selector.includes("[data-testid='cn-nav-settings']")
			|| !/\.button-vue__icon$/.test(selector)
		) {
			return
		}
		rule.walkDecls('height', (decl) =>
			heights.push(`${selector} { height: ${decl.value} }`),
		)
	})
	return heights
}

describe('the settings foldout icon height is shared', () => {
	it('component-scopes.css sets the height from the token, 20px by default', () => {
		expect(shared(read('css/component-scopes.css'))).toEqual({
			[ICON]: {
				height: 'var(--thematiq-nav-settings-icon-size, 20px) !important',
			},
		})
	})

	it('the generator tail carries the same rule', () => {
		expect(shared(read('scripts/mapping/component-scopes-tail.css'))).toEqual(
			shared(read('css/component-scopes.css')),
		)
	})

	it.each(['baarn', 'frankendesk', 'kvk'])(
		'%s sets the flag and no icon height of its own',
		(set) => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(rootTokens(css)['--thematiq-nav-settings-icon-fixed']).toBe('1')
			expect(
				rootTokens(css)['--thematiq-nav-settings-icon-size'],
			).toBeUndefined()
			expect(iconHeights(css)).toEqual([])
		},
	)

	it('kvk keeps its own icon width', () => {
		const css = norm(read('css/token-overrides/kvk.css'))
		expect(css).toContain(
			"[data-testid='cn-nav-settings'] > :first-child .button-vue__icon { width: 20px !important; min-width: 20px !important; }",
		)
	})

	it.each(['zuiddrecht', 'rijkshuisstijl'])('%s does not set the flag', (set) => {
		expect(
			rootTokens(read(`css/token-overrides/${set}.css`))[
				'--thematiq-nav-settings-icon-fixed'
			],
		).toBeUndefined()
	})
})
