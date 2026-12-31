// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * frankendesk and kvk each drew a list card's body (inset by margin under a
 * rule) in their own token-overrides file, with the same selector. That is one
 * shared rule now, behind `--thematiq-widget-list-ruled: 1` in
 * css/component-scopes.css; the two sets set the flag and name the rule's
 * colour, and no longer draw the body themselves.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'
import { sharedListBody, sharedListRule } from './helpers/sharedListBody.js'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) =>
	text.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim()

describe('the ruled list-card body is shared', () => {
	it('component-scopes.css draws it from tokens with the boards defaults', () => {
		expect(sharedListRule(read('css/component-scopes.css')).decls).toEqual({
			'margin-inline': 'var(--thematiq-widget-list-inset, 20px)',
			'padding-inline': '0',
			'border-top':
				'var(--cn-widget-body-rule-width, 1px) solid var(--thematiq-widget-list-rule-color, var(--color-border))',
		})
	})

	it('the generator tail carries the same rule', () => {
		expect(
			sharedListRule(read('scripts/mapping/component-scopes-tail.css')),
		).toEqual(sharedListRule(read('css/component-scopes.css')))
	})

	for (const [set, colour] of [
		['frankendesk', 'var(--frankendesk-workplace-hover)'],
		['kvk', 'var(--kvk-basis-color-default-bg-subtle)'],
	]) {
		it(`${set} turns it on, names its colour and no longer draws the body itself`, () => {
			expect(sharedListBody(set).decls['border-top']).toBe(
				`var(--cn-widget-body-rule-width, 1px) solid ${colour}`,
			)
			const selector = sharedListRule(
				read('css/component-scopes.css'),
			).selector
			postcss
				.parse(read(`css/token-overrides/${set}.css`))
				.walkRules((rule) => {
					expect(
						norm(rule.selector).endsWith(
							selector.replace(/^:is\(#content, #content-vue\) /, ''),
						),
					).toBe(false)
				})
		})
	}

	it('a set without the flag gets nothing', () => {
		expect(sharedListBody('zuiddrecht')).toBeNull()
	})
})
