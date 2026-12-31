/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The brand stripe sheets: one rule draws the stripe on the top bar and on
 * the login card, it outranks the design systems' pseudo-element reset, and
 * the placement and edge sheets each touch the one copy they move.
 *
 * @spec openspec/specs/brand-stripe/spec.md
 */
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'

const ROOT = path.resolve(__dirname, '..', '..')
const BAR = ':where(body:not(#body-login)) #header::after'
const CARD = "#body-login div[class*='login-box__wrapper']::before"

/**
 * The rules of a sheet.
 *
 * @param {string} rel Sheet path, relative to the app root.
 * @return {Array<{selectors: string[], decls: Record<string, {value: string, important: boolean}>}>} The rules.
 */
function rules(rel) {
	const out = []
	postcss
		.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'))
		.walkRules((rule) => {
			const decls = {}
			rule.walkDecls((d) => {
				decls[d.prop] = { value: d.value, important: d.important === true }
			})
			out.push({
				selectors: rule.selectors.map((s) => s.replace(/\s+/g, ' ').trim()),
				decls,
			})
		})
	return out
}

/**
 * A selector's specificity as [ids, classes, types]. :where() counts nothing,
 * :not() and :is() count their argument; enough for the selectors here.
 *
 * @param {string} selector The selector.
 * @return {number[]} The specificity.
 */
function specificity(selector) {
	let s = selector.replace(/:where\([^()]*(\([^()]*\))?[^()]*\)/g, '')
	s = s.replace(/:(not|is)\(([^()]*)\)/g, ' $2 ')
	const ids = (s.match(/#[\w-]+/g) || []).length
	const classes = (s.match(/\.[\w-]+|\[[^\]]*\]|(?<!:):[\w-]+/g) || []).length
	const types = (
		s.replace(/\[[^\]]*\]/g, '').match(/(^|[\s>+~])[a-z][\w-]*|::[\w-]+/gi) || []
	).length
	return [ids, classes, types]
}

const atLeast = (a, b) => {
	for (let i = 0; i < 3; i++) {
		if (a[i] !== b[i]) {
			return a[i] > b[i]
		}
	}
	return true
}

describe('the brand stripe sheets', () => {
	const shared = rules('css/brand-stripe.css').find(
		(r) => r.selectors.includes(BAR) && r.selectors.includes(CARD),
	)

	// @spec openspec/specs/brand-stripe/spec.md#scenario-one-set-of-tokens-two-places
	it('draws the bar and the login card stripe from one rule of colours, stops and height', () => {
		expect(shared).toBeDefined()
		expect(shared.decls['--thematiq-stripe-first'].value).toBe(
			'var(--nldesign-brand-stripe-ratio-1, 1)',
		)
		expect(shared.decls['--thematiq-stripe-second'].value).toBe(
			'var(--nldesign-brand-stripe-ratio-2, 1)',
		)
		expect(shared.decls['--thematiq-stripe-image']).toBeDefined()
		expect(shared.decls.height.value).toBe(
			'var(--nldesign-brand-stripe-height, 4px)',
		)
		const card = rules('css/brand-stripe.css').filter(
			(r) => r.selectors.length === 1 && r.selectors[0] === CARD,
		)
		expect(card.map((r) => r.decls.top?.value)).toContain('0')
	})

	// @spec openspec/specs/brand-stripe/spec.md#scenario-the-stripe-outranks-the-reset
	it('outranks every design-system reset of the bar pseudo-element', () => {
		expect(shared.decls.content).toEqual({ value: "''", important: true })
		expect(shared.decls.display).toEqual({ value: 'block', important: true })
		const resets = []
		const dir = path.join(ROOT, 'css/systems')
		for (const system of fs.readdirSync(dir)) {
			for (const file of fs.readdirSync(path.join(dir, system))) {
				if (!file.endsWith('.css')) {
					continue
				}
				for (const r of rules(`css/systems/${system}/${file}`)) {
					if (r.decls.content?.value !== 'none') {
						continue
					}
					resets.push(
						...r.selectors.filter((sel) =>
							sel.endsWith('#header::after'),
						),
					)
				}
			}
		}
		expect(resets.length).toBeGreaterThan(0)
		for (const reset of resets) {
			expect(atLeast(specificity(BAR), specificity(reset)), reset).toBe(true)
		}
	})

	// @spec openspec/specs/brand-stripe/spec.md#scenario-the-top-bar-only
	it('hides only the login card copy in the top-bar-only sheet', () => {
		const sheet = rules('css/brand-stripe-header-only.css')
		expect(sheet).toHaveLength(1)
		expect(sheet[0].selectors).toEqual([CARD])
		expect(sheet[0].decls.content).toEqual({ value: 'none', important: true })
	})

	// @spec openspec/specs/brand-stripe/spec.md#scenario-the-login-card-only
	it('hides only the top bar copy in the login-card-only sheet', () => {
		const sheet = rules('css/brand-stripe-login-only.css')
		expect(sheet).toHaveLength(1)
		expect(sheet[0].selectors).toEqual([BAR])
		expect(sheet[0].decls.content).toEqual({ value: 'none', important: true })
	})

	// @spec openspec/specs/brand-stripe/spec.md#scenario-the-top-edge-sheet-moves-only-the-bars-copy
	it("moves only the bar's copy to the top edge in the top-edge sheet", () => {
		const sheet = rules('css/brand-stripe-top.css')
		expect(sheet).toHaveLength(1)
		expect(sheet[0].selectors).toEqual([BAR])
		expect(sheet[0].decls.top.value).toBe('0')
		expect(sheet[0].decls.bottom.value).toBe('auto')
		expect(
			fs.readFileSync(path.join(ROOT, 'css/brand-stripe-top.css'), 'utf8'),
		).not.toMatch(/login-box/)
	})
})
