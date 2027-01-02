// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * The four flat-entry sets (navigation_entry_style = flat) each told an entry's
 * label to take its weight from its link. That rule now lives once in
 * css/navigation-entry-flat.css, at the specificity the strongest copy had, so
 * it still outranks the workplace layout's default label weight. A set keeps
 * only what is its own (size, line height, colour).
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const NAME =
	':root :is(#content, #content-vue) #app-navigation-vue .app-navigation-entry__name'
const FLAT_SETS = ['baarn', 'frankendesk', 'rijkshuisstijl', 'zuiddrecht']

/** Every style rule of a sheet: its normalised selector and its declarations. */
function rules(css) {
	const found = []
	postcss.parse(css).walkRules((rule) => {
		const decls = {}
		rule.walkDecls((decl) => {
			decls[decl.prop] = decl.important
				? `${decl.value} !important`
				: decl.value
		})
		found.push({
			selector: rule.selector.replace(/\s+/g, ' ').trim(),
			decls,
			topLevel: rule.parent.type === 'root',
		})
	})
	return found
}

describe('the flat entry label weight is shared', () => {
	it('the flat sheet gives the label its link weight once', () => {
		const shared = rules(read('css/navigation-entry-flat.css')).filter(
			(rule) => rule.selector === NAME && rule.topLevel,
		)
		expect(shared).toHaveLength(1)
		expect(shared[0].decls['font-weight']).toBe('inherit')
	})

	it('the flat-entry sets declare those sets', () => {
		const sets = JSON.parse(read('token-sets.json'))
		const list = Array.isArray(sets) ? sets : (sets.sets ?? Object.values(sets))
		const flat = list
			.filter(
				(set) =>
					set
					&& set.layout
					&& set.layout.navigation_entry_style === 'flat',
			)
			.map((set) => set.id)
			.sort()
		expect(flat).toEqual(FLAT_SETS)
	})

	for (const set of FLAT_SETS) {
		it(`${set}.css no longer sets the bare label weight itself`, () => {
			const own = rules(read(`css/token-overrides/${set}.css`)).filter(
				(rule) =>
					rule.selector.endsWith(
						'#app-navigation-vue .app-navigation-entry__name',
					),
			)
			for (const rule of own) {
				expect(rule.decls['font-weight']).toBeUndefined()
			}
		})
	}
})
