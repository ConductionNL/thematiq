// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * kvk and zuidwaard each let the workplace bar's brand block end at its
 * caption in their own token-overrides file. That is one shared rule now,
 * behind `--thematiq-brand-hugs-caption: 1` in css/component-scopes.css; the
 * two sets set the flag and no longer draw the block's width themselves.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const BRAND = ':root body:not(#body-login) #header a.thematiq-brand'

/** The declarations of the brand rule inside the flag's container query. */
function sharedBrand(css) {
	const decls = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-brand-hugs-caption: 1')) {
			return
		}
		at.walkRules((rule) => {
			if (norm(rule.selector) === BRAND) {
				rule.walkDecls((decl) => {
					decls[decl.prop] = norm(decl.value)
				})
			}
		})
	})
	return decls
}

describe('the brand block ending at its caption is shared', () => {
	it('component-scopes.css drops the floor and lets the block size itself', () => {
		expect(sharedBrand(read('css/component-scopes.css'))).toEqual({
			'--cn-board-brand-width': '0px',
			width: 'auto',
		})
	})

	it('the generator tail carries the same rule', () => {
		expect(
			sharedBrand(read('scripts/mapping/component-scopes-tail.css')),
		).toEqual(sharedBrand(read('css/component-scopes.css')))
	})

	for (const set of ['kvk', 'zuidwaard']) {
		it(`${set} turns it on and no longer sets the brand width itself`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-brand-hugs-caption:\s*1;/)
			postcss.parse(css).walkRules((rule) => {
				if (norm(rule.selector) === BRAND) {
					rule.walkDecls((decl) => {
						expect(decl.prop).not.toBe('--cn-board-brand-width')
						expect(decl.prop).not.toBe('width')
					})
				}
			})
		})
	}
})
