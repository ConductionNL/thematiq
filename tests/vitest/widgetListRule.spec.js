// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * frankendesk and kvk each inset a list card's body 20px by margin under a
 * 1px rule, in their own token-overrides file. That is one shared rule now,
 * behind `--thematiq-widget-list-rule: 1` in css/component-scopes.css; both
 * sets set the flag and their rule colour.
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
	':is(#content, #content-vue) .cn-widget-wrapper:not(.cn-widget-wrapper--chromeless, .cn-widget-wrapper--borderless, .cn-widget-wrapper--flush) > .cn-widget-wrapper__content:not(:has(> .cn-table-container, > .cn-widget-object-table, .cn-chart-widget, thead:not(.cn-data-table__hidden-head) th))'

/** The declarations of the body rule inside the flag's container query. */
function sharedBody(css) {
	const decls = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-widget-list-rule: 1')) {
			return
		}
		at.walkRules((rule) => {
			if (norm(rule.selector) === BODY) {
				rule.walkDecls((decl) => {
					decls[decl.prop] = norm(decl.value)
				})
			}
		})
	})
	return decls
}

describe('the list card body rule is shared', () => {
	it('component-scopes.css insets the body by margin under the rule colour', () => {
		expect(sharedBody(read('css/component-scopes.css'))).toEqual({
			'margin-inline': 'var(--thematiq-widget-list-inset, 20px)',
			'padding-inline': '0',
			'border-top':
				'var(--cn-widget-body-rule-width, 1px) solid var(--thematiq-widget-list-rule-color, var(--color-border))',
		})
	})

	it('the generator tail carries the same rule', () => {
		expect(
			sharedBody(read('scripts/mapping/component-scopes-tail.css')),
		).toEqual(sharedBody(read('css/component-scopes.css')))
	})

	for (const [set, colour] of [
		['frankendesk', '--frankendesk-workplace-hover'],
		['kvk', '--kvk-basis-color-default-bg-subtle'],
	]) {
		it(`${set} turns it on with its own colour and no longer draws the body rule itself`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-widget-list-rule:\s*1;/)
			expect(css).toContain(
				`--thematiq-widget-list-rule-color: var(${colour});`,
			)
			postcss.parse(css).walkRules((rule) => {
				expect(norm(rule.selector)).not.toBe(BODY)
			})
		})
	}
})
