// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * baarn and zuiddrecht each reset the navigation group caption to a plain
 * 16px line with no box of its own, in their own token-overrides file. That
 * is one shared rule now, behind `--thematiq-nav-caption-block: 1` in
 * css/component-scopes.css; both sets set the flag and keep only what is
 * their own (baarn's face, zuiddrecht's ellipsis).
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) =>
	text.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim()
const CAPTION =
	':is(#content, #content-vue) #app-navigation-vue .app-navigation-caption__name'
const BOX = ['display', 'height', 'min-height', 'margin', 'padding', 'line-height']

/** The declarations of the caption rule inside the flag's container query. */
function sharedCaption(css) {
	const decls = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-nav-caption-block: 1')) {
			return
		}
		at.walkRules((rule) => {
			if (norm(rule.selector) === CAPTION) {
				rule.walkDecls((decl) => {
					decls[decl.prop] = decl.important
						? `${norm(decl.value)} !important`
						: norm(decl.value)
				})
			}
		})
	})
	return decls
}

describe('the caption box is shared', () => {
	it('component-scopes.css makes the caption a plain 16px line', () => {
		expect(sharedCaption(read('css/component-scopes.css'))).toEqual({
			display: 'block !important',
			height: 'auto !important',
			'min-height': '0 !important',
			margin: '0 !important',
			padding: '0 !important',
			'line-height': '16px !important',
		})
	})

	it('the generator tail carries the same rule', () => {
		expect(
			sharedCaption(read('scripts/mapping/component-scopes-tail.css')),
		).toEqual(sharedCaption(read('css/component-scopes.css')))
	})

	for (const set of ['baarn', 'zuiddrecht']) {
		it(`${set} turns it on and no longer sets the caption box itself`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-nav-caption-block:\s*1;/)
			postcss.parse(css).walkRules((rule) => {
				const selectors = rule.selector.split(',').map(norm)
				if (
					selectors.some((s) =>
						s.endsWith('.app-navigation-caption__name'),
					)
				) {
					rule.walkDecls((decl) => {
						expect(BOX).not.toContain(decl.prop)
					})
				}
			})
		})
	}
})
