/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * In the kvk set launchpad's title widget in greeting-heading mode without
 * figures draws its text 10px lower than the centred default; a band with
 * figures keeps its position.
 *
 * @spec openspec/specs/kvk-greeting-heading-top/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const rulesFor = (css, test) => {
	const found = []
	postcss.parse(css).walkRules((rule) => {
		const selector = rule.selector.replace(/\s+/g, ' ')
		if (test(selector)) {
			const decls = {}
			rule.walkDecls((d) => {
				decls[d.prop] = d.value
			})
			found.push({ selector, decls })
		}
	})
	return found
}

describe('kvk greeting heading top', () => {
	const kvk = read('css/token-overrides/kvk.css')
	const top = rulesFor(
		kvk,
		(s) =>
			s
			=== '#app-content-vue .lp-title-widget--greeting-heading:not(:has(.lp-title-widget__figures))',
	)

	it('has one rule that lowers the greeting heading', () => {
		expect(top).toHaveLength(1)
	})

	it('adds 20px on top of the centred block, 10px lower than the default', () => {
		expect(top[0].decls['padding-block-start']).toBe('20px')
	})

	it('applies to the heading mode without figures only', () => {
		expect(top[0].selector).toContain('.lp-title-widget--greeting-heading')
		expect(top[0].selector).toContain(':not(:has(.lp-title-widget__figures))')
	})

	it('leaves a band with figures in its position', () => {
		const withFigures = rulesFor(
			kvk,
			(s) =>
				s.includes(':has(.lp-title-widget__figures)')
				&& !s.includes(':not(:has('),
		)
		expect(withFigures.length).toBeGreaterThan(0)
		for (const rule of withFigures) {
			expect(rule.decls['padding-block-start']).toBeUndefined()
		}
	})

	it('is in the kvk overrides only', () => {
		const other = rulesFor(read('css/token-overrides/zuiddrecht.css'), (s) =>
			s.includes('.lp-title-widget--greeting-heading'),
		)
		expect(other.some((r) => r.decls['padding-block-start'])).toBe(false)
	})
})
