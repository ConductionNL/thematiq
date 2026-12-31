/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The kvk set insets a padded widget body as its boards do: 20px of body padding
 * plus the list row's 2px indent puts the text 22px in from the card's sides,
 * and the body ends 12px above the foot. Chromeless, borderless, flush and table
 * bodies keep none, and only the kvk overrides carry the rule.
 *
 * @spec openspec/specs/kvk-widget-content-inset/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../..', file), 'utf8')

/** The rule that pads a widget body, with its declarations. */
const insetRule = (css) => {
	let found = null
	postcss.parse(css).walkRules((rule) => {
		const selector = rule.selector.replace(/\s+/g, ' ')
		if (
			selector.includes('> .cn-widget-wrapper__content:not(')
			&& selector.includes('.cn-widget-wrapper--flush')
			&& rule.some(
				(n) =>
					n.type === 'decl'
					&& n.prop === 'padding-inline'
					&& n.value !== '0',
			)
		) {
			found = {
				selector,
				decls: Object.fromEntries(
					rule.nodes
						.filter((n) => n.type === 'decl')
						.map((d) => [d.prop, d.value]),
				),
			}
		}
	})
	return found
}

describe('kvk widget content inset', () => {
	const rule = insetRule(read('css/token-overrides/kvk.css'))

	it('has one rule that pads the widget body', () => {
		expect(rule).not.toBeNull()
	})

	it('pads 20px in from the sides, so list text starts 22px inside the card', () => {
		expect(rule.decls['padding-inline']).toBe('20px')
	})

	it('ends the body 12px above the card foot', () => {
		expect(rule.decls['padding-block-end']).toBe('12px')
	})

	it.each(['chromeless', 'borderless', 'flush'])(
		'leaves a %s widget unpadded',
		(kind) => {
			expect(rule.selector).toContain(`.cn-widget-wrapper--${kind}`)
		},
	)

	it('leaves a table or object-table body unpadded', () => {
		expect(rule.selector).toContain(
			':has(> .cn-table-container, > .cn-widget-object-table)',
		)
	})

	it('leaves other sets unchanged: the rule is in the kvk overrides only', () => {
		expect(insetRule(read('css/token-overrides/zuiddrecht.css'))).toBeNull()
	})
})
