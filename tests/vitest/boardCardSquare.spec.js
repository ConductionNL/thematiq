/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The board look's square card radius, and the 12px of a board dialog and the
 * menu walkthrough card, come from one block behind
 * `--thematiq-board-card-square: 1` in the square-corners sheet (30 Dec 2026,
 * upstreamed from baarn and zuiddrecht). A set that opts in repeats no rule.
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const root = path.resolve(__dirname, '../..')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')

const gated = {}
postcss.parse(read('css/surface-corners-square.css')).walkAtRules((rule) => {
	if (rule.name === 'container') {
		gated.params = rule.params
		rule.walkRules((r) => {
			r.walkDecls('--cn-board-card-radius', (d) => {
				gated[r.selector] = d.value
			})
		})
	}
})

describe('square board cards behind a flag', () => {
	it('the square sheet holds the three radius rules behind the flag', () => {
		expect(gated.params).toBe('style(--thematiq-board-card-square: 1)')
		expect(gated['body .cn-look-board']).toBe('0px')
		expect(gated['body .cn-dialog-board']).toBe('12px')
		expect(gated['body .cn-walkthrough--board']).toBe('12px')
	})

	for (const set of ['baarn', 'zuiddrecht']) {
		it(`${set} opts in and keeps no copy of the rules`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toContain('--thematiq-board-card-square: 1')
			expect(css).not.toMatch(/body \.cn-look-board\s*\{/)
			expect(css).not.toMatch(/body \.cn-dialog-board\s*\{/)
			expect(css).not.toMatch(/body \.cn-walkthrough--board\s*\{/)
		})
	}
})
