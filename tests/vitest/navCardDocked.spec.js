/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The navigation card docks at the foot of the navigation behind
 * `--thematiq-nav-card-docked: 1` (28 Dec 2026, upstreamed from baarn and
 * zuiddrecht). A set that opts in no longer repeats the rule.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')
const SHEET = read('css/systems/nldesign/element-overrides.css')
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')

describe('navigation card docked', () => {
	it('the shared sheet docks the card behind the flag', () => {
		const block = stripComments(SHEET).match(
			/@container style\(--thematiq-nav-card-docked: 1\) \{([\s\S]*?\n)\}/,
		)
		expect(block).not.toBeNull()
		expect(block[1]).toContain('.cn-app-nav__card {')
		expect(block[1]).toMatch(/margin:\s*auto 0 0;/)
		expect(block[1]).toMatch(/padding:\s*16px;/)
	})

	it('no other rule in the shared sheet moves the card', () => {
		const outside = stripComments(SHEET).replace(
			/@container style\(--thematiq-nav-card-docked: 1\) \{[\s\S]*?\n\}/,
			'',
		)
		expect(outside).not.toMatch(/\.cn-app-nav__card\s*[{,]/)
	})

	for (const set of ['baarn', 'zuiddrecht']) {
		it(`${set} opts in and keeps no card rule of its own`, () => {
			const css = stripComments(read(`css/token-overrides/${set}.css`))
			expect(css).toContain('--thematiq-nav-card-docked: 1')
			expect(css).not.toMatch(/\.cn-app-nav__card\s*[{,]/)
		})
	}
})
