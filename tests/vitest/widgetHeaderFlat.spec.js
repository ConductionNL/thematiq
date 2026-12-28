// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * frankendesk, kvk and rijkshuisstijl each drew a widget's title row on the card
 * without a fill, inset 20px 22px 8px (frankendesk 18px 20px 8px). That is one
 * shared rule now, behind `--thematiq-widget-header-flat: 1` in
 * css/component-scopes.css; each set sets the flag and, where it differs, the
 * inset tokens.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const HEADER =
	':is(#content, #content-vue) .cn-widget-wrapper > .cn-widget-wrapper__header'

/** The declarations of the header rule inside the flag's container query. */
function sharedHeader(css) {
	const decls = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-widget-header-flat: 1')) {
			return
		}
		at.walkRules((rule) => {
			if (rule.selector.replace(/\s+/g, ' ').trim() === HEADER) {
				rule.walkDecls((decl) => {
					decls[decl.prop] = decl.value
						.replace(/\s+/g, ' ')
						.replace(/\( /g, '(')
						.replace(/ \)/g, ')')
				})
			}
		})
	})
	return decls
}

describe('the flat widget header is shared', () => {
	it('component-scopes.css draws it from the inset tokens and the placement variables', () => {
		const decls = sharedHeader(read('css/component-scopes.css'))
		expect(decls.background).toBe('transparent')
		expect(decls.padding).toContain('--cn-widget-header-pad-top')
		expect(decls.padding).toContain(
			'var(--thematiq-widget-header-pad-top, 20px)',
		)
		expect(decls.padding).toContain(
			'var(--thematiq-widget-header-pad-inline, 22px)',
		)
		expect(decls.padding).toContain('--cn-widget-header-gap')
		expect(decls.padding).toContain(
			'var(--thematiq-widget-header-pad-bottom, 8px)',
		)
	})

	it('the generator tail carries the same rule', () => {
		expect(
			sharedHeader(read('scripts/mapping/component-scopes-tail.css')),
		).toEqual(sharedHeader(read('css/component-scopes.css')))
	})

	for (const set of ['frankendesk', 'kvk', 'rijkshuisstijl']) {
		it(`${set} turns it on and no longer fills or pads the header itself`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-widget-header-flat:\s*1;/)
			postcss.parse(css).walkRules((rule) => {
				if (rule.selector.replace(/\s+/g, ' ').trim().endsWith(HEADER)) {
					rule.walkDecls((decl) => {
						expect(decl.prop).not.toBe('padding')
					})
				}
			})
		})
	}
})
