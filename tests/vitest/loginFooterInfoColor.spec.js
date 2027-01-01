/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The login footer line's colour comes from the contrast layer
 * (css/rich-text-contrast.css), which loads for every set and outranks a set's
 * rule with a doubled id and !important. A set's colour on the line only
 * renders when its selector carries more ids than that; anything weaker is
 * dead code, so a set leaves it out (kvk's three-id rule is the live case).
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (f) => fs.readFileSync(path.resolve(__dirname, '../../', f), 'utf8')
const LINE = /footer\.guest-box p\.info(?![\w-])/
const SETS = fs
	.readdirSync(path.resolve(__dirname, '../../css/token-overrides'))
	.filter((f) => f.endsWith('.css'))
	.map((f) => f.replace(/\.css$/, ''))

/** The number of id selectors in a selector, attribute values left out. */
const ids = (selector) =>
	(selector.replace(/\[[^\]]*\]/g, '').match(/#[\w-]+/g) || []).length

/** Every selector that gives the footer line itself a colour, with its id count. */
const lineColors = (css) => {
	const out = []
	postcss.parse(css).walkDecls('color', (d) => {
		if (d.parent.type !== 'rule') {
			return
		}
		for (const raw of d.parent.selectors) {
			const selector = raw.replace(/\s+/g, ' ').trim()
			if (LINE.test(selector) && !/p\.info(?![\w-])\s*\S/.test(selector)) {
				out.push({ selector, ids: ids(selector), important: d.important })
			}
		}
	})
	return out
}

describe('login footer line colour', () => {
	it('the contrast layer paints the line with a doubled id and !important', () => {
		const contrast = lineColors(read('css/rich-text-contrast.css'))
		expect(contrast.length).toBeGreaterThan(0)
		for (const rule of contrast) {
			expect(rule.ids).toBe(2)
			expect(rule.important).toBe(true)
		}
	})

	it.each(SETS)(
		'%s gives the line no colour the contrast layer outranks',
		(set) => {
			for (const rule of lineColors(read(`css/token-overrides/${set}.css`))) {
				expect({
					selector: rule.selector,
					live: rule.ids > 2 && rule.important,
				}).toEqual({ selector: rule.selector, live: true })
			}
		},
	)

	it('kvk keeps its live three-id colour on the line', () => {
		expect(lineColors(read('css/token-overrides/kvk.css'))).toContainEqual(
			expect.objectContaining({ ids: 3, important: true }),
		)
	})
})
