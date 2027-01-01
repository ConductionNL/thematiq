// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>

/**
 * The cards of the apps menu are drawn once, in css/app-menu.css, from
 * tokens (1 Jan 2027, from frankendesk, kvk and rijkshuisstijl): the card's
 * line and ground, its hover and open-app values, the icon box, the name and
 * purpose colours. A set sets the flag and the tokens on the body, so its
 * dark scheme applies, and keeps no rule of its own for these selectors.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const ENTRY =
	':root body:not(#body-login) .app-menu__popover-base .app-menu__grid[data-thematiq-app-menu] > a.app-item'

/** Declarations per selector inside one flag's container query. */
function shared(css, flag) {
	const rules = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (norm(at.params) !== `style(${flag}: 1)`) {
			return
		}
		at.walkRules((rule) => {
			const decls = {}
			rule.walkDecls((decl) => {
				decls[decl.prop] = norm(decl.value)
			})
			rules[norm(rule.selector)] = decls
		})
	})
	return rules
}

/** Every custom property a set declares on the body, in every such rule. */
function bodyTokens(css) {
	const tokens = {}
	postcss.parse(css).walkRules((rule) => {
		if (norm(rule.selector) === ':root body:not(#body-login)') {
			rule.walkDecls(/^--/, (decl) => {
				tokens[decl.prop] = norm(decl.value)
			})
		}
	})
	return tokens
}

/** The selectors of every rule a set declares that name the popover. */
function popoverSelectors(css) {
	const found = []
	postcss.parse(css).walkRules((rule) => {
		if (norm(rule.selector).includes('.app-menu__popover-base')) {
			found.push(norm(rule.selector))
		}
	})
	return found
}

const CARD = [
	'--thematiq-app-menu-card-fixed',
	'--thematiq-app-menu-card-line',
	'--thematiq-app-menu-card-ground',
	'--thematiq-app-menu-card-active-line',
	'--thematiq-app-menu-card-active-ground',
]
const ENTRY_TOKENS = [
	'--thematiq-app-menu-entry-tokens',
	'--thematiq-app-menu-entry-box',
	'--thematiq-app-menu-entry-size',
	'--thematiq-app-menu-entry-margin',
	'--thematiq-app-menu-entry-ground',
	'--thematiq-app-menu-entry-ink',
	'--thematiq-app-menu-entry-svg-size',
	'--thematiq-app-menu-entry-label-ink',
	'--thematiq-app-menu-entry-note-ink',
	'--thematiq-app-menu-entry-note-wrap',
	'--thematiq-app-menu-entry-active-ground',
	'--thematiq-app-menu-entry-active-ink',
]

describe('the app menu cards are drawn once behind tokens', () => {
	const sheet = read('css/app-menu.css')

	it('draws the card, its hover and the open app from the card tokens', () => {
		expect(shared(sheet, '--thematiq-app-menu-card-fixed')).toEqual({
			[ENTRY]: {
				border: '1px solid var(--thematiq-app-menu-card-line)',
				background: 'var(--thematiq-app-menu-card-ground)',
			},
			[`${ENTRY}:hover`]: {
				'border-color':
					'var( --thematiq-app-menu-card-hover-line, var(--thematiq-app-menu-card-line) )',
				background:
					'var( --thematiq-app-menu-card-hover-ground, var(--thematiq-app-menu-card-ground) )',
			},
			[`${ENTRY}.app-item--active`]: {
				'border-color': 'var(--thematiq-app-menu-card-active-line)',
				background: 'var(--thematiq-app-menu-card-active-ground)',
			},
		})
	})

	it('draws the icon box, the name and the purpose line from the entry tokens', () => {
		const rules = shared(sheet, '--thematiq-app-menu-entry-tokens')
		expect(rules[`${ENTRY} .app-item__circle`]).toEqual({
			'box-sizing': 'var(--thematiq-app-menu-entry-box)',
			width: 'var(--thematiq-app-menu-entry-size)',
			height: 'var(--thematiq-app-menu-entry-size)',
			margin: 'var(--thematiq-app-menu-entry-margin)',
			background: 'var(--thematiq-app-menu-entry-ground)',
			color: 'var(--thematiq-app-menu-entry-ink)',
		})
		expect(rules[`${ENTRY} .app-item__label`]).toEqual({
			color: 'var(--thematiq-app-menu-entry-label-ink)',
		})
		expect(rules[`${ENTRY} .thematiq-app-menu__description`]).toEqual({
			color: 'var(--thematiq-app-menu-entry-note-ink)',
			'white-space': 'var(--thematiq-app-menu-entry-note-wrap)',
		})
		expect(rules[`${ENTRY}--active .app-item__circle`]).toEqual({
			background: 'var(--thematiq-app-menu-entry-active-ground)',
			color: 'var(--thematiq-app-menu-entry-active-ink)',
		})
	})

	it('lets an external system follow the icon box unless the set says otherwise', () => {
		const external = shared(sheet, '--thematiq-app-menu-entry-tokens')[
			':root body:not(#body-login) .app-menu__popover-base .app-menu__grid[data-thematiq-app-menu] > a.thematiq-app-menu__external .app-item__circle'
		]
		expect(external.background).toContain(
			'var(--thematiq-app-menu-entry-ground)',
		)
		expect(external.color).toContain('var(--thematiq-app-menu-entry-ink)')
	})

	it('squares the icon box behind its own flag', () => {
		expect(
			shared(sheet, '--thematiq-app-menu-entry-square')[
				`${ENTRY} .app-item__circle`
			],
		).toEqual({ 'border-radius': '0' })
	})
})

describe('the sets set the flags and the tokens on the body', () => {
	for (const set of ['frankendesk', 'kvk', 'rijkshuisstijl']) {
		it(`${set} sets the card tokens and keeps no rule for the card`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			const tokens = bodyTokens(css)
			for (const token of CARD) {
				expect(tokens[token], `${set} ${token}`).toBeTruthy()
			}
			expect(tokens['--thematiq-app-menu-card-fixed']).toBe('1')
			expect(tokens['--thematiq-app-menu-width']).toBeTruthy()
			const own = popoverSelectors(css)
			expect(own).not.toContain(ENTRY)
			expect(own).not.toContain(`${ENTRY}:hover`)
			expect(own).not.toContain(`${ENTRY}.app-item--active`)
			expect(own).not.toContain(
				':root body:not(#body-login) .app-menu__popover-base',
			)
		})
	}

	for (const set of ['frankendesk', 'kvk']) {
		it(`${set} sets the entry tokens`, () => {
			const tokens = bodyTokens(read(`css/token-overrides/${set}.css`))
			for (const token of ENTRY_TOKENS) {
				expect(tokens[token], `${set} ${token}`).toBeTruthy()
			}
			expect(tokens['--thematiq-app-menu-entry-tokens']).toBe('1')
		})
	}

	it('baarn sets its panel tokens on the body', () => {
		const tokens = bodyTokens(read('css/token-overrides/baarn.css'))
		expect(tokens['--thematiq-app-menu-shift-x']).toBe('-34px')
		expect(tokens['--thematiq-app-menu-radius']).toBe('0')
	})
})
