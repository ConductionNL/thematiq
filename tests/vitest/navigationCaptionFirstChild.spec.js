// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * The first caption of the navigation sits flush at the top: css/workplace-layout.css
 * sets its margin-top to 0 for every set on the light workplace layout. frankendesk,
 * kvk and rijkshuisstijl each repeated that rule in their token-overrides file; the
 * copies are gone, and no set adds one back.
 */
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const FIRST = '> .app-navigation-caption:first-child'

describe('the first navigation caption is flush in the shared layout', () => {
	it('the workplace layout zeroes the first caption under the navigation', () => {
		const layout = postcss.parse(read('css/workplace-layout.css'))
		let found = null
		layout.walkRules((rule) => {
			const selector = rule.selector.replace(/\s+/g, ' ')
			if (
				selector.includes(
					':is(.app-navigation__body, .app-navigation-list) ' + FIRST,
				)
				&& rule.parent.type === 'rule'
				&& rule.parent.selector.trim() === '& #app-navigation-vue'
			) {
				rule.walkDecls('margin-top', (decl) => {
					found = decl.value
				})
			}
		})
		expect(found).toBe('0')
	})

	it('the sets that repeated it are on the light workplace layout', () => {
		const sets = JSON.parse(read('token-sets.json'))
		const list = Array.isArray(sets) ? sets : (sets.sets ?? Object.values(sets))
		for (const id of ['frankendesk', 'kvk', 'rijkshuisstijl']) {
			const set = list.find((entry) => entry && entry.id === id)
			expect(set.layout.workplace_layout).toBe('light')
		}
	})

	for (const file of readdirSync(join(root, 'css', 'token-overrides'))
		.filter((name) => name.endsWith('.css'))
		.sort()) {
		it(`${file} does not repeat the first caption's margin`, () => {
			const css = read(`css/token-overrides/${file}`).replace(/\s+/g, ' ')
			expect(css).not.toContain(
				':is(.app-navigation__body, .app-navigation-list) ' + FIRST,
			)
		})
	}
})
