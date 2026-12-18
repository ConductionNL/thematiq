/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A strip card on the kvk set (board kvk/LpStart "Team registratie Utrecht"):
 * a single-row widget card's body closes nothing at its foot and takes no list
 * inset, and its rule outranks the list rules that would.
 *
 * @spec openspec/specs/kvk-widget-cards/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const kvk = fs.readFileSync(
	path.resolve(__dirname, '../../css/token-overrides/kvk.css'),
	'utf8',
)

const rules = []
postcss.parse(kvk).walkRules((rule) => {
	rules.push(rule)
})

const strip = rules.find(
	(r) =>
		r.selector.includes('.cn-widget-wrapper--single-row')
		&& r.selector.includes('__content'),
)

describe('kvk strip card', () => {
	it('has a single-row body rule', () => {
		expect(strip).toBeDefined()
	})

	it('closes nothing at the foot and takes no list inset', () => {
		const decls = {}
		strip.walkDecls((d) => {
			decls[d.prop] = d.value
		})
		expect(decls['padding-block-end']).toBe('0')
		expect(decls['margin-inline']).toBe('0')
	})

	it('outranks the list body rules, whose :not(:has()) lists count', () => {
		// Three content classes plus the two wrapper classes beat the list rules'
		// wrapper class, its :not() and the :has() list (at most class + element).
		expect(strip.selector.match(/\.cn-widget-wrapper__content/g)).toHaveLength(3)
		expect(strip.selector).toMatch(
			/\.cn-widget-wrapper\.cn-widget-wrapper--single-row/,
		)
	})
})
