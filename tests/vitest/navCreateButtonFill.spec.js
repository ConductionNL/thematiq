/**
 * SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The sidebar create button's fill and ink come from tokens (2 Jan 2027,
 * upstreamed from frankendesk and rijkshuisstijl).
 *
 * One shared rule in the component scopes behind
 * `--thematiq-nav-create-button-fill: 1` fills the button with
 * `--thematiq-nav-create-button-fill-color` and draws its colour in
 * `--thematiq-nav-create-button-ink-color`. A set that opts in sets the flag in
 * :root and both colours on `body`, because the colours change with the scheme
 * there. A set without the flag keeps the library's button.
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
const FLAG = '--thematiq-nav-create-button-fill: 1'
const OPTED_IN = {
	frankendesk: {
		fill: 'var(--frankendesk-workplace-button)',
		ink: 'var(--frankendesk-workplace-button-text)',
	},
	rijkshuisstijl: {
		fill: 'var(--nldesign-color-primary)',
		ink: 'var(--nldesign-color-primary-text)',
	},
}
const NOT_OPTED_IN = ['baarn', 'kvk', 'zuiddrecht', 'conduction-new']
const CREATE_BUTTON = /\.cn-app-nav__primary-action \.button-vue$/

const parse = (file) => postcss.parse(fs.readFileSync(path.join(root, file), 'utf8'))

/** The create button's own rules of a sheet, with the at-rule they sit in. */
function buttonRules(sheet) {
	const out = []
	sheet.walkRules((rule) => {
		if (CREATE_BUTTON.test(rule.selector.replace(/\s+/g, ' '))) {
			out.push(rule)
		}
	})
	return out
}

/** The custom properties a set declares on one selector, as prop -> value. */
function tokensOn(sheet, selector) {
	const out = {}
	sheet.walkRules((rule) => {
		if (
			rule.selector.replace(/\s+/g, ' ') !== selector
			|| rule.parent.type !== 'root'
		) {
			return
		}
		rule.walkDecls(/^--/, (d) => {
			out[d.prop] = d.value.trim()
		})
	})
	return out
}

describe('create button ink by tokens', () => {
	for (const file of SHEETS) {
		it(`${file} has one shared rule for the button's fill and colour`, () => {
			const shared = buttonRules(parse(file)).filter(
				(rule) =>
					rule.parent.type === 'atrule'
					&& rule.parent.params.includes(FLAG),
			)
			expect(shared).toHaveLength(1)
			expect(shared[0].parent.name).toBe('container')
			expect(shared[0].selector.trim().startsWith(':root')).toBe(true)
			const decls = []
			shared[0].walkDecls((d) =>
				decls.push([d.prop, d.value.trim(), Boolean(d.important)]),
			)
			expect(decls).toEqual([
				[
					'--nldesign-color-on-surface',
					'var(--thematiq-nav-create-button-ink-color)',
					false,
				],
				[
					'background-color',
					'var(--thematiq-nav-create-button-fill-color)',
					true,
				],
				['color', 'var(--thematiq-nav-create-button-ink-color)', true],
			])
		})
	}

	for (const [id, colours] of Object.entries(OPTED_IN)) {
		it(`${id} opts in, declares both colours on body and keeps no fill or colour in its own rule`, () => {
			const set = parse(`css/token-overrides/${id}.css`)
			expect(tokensOn(set, ':root')['--thematiq-nav-create-button-fill']).toBe(
				'1',
			)
			const body = tokensOn(set, ':root body')
			expect(body['--thematiq-nav-create-button-fill-color']).toBe(
				colours.fill,
			)
			expect(body['--thematiq-nav-create-button-ink-color']).toBe(colours.ink)
			const props = []
			for (const rule of buttonRules(set)) {
				if (rule.selector.includes(':hover')) {
					continue
				}
				rule.walkDecls((d) => props.push(d.prop))
			}
			expect(props).not.toContain('background-color')
			expect(props).not.toContain('color')
			expect(props).not.toContain('--nldesign-color-on-surface')
		})
	}

	for (const id of NOT_OPTED_IN) {
		it(`${id} does not set the flag`, () => {
			const tokens = tokensOn(parse(`css/token-overrides/${id}.css`), ':root')
			expect(tokens['--thematiq-nav-create-button-fill']).toBeUndefined()
		})
	}
})
