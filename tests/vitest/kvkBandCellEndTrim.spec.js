/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The kvk greeting band starts at the header bar's bottom edge (rise 11px)
 * and ends launchpad's --lp-cell-end-trim before its grid cell, so it need
 * not be whole grid rows (kvk/LpStart: 263.6px). Only the kvk set reads it.
 *
 * @spec openspec/changes/kvk-band-cell-end-trim/specs/kvk-greeting-band/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const declsFor = (css, test) => {
	const out = {}
	postcss.parse(css).walkRules((rule) => {
		if (test(rule.selector)) {
			rule.walkDecls((d) => {
				out[d.prop] = d.value
			})
		}
	})
	return out
}

const BAND =
	'.grid-stack-item:has(.cn-header-widget--with-figures, .lp-title-widget__figures)'

describe('kvk band cell end trim', () => {
	const kvk = read('css/token-overrides/kvk.css')

	it('rises 11px and ends the trim before the cell', () => {
		expect(declsFor(kvk, (s) => s.endsWith(BAND))['--kvk-band-rise']).toBe(
			'11px',
		)
		const content = declsFor(kvk, (s) =>
			s.endsWith(`${BAND} > .grid-stack-item-content`),
		)
		expect(content.inset).toBe(
			'calc(-1 * var(--kvk-band-rise)) calc(-1 * var(--kvk-band-bleed)) var(--lp-cell-end-trim, 0)',
		)
		expect(content.padding).toMatch(/^var\(--kvk-band-rise\) /)
	})

	it('leaves the other sets alone', () => {
		for (const file of fs.readdirSync(
			path.resolve(__dirname, '../../css/token-overrides'),
		)) {
			if (file !== 'kvk.css' && file.endsWith('.css')) {
				expect(read(`css/token-overrides/${file}`)).not.toContain(
					'--lp-cell-end-trim',
				)
			}
		}
	})
})
