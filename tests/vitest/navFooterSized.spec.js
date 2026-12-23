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

	for (const set of ['baarn', 'zuiddrecht']) {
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
