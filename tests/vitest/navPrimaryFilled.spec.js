/**
 * SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * CnAppNav's create button takes its fill, text colour, size and weight from
 * tokens (1 Jan 2027, upstreamed from frankendesk and rijkshuisstijl).
 *
 * One shared workplace-layout rule behind `--thematiq-nav-primary-filled: 1` paints
 * the button and its words and icon. A set that opts in sets the flag and the
 * four tokens in :root and no longer repeats the rule; a set without the flag
 * keeps the library's button.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SHEET = 'css/workplace-layout.css'
const FLAG = '--thematiq-nav-primary-filled: 1'
const TOKENS = [
	'--thematiq-nav-primary-background',
	'--thematiq-nav-primary-text',
	'--thematiq-nav-primary-font-size',
	'--thematiq-nav-primary-font-weight',
]
const OPTED_IN = {
	frankendesk: {
		'--thematiq-nav-primary-background': 'var(--frankendesk-workplace-button)',
		'--thematiq-nav-primary-text': 'var(--frankendesk-workplace-button-text)',
		'--thematiq-nav-primary-font-size': '15px',
		'--thematiq-nav-primary-font-weight': '500',
	},
	rijkshuisstijl: {
		'--thematiq-nav-primary-background': 'var(--nldesign-color-primary)',
		'--thematiq-nav-primary-text': 'var(--nldesign-color-primary-text)',
		'--thematiq-nav-primary-font-size': '20px',
		'--thematiq-nav-primary-font-weight': '700',
	},
}

const parse = (file) => postcss.parse(fs.readFileSync(path.join(root, file), 'utf8'))

/** Rules that paint the CnAppNav create button (fill, colour, size or weight). */
function paintRules(sheet) {
	const out = []
	sheet.walkRules((rule) => {
		const s = rule.selector.replace(/\s+/g, ' ')
		if (!/cn-app-nav__primary-action \.button-vue($| :is| &)/.test(s)) {
			return
		}
		let paints = false
		rule.walkDecls(/^(background-color|color|font-size|font-weight)$/, () => {
			paints = true
		})
		if (paints) {
			out.push(rule)
		}
	})
	return out
}

/** The custom properties a set file declares on one top-level selector. */
function tokensOn(sheet, selector) {
	const out = {}
	sheet.walkRules((rule) => {
		if (rule.selector !== selector || rule.parent.type !== 'root') {
			return
		}
		rule.walkDecls(/^--/, (d) => {
			out[d.prop] = d.value.trim()
		})
	})
	return out
}

describe('navigation create button filled by tokens', () => {
	const rules = paintRules(parse(SHEET))

	it('paints the button and its words behind the flag, from the four tokens', () => {
		expect(rules).toHaveLength(1)
		for (const rule of rules) {
			expect(rule.parent.type).toBe('atrule')
			expect(rule.parent.name).toBe('container')
			expect(rule.parent.params).toContain(FLAG)
			rule.walkDecls(
				/^(background-color|color|font-size|font-weight)$/,
				(d) => {
					expect(d.value).toMatch(
						/^var\(--thematiq-nav-primary-[a-z-]+\)$/,
					)
					expect(d.important).toBe(true)
				},
			)
		}
		const used = new Set()
		for (const rule of rules) {
			rule.walkDecls((d) => {
				for (const token of TOKENS) {
					if (d.value.includes(token)) {
						used.add(token)
					}
				}
			})
		}
		expect([...used].sort()).toEqual([...TOKENS].sort())
	})

	for (const [set, expected] of Object.entries(OPTED_IN)) {
		it(`${set} sets the flag and its values, and no longer paints the button itself`, () => {
			const sheet = parse(`css/token-overrides/${set}.css`)
			const tokens = tokensOn(sheet, ':root')
			const onBody = tokensOn(sheet, ':root body')
			expect(tokens['--thematiq-nav-primary-filled']).toBe('1')
			for (const [token, value] of Object.entries(expected)) {
				// The colours read variables whose dark values sit on body, so a
				// colour token on :root would keep the light value in the dark.
				const colour = /-(background|text)$/.test(token)
				expect((colour ? onBody : tokens)[token]).toBe(value)
				expect((colour ? tokens : onBody)[token]).toBeUndefined()
			}
			expect(paintRules(sheet)).toEqual([])
		})
	}

	it('leaves a set without the flag unpainted', () => {
		for (const set of ['baarn', 'kvk', 'zuiddrecht']) {
			const tokens = tokensOn(parse(`css/token-overrides/${set}.css`), ':root')
			expect(tokens['--thematiq-nav-primary-filled']).toBeUndefined()
		}
	})
})
