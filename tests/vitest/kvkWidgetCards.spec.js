/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The kvk set draws a widget as the boards do (kvk/LpStart, kvk/LpTeamLead,
 * kvk/Dashboard): square, a 4px orange line on top, flat, a petrol title in
 * the heading face. Only the kvk overrides carry it, every colour a token, and
 * the Zuiddrecht overrides are untouched by it.
 *
 * @spec openspec/changes/kvk-widget-cards/specs/kvk-widget-cards/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const declsFor = (css, needle) => {
	const out = {}
	postcss.parse(css).walkRules((rule) => {
		if (rule.selector.includes(needle)) {
			rule.walkDecls((d) => {
				out[d.prop] = d.important ? `${d.value} !important` : d.value
			})
		}
	})
	return out
}

describe('kvk widget cards', () => {
	const kvk = read('css/token-overrides/kvk.css')
	const card = declsFor(
		kvk,
		'.cn-widget-wrapper:not(.cn-widget-wrapper--chromeless)',
	)

	it('draws a square flat card with a 4px highlight line on top', () => {
		expect(card['border-radius']).toBe('var(--cn-widget-radius, 0) !important')
		expect(card['border-top']).toBe(
			'var(--cn-widget-accent-width, 4px) solid var(--cn-widget-accent-color, var(--kvk-basis-color-highlight-border-default)) !important',
		)
		expect(card['box-shadow']).toBe('none !important')
	})

	// One placement differs through nextcloud-vue styleConfig.cssVars; unset,
	// each fallback is the set's own value, so every other widget is unchanged.
	it('lets one widget set its line, hairline, corners and title size', () => {
		expect(card.border).toBe(
			'1px solid var(--cn-widget-border-color, var(--color-border)) !important',
		)
		const title = declsFor(kvk, '.cn-widget-wrapper__title')
		expect(title['font-size']).toBe('var(--cn-widget-title-size, 20px) !important')
	})

	it('sets the title in the heading face and colour', () => {
		const title = declsFor(kvk, '.cn-widget-wrapper__title')
		expect(title['font-family']).toBe(
			'var(--kvk-basis-heading-font-family) !important',
		)
		expect(title.color).toBe('var(--kvk-basis-heading-color) !important')
	})

	it('names no colour literal in the widget rules', () => {
		postcss.parse(kvk).walkRules((rule) => {
			if (rule.selector.includes('.cn-widget-wrapper')) {
				rule.walkDecls((d) =>
					expect(d.value).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i),
				)
			}
		})
	})

	it('leaves the zuiddrecht overrides without a widget top line', () => {
		const zd = declsFor(
			read('css/token-overrides/zuiddrecht.css'),
			'.cn-widget-wrapper',
		)
		expect(zd['border-top']).toBeUndefined()
	})
})
