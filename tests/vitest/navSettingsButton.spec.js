/**
 * SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The button of the sidebar's settings foldout takes its row height, padding
 * and label size from tokens (1 Jan 2027, upstreamed from frankendesk and
 * rijkshuisstijl).
 *
 * One shared rule in the component scopes behind
 * `--thematiq-nav-settings-button: 1` draws the button as a plain full-width
 * row. A set that opts in sets the flag and three tokens in :root and its
 * colour token on `body`, because its colours change with the scheme there.
 * A set without the flag keeps the library's button.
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
const FLAG = '--thematiq-nav-settings-button: 1'
const OPTED_IN = {
	frankendesk: { height: '40px', padding: '0 0 0 12px', fontSize: '15px' },
	rijkshuisstijl: { height: '54px', padding: '12px 10px', fontSize: '20px' },
}
const NOT_OPTED_IN = ['baarn', 'kvk', 'zuiddrecht', 'conduction-new']
const SHARED = {
	width: ['100%', true],
	height: ['var(--thematiq-nav-settings-button-height)', true],
	'min-height': ['var(--thematiq-nav-settings-button-height)', true],
	padding: ['var(--thematiq-nav-settings-button-padding)', true],
	border: ['0', true],
	background: ['transparent', true],
	color: ['var(--thematiq-nav-settings-button-color, inherit)', true],
	'font-size': ['var(--thematiq-nav-settings-button-font-size)', true],
	'font-weight': ['400', true],
	'--nldesign-color-on-surface': [
		'var(--thematiq-nav-settings-button-color, inherit)',
		false,
	],
}

const parse = (file) => postcss.parse(fs.readFileSync(path.join(root, file), 'utf8'))

/** Rules whose subject is the settings foldout's button. */
function buttonRules(sheet) {
	const out = []
	sheet.walkRules((rule) => {
		const s = rule.selector.replace(/\s+/g, ' ')
		if (
			/\[data-testid='cn-nav-settings'\] > (div)?:first-child > \.button-vue$/.test(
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

/** The custom properties of the set's `:root body` rule. */
function bodyTokens(sheet) {
	const out = {}
	sheet.walkRules((rule) => {
		if (rule.selector !== ':root body' || rule.parent.type !== 'root') {
			return
		}
		rule.walkDecls(/^--/, (d) => {
			out[d.prop] = d.value.trim()
		})
	})
	return out
}

describe('settings foldout button by tokens', () => {
	for (const file of SHEETS) {
		it(`${file} has one shared rule behind the flag that reads the tokens`, () => {
			const rules = buttonRules(parse(file)).filter(
				(rule) =>
					rule.parent.type === 'atrule'
					&& rule.parent.params.includes(FLAG),
			)
			expect(rules).toHaveLength(1)
			const [rule] = rules
			expect(rule.parent.name).toBe('container')
			expect(rule.selector.trim().startsWith(':root')).toBe(true)
			expect(decls(rule)).toEqual(SHARED)
		})
	}

	for (const file of SHEETS) {
		it(`${file} sizes the button's label and icon from the same token`, () => {
			const rules = []
			parse(file).walkRules((rule) => {
				const sel = rule.selector.replace(/\s+/g, ' ')
				if (
					rule.parent.type === 'atrule'
					&& rule.parent.params.includes(FLAG)
					&& sel.endsWith(
						'> .button-vue :is(.button-vue__text, .button-vue__icon)',
					)
				) {
					rules.push(rule)
				}
			})
			expect(rules).toHaveLength(1)
			expect(decls(rules[0])).toEqual({
				margin: ['0', true],
				padding: ['0', true],
				color: ['var(--thematiq-nav-settings-button-color, inherit)', true],
				'font-size': ['var(--thematiq-nav-settings-button-font-size)', true],
				'font-weight': ['400', true],
			})
		})
	}

	for (const [id] of Object.entries(OPTED_IN)) {
		it(`${id} no longer sizes or spaces the button's label and icon itself`, () => {
			parse(`css/token-overrides/${id}.css`).walkRules((rule) => {
				const sel = rule.selector.replace(/\s+/g, ' ')
				if (
					/cn-nav-settings'\] > (div)?:first-child > \.button-vue :is\(\.button-vue__text, \.button-vue__icon\)$/.test(
						sel,
					)
				) {
					const d = decls(rule)
					expect(d['font-size']).toBeUndefined()
					expect(d['font-weight']).toBeUndefined()
					expect(d.margin).toBeUndefined()
					expect(d.padding).toBeUndefined()
				}
			})
		})
	}

	for (const [id, want] of Object.entries(OPTED_IN)) {
		it(`${id} opts in with tokens and sets its colour token on body`, () => {
			const set = parse(`css/token-overrides/${id}.css`)
			const tokens = rootTokens(set)
			expect(tokens['--thematiq-nav-settings-button']).toBe('1')
			expect(tokens['--thematiq-nav-settings-button-height']).toBe(want.height)
			expect(tokens['--thematiq-nav-settings-button-padding']).toBe(
				want.padding,
			)
			expect(tokens['--thematiq-nav-settings-button-font-size']).toBe(
				want.fontSize,
			)
			const own = buttonRules(set).map(decls)
			for (const d of own) {
				for (const prop of Object.keys(SHARED)) {
					expect(d[prop]).toBeUndefined()
				}
			}
			expect(own).toEqual([])
			expect(bodyTokens(set)['--thematiq-nav-settings-button-color']).toMatch(
				/^var\(--/,
			)
		})
	}

	for (const id of NOT_OPTED_IN) {
		it(`${id} does not set the flag`, () => {
			const tokens = rootTokens(parse(`css/token-overrides/${id}.css`))
			expect(tokens['--thematiq-nav-settings-button']).toBeUndefined()
		})
	}
})
