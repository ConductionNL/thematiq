// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>

/**
 * The apps button's grounds are drawn once (1 Jan 2027, from kvk and
 * rijkshuisstijl): closed, hovered, open, and the ring round it while open.
 * A set sets a flag and a colour token on the body for each state it draws and
 * keeps no rule of its own for it.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const BUTTON = ':root body:not(#body-login) #header .app-menu__waffle.button-vue'
const SHEETS = [
	'css/component-scopes.css',
	'scripts/mapping/component-scopes-tail.css',
]

/** The rules inside one flag's container query: selector to declarations. */
function shared(css, flag) {
	const rules = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (norm(at.params) !== `style(${flag}: 1)`) {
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

/** Every custom property a set declares on the body. */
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

/** Every property a set's own rules declare on the apps button's states. */
function ownProps(css) {
	const props = []
	postcss.parse(css).walkRules((rule) => {
		if (rule.selectors.some((s) => norm(s).startsWith(BUTTON))) {
			rule.walkDecls((decl) => props.push(decl.prop))
		}
	})
	return props
}

describe('the apps button grounds are shared', () => {
	for (const sheet of SHEETS) {
		it(`${sheet} draws each state from its tokens`, () => {
			const css = read(sheet)
			expect(shared(css, '--thematiq-app-menu-waffle-ground')).toEqual({
				[`${BUTTON}:not([aria-expanded='true'])`]: {
					'background-color':
						'var(--thematiq-app-menu-waffle-ground-color) !important',
				},
			})
			expect(shared(css, '--thematiq-app-menu-waffle-hover')).toEqual({
				[`${BUTTON}:hover:not([aria-expanded='true'])`]: {
					'background-color':
						'var(--thematiq-app-menu-waffle-hover-color) !important',
				},
			})
			expect(shared(css, '--thematiq-app-menu-waffle-open')).toEqual({
				[`${BUTTON}[aria-expanded='true']`]: {
					'background-color':
						'var(--thematiq-app-menu-waffle-open-color) !important',
				},
			})
			expect(shared(css, '--thematiq-app-menu-waffle-ring')).toEqual({
				[`${BUTTON}[aria-expanded='true']`]: {
					'box-shadow':
						'inset 0 0 0 2px var(--thematiq-app-menu-waffle-ring-color)',
				},
			})
		})
	}

	it('kvk draws the closed and open grounds and keeps no rule for them', () => {
		const css = read('css/token-overrides/kvk.css')
		const tokens = bodyTokens(css)
		expect(tokens['--thematiq-app-menu-waffle-ground']).toBe('1')
		expect(tokens['--thematiq-app-menu-waffle-ground-color']).toBe('transparent')
		expect(tokens['--thematiq-app-menu-waffle-open']).toBe('1')
		expect(tokens['--thematiq-app-menu-waffle-open-color']).toContain(
			'--kvk-basis-color-accent-1-bg-subtle',
		)
		expect(tokens['--thematiq-app-menu-waffle-hover']).toBeUndefined()
		expect(ownProps(css)).toEqual([])
	})

	it('rijkshuisstijl draws all four states and keeps only the button box', () => {
		const css = read('css/token-overrides/rijkshuisstijl.css')
		const tokens = bodyTokens(css)
		for (const flag of ['ground', 'hover', 'open', 'ring']) {
			expect(tokens[`--thematiq-app-menu-waffle-${flag}`], flag).toBe('1')
			expect(
				tokens[`--thematiq-app-menu-waffle-${flag}-color`],
				flag,
			).toBeTruthy()
		}
		expect(ownProps(css).sort()).toEqual([
			'border-radius',
			'height',
			'min-height',
			'min-width',
			'width',
		])
	})
})
