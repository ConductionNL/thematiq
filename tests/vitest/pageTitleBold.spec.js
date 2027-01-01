// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * frankendesk and rijkshuisstijl each wrote the page title's bold weight in
 * their own token-overrides file. That is one shared rule now, behind
 * `--thematiq-page-title-bold: 1` in css/component-scopes.css; both sets set
 * the flag and keep only their own colour, size and spacing.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const TITLE =
	':is(#content, #content-vue) .cn-page-header .cn-page-header__title'

/** The declarations of the title rule inside the flag's container query. */
function sharedTitle(css) {
	const decls = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-page-title-bold: 1')) {
			return
		}
		at.walkRules((rule) => {
			if (norm(rule.selector) === TITLE) {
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

describe('the bold page title is shared', () => {
	it('component-scopes.css sets the title weight', () => {
		expect(sharedTitle(read('css/component-scopes.css'))).toEqual({
			'font-weight': '700 !important',
		})
	})

	it('the generator tail carries the same rule', () => {
		expect(
			sharedTitle(read('scripts/mapping/component-scopes-tail.css')),
		).toEqual(sharedTitle(read('css/component-scopes.css')))
	})

	for (const set of ['frankendesk', 'rijkshuisstijl']) {
		it(`${set} turns it on and keeps no title weight of its own`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-page-title-bold:\s*1;/)
			postcss.parse(css).walkRules((rule) => {
				if (norm(rule.selector).endsWith(TITLE)) {
					rule.walkDecls((decl) => {
						expect(decl.prop).not.toBe('font-weight')
					})
				}
			})
		})
	}
})
