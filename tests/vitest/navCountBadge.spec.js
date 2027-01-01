// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * baarn, kvk and zuiddrecht each drew the navigation count as a 22px badge in
 * their own token-overrides file. The shape is one shared rule now, behind
 * `--thematiq-nav-count-badge: 1` in css/component-scopes.css, rounded by
 * `--thematiq-nav-count-radius`; each set keeps only its colours.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const COUNT =
	':is(#content, #content-vue) #app-navigation-vue :is(.counter-bubble__counter, .cn-app-nav__count):not(#header *)'
const SHAPE = [
	'box-sizing',
	'min-width',
	'height',
	'padding',
	'border-radius',
	'font-size',
	'font-weight',
	'line-height',
]

/** Declarations per selector inside the flag's container query. */
function shared(css) {
	const rules = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-nav-count-badge: 1')) {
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

/** The shape properties a set still declares on a navigation count. */
function ownShape(css) {
	const found = []
	postcss.parse(css).walkRules((rule) => {
		if (!/counter-bubble__counter|cn-app-nav__count/.test(rule.selector)) {
			return
		}
		if (!rule.selector.includes('#app-navigation-vue')) {
			return
		}
		rule.walkDecls((decl) => {
			if (SHAPE.includes(decl.prop)) {
				found.push(decl.prop)
			}
		})
	})
	return found
}

describe('the navigation count badge is shared', () => {
	it('component-scopes.css draws the 22px badge behind the flag', () => {
		expect(shared(read('css/component-scopes.css'))).toEqual({
			[COUNT]: {
				'box-sizing': 'border-box',
				'min-width': '22px',
				height: '22px',
				padding: '0 6px',
				'border-radius': 'var(--thematiq-nav-count-radius, 11px)',
				'font-size': '12px',
				'font-weight': '700',
				'line-height': '22px',
				'background-color':
					'var( --thematiq-nav-count-background, var(--color-primary-element-light) ) !important',
				color: 'var( --thematiq-nav-count-color, var(--color-primary-element-light-text) ) !important',
			},
		})
	})

	it('the generator tail carries the same rule', () => {
		expect(shared(read('scripts/mapping/component-scopes-tail.css'))).toEqual(
			shared(read('css/component-scopes.css')),
		)
	})

	for (const set of ['baarn', 'kvk', 'zuiddrecht']) {
		it(`${set} turns it on and keeps only the colours`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-nav-count-badge:\s*1;/)
			expect(ownShape(css)).toEqual([])
		})
	}

	for (const set of ['baarn', 'kvk', 'zuiddrecht']) {
		it(`${set} sets the count colours as tokens, not as a rule`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-nav-count-background:/)
			expect(css).toMatch(/--thematiq-nav-count-color:/)
			let colours = 0
			postcss.parse(css).walkRules((rule) => {
				if (
					/counter-bubble__counter|cn-app-nav__count/.test(rule.selector)
					&& rule.selector.includes('#app-navigation-vue')
				) {
					rule.walkDecls(/^(background-color|color)$/, () => {
						colours += 1
					})
				}
			})
			expect(colours).toBe(0)
		})
	}

	it('baarn squares the badge through the radius token', () => {
		expect(read('css/token-overrides/baarn.css')).toMatch(
			/--thematiq-nav-count-radius:\s*0;/,
		)
	})
})
