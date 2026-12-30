/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A solid selected navigation entry takes ink as its label colour from one
 * block behind `--thematiq-legacy-active-ink: 1` in the nldesign element sheet
 * (30 Dec 2026, upstreamed from vaartveld and wilgenboom, which both wrote it).
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const root = path.resolve(__dirname, '../..')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')

const SELECTORS = [
	':root #app-navigation li.active',
	':root #app-navigation .app-navigation-entry--legacy.active',
	':root #app-navigation-vue .app-navigation-entry--legacy.active',
	':root .app-navigation .app-navigation-entry--legacy.active',
]

const inkRules = (css) => {
	const found = []
	postcss.parse(css).walkRules((rule) => {
		rule.walkDecls('--color-primary-element-text', (d) =>
			found.push({ selectors: rule.selectors, value: d.value }),
		)
	})
	return found
}

describe('a solid selected entry takes ink behind a flag', () => {
	it('the element sheet holds the rule inside the flag block', () => {
		let params = null
		let rules = []
		postcss
			.parse(read('css/systems/nldesign/element-overrides.css'))
			.walkAtRules('container', (at) => {
				if (at.params.includes('--thematiq-legacy-active-ink')) {
					params = at.params
					rules = inkRules(at.toString())
				}
			})
		expect(params).toBe('style(--thematiq-legacy-active-ink: 1)')
		expect(rules).toEqual([{ selectors: SELECTORS, value: '#1a1a1a' }])
	})

	for (const set of ['vaartveld', 'wilgenboom']) {
		it(`${set} opts in and keeps no copy of the rule`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toContain('--thematiq-legacy-active-ink: 1;')
			expect(inkRules(css)).toEqual([])
		})
	}
})
