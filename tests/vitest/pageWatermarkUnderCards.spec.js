/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * css/page-watermark.css draws the mark behind the content panel's children:
 * the panel is its own stacking context and the mark is a negative z-index
 * child, so a card with a background of its own paints over it and the mark
 * shows only on the panel's ground.
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-page-watermark-sits-behind-the-content
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const SHEET = path.resolve(__dirname, '../../css/page-watermark.css')

/**
 * The declarations of the rules whose selector list contains `needle`, outside media queries.
 *
 * @param {string} needle A substring of the selector.
 * @return {Record<string, string>} The last value of each property.
 */
function declsOfRulesWith(needle) {
	const decls = {}
	postcss.parse(fs.readFileSync(SHEET, 'utf8')).walkRules((rule) => {
		if (rule.parent?.type === 'atrule') {
			return
		}
		if (!rule.selector.replace(/\s+/g, ' ').includes(needle)) {
			return
		}
		rule.walkDecls((d) => {
			decls[d.prop] = d.value.replace(/\s+/g, ' ')
		})
	})
	return decls
}

describe('the page watermark sits behind the content', () => {
	it('makes the content panel its own stacking context', () => {
		const panel = declsOfRulesWith('#app-content-vue')
		expect(panel.isolation).toBe('isolate')
	})

	it('draws the mark fixed, under every child of the panel and out of the pointer path', () => {
		const mark = declsOfRulesWith('#app-content-vue::before')
		expect(mark.position).toBe('fixed')
		expect(mark['z-index']).toBe('-1')
		expect(mark['pointer-events']).toBe('none')
	})

	it('gives the mark no background colour, so it cannot cover a card or the panel', () => {
		const mark = declsOfRulesWith('#app-content-vue::before')
		expect(mark).not.toHaveProperty('background')
		expect(mark).not.toHaveProperty('background-color')
	})

	it('paints no mark over a card: nothing in the sheet gives a card a transparent background or a higher mark', () => {
		const css = fs.readFileSync(SHEET, 'utf8')
		expect(css).not.toMatch(/z-index:\s*(?!-1)[0-9]/)
		expect(css).not.toMatch(/background(-color)?:\s*transparent\s*!important/)
	})
})
