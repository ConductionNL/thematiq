/**
 * SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The sidebar create button's label and icon take their colour from a token
 * (2 Jan 2027, upstreamed from frankendesk and rijkshuisstijl).
 *
 * One shared rule in the component scopes behind
 * `--thematiq-nav-create-button-ink: 1` colours the label and icon with
 * `--thematiq-nav-create-button-ink-color`. A set that opts in sets the flag in
 * :root and the colour on `body`, because the colours change with the scheme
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
const FLAG = '--thematiq-nav-create-button-ink: 1'
const OPTED_IN = {
	frankendesk: 'var(--frankendesk-workplace-button-text)',
	rijkshuisstijl: 'var(--nldesign-color-primary-text)',
}
const NOT_OPTED_IN = ['baarn', 'kvk', 'zuiddrecht', 'conduction-new']
const LABEL_AND_ICON =
	/\.cn-app-nav__primary-action \.button-vue :is\(\.button-vue__text, \.button-vue__icon\)$/

const parse = (file) => postcss.parse(fs.readFileSync(path.join(root, file), 'utf8'))

/** The label-and-icon rules of a sheet, with the at-rule they sit in. */
function labelRules(sheet) {
	const out = []
	sheet.walkRules((rule) => {
		if (LABEL_AND_ICON.test(rule.selector.replace(/\s+/g, ' '))) {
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
		it(`${file} has one shared rule for the label and icon colour`, () => {
			const shared = labelRules(parse(file)).filter(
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
				['color', 'var(--thematiq-nav-create-button-ink-color)', true],
			])
		})
	}

	for (const [id, colour] of Object.entries(OPTED_IN)) {
		it(`${id} opts in, declares the colour on body and keeps no colour rule for the label`, () => {
			const set = parse(`css/token-overrides/${id}.css`)
			expect(tokensOn(set, ':root')['--thematiq-nav-create-button-ink']).toBe(
				'1',
			)
			expect(
				tokensOn(set, ':root body')[
					'--thematiq-nav-create-button-ink-color'
				],
			).toBe(colour)
			expect(labelRules(set)).toHaveLength(0)
		})
	}

	for (const id of NOT_OPTED_IN) {
		it(`${id} does not set the flag`, () => {
			const tokens = tokensOn(parse(`css/token-overrides/${id}.css`), ':root')
			expect(tokens['--thematiq-nav-create-button-ink']).toBeUndefined()
		})
	}
})
