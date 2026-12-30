// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * The flat settings entry's corners come from one shared rule in
 * css/navigation-entry-flat.css, driven by --thematiq-nav-settings-radius
 * (square by default). A set keeps only the token value, never its own copy of
 * the rule: zuiddrecht rounds the entry through the token, the others stay square.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const FLAT_SETS = ['baarn', 'frankendesk', 'rijkshuisstijl', 'zuiddrecht']
const SETTINGS = "[data-testid='cn-nav-settings']"

/** The border-radius declarations on a button directly under the settings foldout. */
function settingsButtonRadii(css) {
	const found = []
	postcss.parse(css).walkRules((rule) => {
		const selector = rule.selector.replace(/\s+/g, ' ')
		if (!selector.includes(SETTINGS) || !/> \.button-vue$/.test(selector)) {
			return
		}
		rule.walkDecls('border-radius', (decl) => found.push(decl.value))
	})
	return found
}

describe('the flat settings entry corners are shared', () => {
	it('the flat sheet draws them from the radius token, square by default', () => {
		expect(settingsButtonRadii(read('css/navigation-entry-flat.css'))).toEqual([
			'var(--thematiq-nav-settings-radius, 0)',
		])
	})

	it.each(FLAT_SETS)('%s keeps no copy of the corner rule', (set) => {
		expect(settingsButtonRadii(read(`css/token-overrides/${set}.css`))).toEqual(
			[],
		)
	})

	it('only zuiddrecht rounds the entry, through the token', () => {
		expect(read('css/tokens/zuiddrecht.css')).toMatch(
			/--thematiq-nav-settings-radius:\s*var\(--border-radius-element, 8px\);/,
		)
		for (const set of ['baarn', 'frankendesk', 'rijkshuisstijl']) {
			expect(read(`css/tokens/${set}.css`)).not.toMatch(
				/--thematiq-nav-settings-radius/,
			)
		}
	})
})
