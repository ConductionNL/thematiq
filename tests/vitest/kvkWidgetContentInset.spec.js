/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The kvk set insets a padded widget body as its boards do: 20px of body padding
 * plus the list row's 2px indent puts the text 22px in from the card's sides,
 * and the body ends 12px above the foot. Chromeless, borderless, flush and table
 * bodies keep none. The rule is shared (css/component-scopes.css, behind
 * `--thematiq-widget-body-padded: 1`); kvk turns it on and sets the 20px inset
 * as `--thematiq-widget-body-pad-inline`, so the values below are the shared
 * rule's declarations resolved against kvk's own tokens.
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

/** A custom property's value in a set's overrides, or undefined. */
const tokenOf = (css, prop) => {
	let value
	postcss.parse(css).walkDecls(prop, (decl) => {
		value = decl.value.trim()
	})
	return value
}

/** The shared rule with each `var(--token, fallback)` resolved for one set. */
const resolvedFor = (set) => {
	const shared = insetRule(read('css/component-scopes.css'))
	const css = read(`css/token-overrides/${set}.css`)
	if (shared === null || tokenOf(css, '--thematiq-widget-body-padded') !== '1') {
		return null
	}
	const decls = {}
	for (const [prop, value] of Object.entries(shared.decls)) {
		decls[prop] = value.replace(
			/var\((--[\w-]+),\s*([^)]+)\)/g,
			(_, token, fallback) => tokenOf(css, token) ?? fallback.trim(),
		)
	}
	return { selector: shared.selector, decls }
}

describe('kvk widget content inset', () => {
	const rule = resolvedFor('kvk')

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

	it('leaves other sets unchanged: a set without the flag gets no inset', () => {
		expect(insetRule(read('css/token-overrides/zuiddrecht.css'))).toBeNull()
		expect(resolvedFor('zuiddrecht')).toBeNull()
	})
})
