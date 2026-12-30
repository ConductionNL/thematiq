// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * kvk and rijkshuisstijl each drew a board record page's head as a square
 * card on the main background, in their own token-overrides file. That is one
 * shared rule now, behind `--thematiq-detail-header-card: 1` in
 * css/component-scopes.css; both sets set the flag and keep only their own
 * border, top line and padding.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const HEAD =
	':is(#content, #content-vue) .cn-look-board .cn-detail-page__header--board'

/** The declarations of the head rule inside the flag's container query. */
function sharedHead(css) {
	const decls = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-detail-header-card: 1')) {
			return
		}
		at.walkRules((rule) => {
			if (norm(rule.selector) === HEAD) {
				rule.walkDecls((decl) => {
					decls[decl.prop] = norm(decl.value)
				})
			}
		})
	})
	return decls
}

describe('the board record head card is shared', () => {
	it('component-scopes.css draws a square head on the main background', () => {
		expect(sharedHead(read('css/component-scopes.css'))).toEqual({
			'box-sizing': 'border-box',
			'border-radius': '0',
			'background-color': 'var(--color-main-background)',
		})
	})

	it('the generator tail carries the same rule', () => {
		expect(
			sharedHead(read('scripts/mapping/component-scopes-tail.css')),
		).toEqual(sharedHead(read('css/component-scopes.css')))
	})

	for (const set of ['kvk', 'rijkshuisstijl']) {
		it(`${set} turns it on and keeps only its own border and padding`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-detail-header-card:\s*1;/)
			let found = false
			postcss.parse(css).walkRules((rule) => {
				if (norm(rule.selector).endsWith(HEAD)) {
					found = true
					rule.walkDecls((decl) => {
						expect([
							'box-sizing',
							'border-radius',
							'background',
							'background-color',
						]).not.toContain(decl.prop)
					})
				}
			})
			expect(found).toBe(true)
		})
	}
})
