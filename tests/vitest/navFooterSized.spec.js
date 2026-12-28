/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The footer entries under the app navigation take one row height from a
 * token behind `--thematiq-nav-footer-sized: 1` (23 Dec 2026, upstreamed from
 * baarn and zuiddrecht). A set that opts in no longer repeats the rules.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')
const SHEET = read('css/systems/nldesign/element-overrides.css')

describe('navigation footer entries', () => {
	it('the shared sheet holds the rules behind the flag', () => {
		expect(SHEET).toContain('@container style(--thematiq-nav-footer-sized: 1)')
		expect(SHEET).toContain('var(--thematiq-nav-footer-row, 40px)')
	})

	it('the flag also draws the settings foldout as one of the entries', () => {
		const block = SHEET.replace(/\/\*[\s\S]*?\*\//g, '').match(
			/@container style\(--thematiq-nav-footer-sized: 1\) \{([\s\S]*?\n)\}/,
		)
		expect(block).not.toBeNull()
		expect(block[1]).toMatch(
			/\[data-testid='cn-nav-settings'\]\s*>\s*div\s*>\s*\.button-vue \{[^}]*height: var\(--thematiq-nav-footer-row, 40px\) !important;[^}]*padding: 0 10px !important;/,
		)
		expect(block[1]).toMatch(
			/\.button-vue__text \{[^}]*font-size: var\(--thematiq-nav-footer-font-size, 15px\);[^}]*font-weight: 400 !important;/,
		)
		expect(block[1]).toMatch(
			/\.cn-app-nav__footer-list--after-settings \{\s*margin-top: -18px;/,
		)
	})

	for (const set of ['baarn', 'zuiddrecht']) {
		it(`${set} keeps only its corner and icon on the settings foldout`, () => {
			const css = read(`css/token-overrides/${set}.css`).replace(
				/\/\*[\s\S]*?\*\//g,
				'',
			)
			const rules = css.match(/[^{}]*cn-nav-settings[^{}]*\{[^}]*\}/g) || []
			const moved = rules.filter((r) =>
				/(^|\s)(min-height|border|padding|color|font-size|font-weight|margin)\s*:/.test(
					r.split('{')[1],
				),
			)
			expect(moved).toEqual([])
			expect(css).not.toContain('.cn-app-nav__footer-list--after-settings')
		})

		it(`${set} opts in and keeps no footer-list rule of its own`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toContain('--thematiq-nav-footer-sized: 1')
			const rules =
				css
					.replace(/\/\*[\s\S]*?\*\//g, '')
					.match(/[^{}]*\.cn-app-nav__footer-list[^{}]*\{[^}]*\}/g) || []
			const own = rules.filter((r) =>
				/(^|\s)(height|min-height|line-height|font-size)\s*:/.test(
					r.split('{')[1],
				),
			)
			expect(own).toEqual([])
		})
	}
})
