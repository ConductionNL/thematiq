/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A pinned app's name takes its pin's colour from one block behind
 * `--thematiq-pin-name-inherit: 1` in the apps-menu sheet (30 Dec 2026,
 * upstreamed from conduction-new and officeeu, which both wrote the rule).
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const root = path.resolve(__dirname, '../..')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')

const nameInheritRules = (css) => {
	const found = []
	postcss.parse(css).walkRules((rule) => {
		if (rule.selector.trim().endsWith('.thematiq-app-pins__name')) {
			rule.walkDecls('color', (d) =>
				found.push(`${d.value}${d.important ? ' !important' : ''}`),
			)
		}
	})
	return found
}

describe('a pinned app name takes its pin colour behind a flag', () => {
	it('the apps-menu sheet holds the rule inside the flag block', () => {
		let params = null
		let inside = []
		postcss.parse(read('css/app-menu.css')).walkAtRules('container', (at) => {
			if (at.params.includes('--thematiq-pin-name-inherit')) {
				params = at.params
				at.walkRules((r) => {
					inside = inside.concat(nameInheritRules(r.toString()))
				})
			}
		})
		expect(params).toBe('style(--thematiq-pin-name-inherit: 1)')
		expect(inside).toEqual(['inherit !important'])
	})

	for (const set of ['conduction-new', 'officeeu']) {
		it(`${set} opts in and keeps no copy of the rule`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toContain('--thematiq-pin-name-inherit: 1;')
			expect(nameInheritRules(css)).not.toContain('inherit !important')
		})
	}
})
