/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Square cards in the zuiddrecht set reach the board look too: nextcloud-vue
 * declares --cn-board-card-radius (12px) on `.cn-look-board`, below the set's
 * body block, so the set redeclares it there (launchpad's notice card on
 * LpToday stayed 12px). Pills keep their round radius: launchpad's
 * announcement category chip is round as board LpToday draws it.
 *
 * @spec openspec/specs/zuiddrecht-token-set/spec.md
 * @spec openspec/specs/zuiddrecht-token-set/spec.md#scenario-a-card-in-the-board-look
 * @spec openspec/specs/zuiddrecht-token-set/spec.md#scenario-pills-stay-round
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const css = fs.readFileSync(
	path.resolve(__dirname, '../../css/token-overrides/zuiddrecht.css'),
	'utf8',
)

const shared = fs.readFileSync(
	path.resolve(__dirname, '../../css/surface-corners-square.css'),
	'utf8',
)

const declsFor = (match, prop, source = css) => {
	const values = []
	postcss.parse(source).walkRules((rule) => {
		if (match(rule.selector)) {
			rule.walkDecls(prop, (d) => values.push(d.value))
		}
	})
	return values
}

describe('zuiddrecht square board cards', () => {
	it('opts in to the shared board look rule instead of repeating it', () => {
		expect(
			declsFor((s) => s.trim() === 'body', '--thematiq-board-card-square'),
		).toEqual(['1'])
		expect(
			declsFor((s) => s.includes('.cn-look-board'), '--cn-board-card-radius'),
		).toEqual([])
		expect(
			declsFor(
				(s) => s.includes('.cn-look-board'),
				'--cn-board-card-radius',
				shared,
			),
		).toEqual(['0px'])
	})

	it('keeps the body block square as well, from the shared square sheet', () => {
		expect(
			declsFor((s) => s.trim() === 'body', '--cn-board-card-radius', shared),
		).toEqual(['0px'])
	})

	it('keeps the announcement category a round pill', () => {
		expect(
			declsFor(
				(s) => s.includes('.announcement-card__category'),
				'border-radius',
			),
		).toEqual(['999px'])
	})
})
