/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Two promises the shared sheets keep for every set:
 * - the brand stripe hands a portal header the top bar's stripe through
 *   `--cn-brand-stripe-*`, each reading its `--nldesign-brand-stripe-*`
 *   token, and draws a set's own stripe image in place of the three bands;
 * - a text field's edge is the set's own field border when that reaches 3:1,
 *   and the control step otherwise (WCAG 1.4.11), worked out through the
 *   utrecht bridge from each set's own token file.
 *
 * @spec openspec/specs/brand-stripe/spec.md
 * @spec openspec/specs/school-token-sets/spec.md
 * @spec openspec/specs/textbox-border-three-to-one/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const rootDecls = (file) => {
	const out = {}
	postcss.parse(read(file)).walkRules((rule) => {
		if (rule.selector.trim() === ':root') {
			rule.walkDecls((d) => {
				out[d.prop] = d.value
					.replace(/\s+/g, ' ')
					.replace(/\( /g, '(')
					.replace(/ \)/g, ')')
			})
		}
	})
	return out
}

const channel = (c) => {
	const v = c / 255
	return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}
const luminance = (hex) => {
	const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
	return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}
const ratio = (a, b) => {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
	return (hi + 0.05) / (lo + 0.05)
}

describe('the brand stripe on a portal header', () => {
	// @spec openspec/specs/brand-stripe/spec.md#scenario-a-portal-header-matches-the-top-bar
	it('declares the seven --cn-brand-stripe-* properties, each reading its --nldesign-brand-stripe-* token', () => {
		const root = rootDecls('css/brand-stripe.css')
		const seven = [
			'color-1',
			'color-2',
			'color-3',
			'ratio-1',
			'ratio-2',
			'ratio-3',
			'height',
		]
		for (const part of seven) {
			expect(root[`--cn-brand-stripe-${part}`]).toMatch(
				new RegExp(`^var\\(--nldesign-brand-stripe-${part}[,)]`),
			)
		}
	})

	it("draws a set's stripe image, with the three-band gradient as the fallback", () => {
		let image
		let background
		postcss.parse(read('css/brand-stripe.css')).walkDecls((d) => {
			if (d.prop === '--thematiq-stripe-image') {
				image = d.value.replace(/\s+/g, ' ')
				background = d.parent.nodes.find(
					(n) => n.type === 'decl' && n.prop === 'background-image',
				)?.value
			}
		})
		expect(image).toMatch(
			/^var\( ?--nldesign-brand-stripe-image, ?linear-gradient\(/,
		)
		for (const band of [1, 2, 3]) {
			expect(image).toContain(`var(--thematiq-stripe-color-${band})`)
		}
		expect(background).toBe('var(--thematiq-stripe-image)')
	})
})

describe("a text field's edge reaches 3:1", () => {
	/** Resolve the field border the bridge gives a set, from its light file over the defaults. */
	const fieldBorder = (set) => {
		const values = {
			...rootDecls('css/systems/nldesign/defaults.css'),
			...rootDecls(`css/tokens/${set}.css`),
		}
		const bridge = rootDecls('css/systems/nldesign/utrecht-bridge.css')
		const resolve = (value) => {
			const m = value.match(/^var\((--[\w-]+)(?:, ?(.*))?\)$/)
			if (!m) {
				return value
			}
			return values[m[1]] !== undefined ? resolve(values[m[1]]) : resolve(m[2])
		}
		return resolve(bridge['--nldesign-component-textbox-border-color'])
	}

	it('draws the zuiddrecht field, which names no border of its own, in the control step #828A95, 3:1 or more on white', () => {
		const tokens = rootDecls('css/tokens/zuiddrecht.css')
		expect(tokens['--utrecht-textbox-border-color']).toBeUndefined()
		expect(tokens['--utrecht-form-input-border-color']).toBeUndefined()
		const border = fieldBorder('zuiddrecht')
		expect(border.toLowerCase()).toBe('#828a95')
		expect(ratio(border, '#ffffff')).toBeGreaterThanOrEqual(3)
		expect(ratio(border, '#ffffff')).toBeCloseTo(3.49, 2)
	})

	it('draws the buren field in #8796a4, raised from the 1.49:1 upstream #ced4da to 3:1 on white', () => {
		expect(ratio('#ced4da', '#ffffff')).toBeLessThan(3)
		const border = fieldBorder('buren')
		expect(border.toLowerCase()).toBe('#8796a4')
		expect(ratio(border, '#ffffff')).toBeGreaterThanOrEqual(3)
		expect(ratio(border, '#ffffff')).toBeCloseTo(3.03, 2)
	})
})
