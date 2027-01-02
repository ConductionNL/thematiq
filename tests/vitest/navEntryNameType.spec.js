/**
 * SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * An entry's name is drawn at a token size on a token line height, from one
 * block behind `--thematiq-nav-entry-name-type: 1` in the flat-entries sheet
 * (2 Jan 2027, upstreamed from frankendesk and rijkshuisstijl). A set that opts
 * in sets the flag and both tokens in :root and keeps no rule of its own.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const SHEET = strip(read('css/navigation-entry-flat.css'))

const OPTED_IN = {
	frankendesk: { size: '15px', line: '40px' },
	rijkshuisstijl: { size: '20px', line: '30px' },
}
const NOT_OPTED_IN = ['baarn', 'kvk', 'zuiddrecht', 'conduction-new']

describe('navigation entry name type by tokens', () => {
	const block = SHEET.match(
		/@container style\(--thematiq-nav-entry-name-type: 1\) \{([\s\S]*?\n)\}/,
	)

	it('the flat-entries sheet holds one rule behind the flag, with the :root lift', () => {
		expect(block).not.toBeNull()
		expect(block[1].match(/\{/g)).toHaveLength(1)
		expect(block[1]).toMatch(/^\s*:root\s+:is\(#content, #content-vue\)/)
		expect(block[1]).toMatch(/\.app-navigation-entry__name\s*\{/)
		expect(block[1]).toContain('padding: 0;')
		expect(block[1]).toContain(
			'font-size: var(--thematiq-nav-entry-name-font-size) !important;',
		)
		expect(block[1]).toContain(
			'line-height: var(--thematiq-nav-entry-name-line-height) !important;',
		)
	})

	for (const [set, want] of Object.entries(OPTED_IN)) {
		it(`${set} opts in with tokens and keeps no rule for the name`, () => {
			const css = strip(read(`css/token-overrides/${set}.css`))
			expect(css).toContain('--thematiq-nav-entry-name-type: 1;')
			expect(css).toContain(
				`--thematiq-nav-entry-name-font-size: ${want.size};`,
			)
			expect(css).toContain(
				`--thematiq-nav-entry-name-line-height: ${want.line};`,
			)
			expect(css).not.toMatch(
				/#app-navigation-vue \.app-navigation-entry__name\s*\{/,
			)
		})
	}

	for (const set of NOT_OPTED_IN) {
		it(`${set} does not set the flag`, () => {
			const css = strip(read(`css/token-overrides/${set}.css`))
			expect(css).not.toContain('--thematiq-nav-entry-name-type')
		})
	}
})
