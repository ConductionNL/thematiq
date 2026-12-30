/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Regular-weight entry links, square row wrappers and rows 2px apart come from
 * one block behind `--thematiq-nav-entry-plain: 1` in the flat-entries sheet
 * (30 Dec 2026, upstreamed from frankendesk and rijkshuisstijl). A set that
 * opts in no longer repeats the rules.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const SHEET = strip(read('css/navigation-entry-flat.css'))

const WRAPPER =
	/\.app-navigation-entry-wrapper\s*\{\s*border-radius: 0 !important;\s*\}/
const LINK = /\.app-navigation-entry-link\s*\{\s*font-weight: 400;\s*\}/
const GAP =
	/\.app-navigation-entry-wrapper\s*\+\s*\.app-navigation-entry-wrapper\s*\{\s*margin-top: 2px;\s*\}/

describe('plain navigation entries', () => {
	const block = SHEET.match(
		/@container style\(--thematiq-nav-entry-plain: 1\) \{([\s\S]*?\n)\}/,
	)

	it('the flat-entries sheet holds the three rules behind the flag', () => {
		expect(block).not.toBeNull()
		expect(block[1]).toMatch(LINK)
		expect(block[1]).toMatch(WRAPPER)
		expect(block[1]).toMatch(GAP)
	})

	it('the rules keep the :root lift over the layout rows', () => {
		const selectors = block[1].match(/:root[^{]*\{/g) || []
		expect(selectors).toHaveLength(3)
	})

	for (const set of ['frankendesk', 'rijkshuisstijl']) {
		it(`${set} opts in and keeps no copy of the rules`, () => {
			const css = strip(read(`css/token-overrides/${set}.css`))
			expect(css).toContain('--thematiq-nav-entry-plain: 1')
			expect(css).not.toMatch(LINK)
			expect(css).not.toMatch(WRAPPER)
			expect(css).not.toMatch(GAP)
		})
	}
})
