/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The open app's label weight in the apps menu is one shared rule that reads
 * `--thematiq-app-menu-active-label-weight` (600 unless a set says otherwise;
 * 30 Dec 2026, upstreamed from frankendesk and kvk, which both wrote 500).
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const root = path.resolve(__dirname, '../..')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')

const activeLabelWeights = (css) => {
	const found = []
	postcss.parse(css).walkRules((rule) => {
		if (
			rule.selector.includes('a.app-item--active')
			&& rule.selector.trim().endsWith('.app-item__label')
		) {
			rule.walkDecls('font-weight', (d) => found.push(d.value))
		}
	})
	return found
}

describe('the open app label weight in the apps menu', () => {
	it('the shared menu sheet reads the token with the old 600 as default', () => {
		expect(activeLabelWeights(read('css/app-menu.css'))).toEqual([
			'var(--thematiq-app-menu-active-label-weight, 600)',
		])
	})

	for (const set of ['frankendesk', 'kvk']) {
		it(`${set} sets the token and keeps no copy of the rule`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toContain('--thematiq-app-menu-active-label-weight: 500;')
			expect(activeLabelWeights(css)).toEqual([])
		})
	}
})
