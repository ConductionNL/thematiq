// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * kvk and rijkshuisstijl each padded a widget card's body in their own
 * token-overrides file, with the same selector. That is one shared rule now,
 * behind `--thematiq-widget-body-padded: 1` in css/component-scopes.css; the
 * two sets set the flag (kvk also its 20px inset) and no longer pad the body
 * themselves.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) =>
	text.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim()
const BODY =
	'.cn-widget-wrapper:not(.cn-widget-wrapper--chromeless, .cn-widget-wrapper--borderless, .cn-widget-wrapper--flush) > .cn-widget-wrapper__content:not(:has(> .cn-table-container, > .cn-widget-object-table))'

/** The declarations of the body rule inside the flag's container query. */
function sharedBody(css) {
	const decls = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-widget-body-padded: 1')) {
			return
		}
		at.walkRules((rule) => {
			if (norm(rule.selector) === `:is(#content, #content-vue) ${BODY}`) {
				rule.walkDecls((decl) => {
					decls[decl.prop] = norm(decl.value)
				})
			}
		})
	})
	return decls
}

/** The value a set gives a custom property on its own sheet, or undefined. */
function tokenOf(css, prop) {
	let value
	postcss.parse(css).walkDecls(prop, (decl) => {
		value = norm(decl.value)
	})
	return value
}

describe('the padded widget body is shared', () => {
	it('component-scopes.css pads the body from two tokens with the boards defaults', () => {
		expect(sharedBody(read('css/component-scopes.css'))).toEqual({
			'padding-inline': 'var(--thematiq-widget-body-pad-inline, 22px)',
			'padding-block-end': 'var(--thematiq-widget-body-pad-end, 12px)',
		})
	})

	it('the generator tail carries the same rule', () => {
		expect(
			sharedBody(read('scripts/mapping/component-scopes-tail.css')),
		).toEqual(sharedBody(read('css/component-scopes.css')))
	})

	for (const set of ['kvk', 'rijkshuisstijl']) {
		it(`${set} turns it on and no longer pads the body with the shared selector itself`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(tokenOf(css, '--thematiq-widget-body-padded')).toBe('1')
			postcss.parse(css).walkRules((rule) => {
				expect(norm(rule.selector).endsWith(BODY)).toBe(false)
			})
		})
	}

	it('kvk keeps its 20px inset as a token and rijkshuisstijl the 22px default', () => {
		expect(
			tokenOf(
				read('css/token-overrides/kvk.css'),
				'--thematiq-widget-body-pad-inline',
			),
		).toBe('20px')
		expect(
			tokenOf(
				read('css/token-overrides/rijkshuisstijl.css'),
				'--thematiq-widget-body-pad-inline',
			),
		).toBeUndefined()
	})
})
