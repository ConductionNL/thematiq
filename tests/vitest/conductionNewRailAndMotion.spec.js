/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Conduction 2026 set draws the current app in the top bar as the
 * conduction Header board does: a straight 3px line with square ends, the
 * carrier squaring its bottom corners. It also exposes the kit's motion
 * tokens, zero under `prefers-reduced-motion: reduce`.
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const css = fs.readFileSync(
	path.resolve(__dirname, '../../css/token-overrides/conduction-new.css'),
	'utf8',
)
const root = postcss.parse(css)

const declsFor = (test, inMedia = null) => {
	const out = {}
	root.walkRules((rule) => {
		const media = rule.parent.type === 'atrule' ? rule.parent.params : null
		if (media !== inMedia || !test(rule.selector)) {
			return
		}
		rule.walkDecls((d) => {
			out[d.prop] = d.important ? `${d.value} !important` : d.value
		})
	})
	return out
}

const flat = (value) => value.replace(/\s+/g, ' ')

describe('conduction-new current app in the top bar', () => {
	const current = declsFor((s) => /\.thematiq-app-pins__pin\[aria-current='page'\]$/.test(s))
	const tokens = declsFor((s) => s === ':root')

	it('squares the bottom corners the line sits on', () => {
		expect(current['border-radius']).toBe('6px 6px 0 0')
	})

	it('draws a 3px inset line in the current colour, no fill', () => {
		expect(flat(current['box-shadow'])).toBe(
			'inset 0 calc(-1 * var(--conduction-new-header-current-rail-width)) 0 var(--conduction-new-header-current-color)',
		)
		expect(tokens['--conduction-new-header-current-rail-width']).toBe('3px')
		expect(current.background).toBe('transparent')
		expect(current['font-weight']).toBe('700')
	})

	it('never draws the line with a pseudo-element or a border', () => {
		root.walkRules((rule) => {
			expect(rule.selector).not.toMatch(/::?(after|before)/)
			rule.walkDecls((d) => {
				expect(d.prop).not.toMatch(/^border-(bottom|block-end)/)
			})
		})
	})

	it('outranks the hairline header sheet', () => {
		expect(
			Object.keys(declsFor((s) => s.includes("#header:not(#x) .thematiq-app-pins__pin[aria-current='page']"))),
		).toContain('box-shadow')
	})

	it('reads only tokens for its colours', () => {
		expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i)
	})
})

describe('conduction-new motion tokens', () => {
	const tokens = declsFor((s) => s === ':root')
	const reduced = declsFor((s) => s === ':root', '(prefers-reduced-motion: reduce)')

	it('exposes the kit tempos and easing', () => {
		expect(tokens['--conduction-motion-fast']).toBe('160ms')
		expect(tokens['--conduction-motion-enter']).toBe('320ms')
		expect(tokens['--conduction-motion-stagger']).toBe('50ms')
		expect(tokens['--conduction-motion-stagger-row']).toBe('70ms')
		expect(tokens['--conduction-motion-ambient']).toBe('9s')
		expect(tokens['--conduction-motion-easing']).toBe('cubic-bezier(0.2, 0, 0, 1)')
		expect(tokens['--conduction-motion-ambient-easing']).toBe('ease-in-out')
	})

	it('zeroes every duration under reduced motion', () => {
		const durations = Object.keys(tokens).filter(
			(name) => name.startsWith('--conduction-motion-') && !name.endsWith('easing'),
		)
		expect(durations.length).toBe(5)
		for (const name of durations) {
			expect(reduced[name]).toMatch(/^0m?s$/)
		}
	})
})
