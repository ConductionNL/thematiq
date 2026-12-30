/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The written create button's label ink, surface ink and 420px cap come from
 * one block behind `--thematiq-quick-add-written-ink: 1` in the nldesign
 * element sheet (30 Dec 2026, upstreamed from rijkshuisstijl and zuidwaard).
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const root = path.resolve(__dirname, '../..')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')

const flat = (s) => s.replace(/\s+/g, ' ').trim()

const writtenRules = (css) => {
	const found = []
	postcss.parse(css).walkRules((rule) => {
		if (flat(rule.selector).includes('.thematiq-quick-add--labelled')) {
			rule.walkDecls((d) => found.push(`${d.prop}: ${d.value}`))
		}
	})
	return found
}

describe('the written create button ink behind a flag', () => {
	it('the element sheet holds the label ink and the cap inside the flag block', () => {
		let params = null
		let inside = []
		postcss
			.parse(read('css/systems/nldesign/element-overrides.css'))
			.walkAtRules('container', (at) => {
				if (at.params.includes('--thematiq-quick-add-written-ink')) {
					params = at.params
					inside = writtenRules(at.toString())
				}
			})
		expect(params).toBe('style(--thematiq-quick-add-written-ink: 1)')
		expect(inside).toEqual([
			'color: var(--nldesign-color-primary-text)',
			'--nldesign-color-on-surface: var(--nldesign-color-primary-text)',
			'max-width: 420px',
			'margin-inline-start: 0',
		])
	})

	for (const set of ['rijkshuisstijl', 'zuidwaard']) {
		it(`${set} opts in and keeps no copy of the cap or the label rule`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toContain('--thematiq-quick-add-written-ink: 1;')
			expect(css).not.toContain('max-width: 420px')
			expect(css).not.toMatch(
				/quick-add__button\s*:is\(\.button-vue__text, span\)/,
			)
		})
	}
})
