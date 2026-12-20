/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The app navigation's list inset and its locked row height and corner are
 * shared, token-driven rules in css/systems/nldesign/element-overrides.css (19 Dec 2026,
 * upstreamed from conduction-new). A set opts in with a flag in :root and
 * sets the token values; a set without the flags keeps its own look.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const layout = postcss.parse(read('css/systems/nldesign/element-overrides.css'))

/** The rules inside the style query on one flag, with their declarations. */
function flagged(flag) {
	const out = []
	layout.walkAtRules('container', (at) => {
		if (at.params.replace(/\s+/g, ' ') !== `style(${flag}: 1)`) {
			return
		}
		at.walkRules((rule) => {
			const decls = {}
			rule.walkDecls((d) => {
				decls[d.prop] = {
					value: d.value.replace(/\s+/g, ' ').trim(),
					important: d.important,
				}
			})
			out.push({ selector: rule.selector.replace(/\s+/g, ' '), decls })
		})
	})
	return out
}

describe('shared navigation list inset and row lock', () => {
	const rules = flagged('--thematiq-nav-locked')
	const find = (suffix) => rules.find((r) => r.selector.endsWith(suffix))

	it('insets the list from --thematiq-nav-list-inset behind the flag', () => {
		const list = find(':is(.app-navigation__list, .app-navigation-list)')
		expect(list).toBeDefined()
		expect(list.decls['padding-inline']).toEqual({
			value: 'var(--thematiq-nav-list-inset)',
			important: true,
		})
	})

	it('locks row height and corner to the row tokens behind the flag', () => {
		const rows = find(':is(.app-navigation-entry, .app-navigation-entry-link)')
		expect(rows).toBeDefined()
		expect(rows.decls.height).toEqual({
			value: 'var(--thematiq-nav-row)',
			important: true,
		})
		expect(rows.decls['border-radius']).toEqual({
			value: 'var(--thematiq-nav-radius)',
			important: true,
		})
	})

	it('does not lift the rules with :root, so the folded rail keeps its own rows', () => {
		expect(rules).toHaveLength(2)
		for (const rule of rules) {
			expect(rule.selector.startsWith(':root')).toBe(false)
		}
	})

	it('has every set that sets the flag set the three tokens', () => {
		const dir = path.join(root, 'css/token-overrides')
		for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.css'))) {
			const css = read(`css/token-overrides/${file}`)
			if (!/--thematiq-nav-locked:\s*1/.test(css)) {
				continue
			}
			for (const token of [
				'--thematiq-nav-list-inset',
				'--thematiq-nav-row',
				'--thematiq-nav-radius',
			]) {
				expect(css, `${file} sets ${token}`).toMatch(new RegExp(token + ':'))
			}
		}
	})

	it('leaves conduction-new with the tokens only', () => {
		const cn = postcss.parse(read('css/token-overrides/conduction-new.css'))
		const moved = []
		cn.walkRules((rule) => {
			const s = rule.selector.replace(/\s+/g, ' ')
			if (
				s.endsWith(':is(.app-navigation__list, .app-navigation-list)')
				|| s.endsWith(
					':is(.app-navigation-entry, .app-navigation-entry-link)',
				)
			) {
				moved.push(s)
			}
		})
		expect(moved).toEqual([])
	})
})
