/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The ramp tables that re-point the role layer (css/tokens/vng.css) at a
 * brand. A role-layer literal can carry the same hex as a ramp step; the
 * brand's literal override for it must still win.
 */
import { describe, expect, it } from 'vitest'
import { buildRampTables } from '../../scripts/generate-brand-set.mjs'

const role = new Map([
	['--vng-color-blue-500', '#004488'],
	['--tilburg-color-blue-500', '#004488'],
	['--vng-color-gray-500', '#75757c'],
	['--tilburg-interaction-color', '#004488'],
])

describe('buildRampTables', () => {
	it('lets a literal override win over a ramp step with the same value', () => {
		const brand = {
			ramp: {
				'blue-500': { value: '#0079b8' },
				'gray-500': { value: '#8d9da4' },
			},
			literalOverrides: { '#004488': { value: '#00811f' } },
		}
		const { rampByName, rampByValue } = buildRampTables(brand, role)

		expect(rampByName.get('--vng-color-blue-500')).toBe('#0079b8')
		expect(rampByName.get('--tilburg-color-blue-500')).toBe('#0079b8')
		expect(rampByValue.get('#004488')).toBe('#00811f')
		expect(rampByValue.get('#75757c')).toBe('#8d9da4')
	})

	it('maps a literal through the ramp when the brand names no override', () => {
		const brand = { ramp: { 'blue-500': { value: '#0079b8' } } }
		const { rampByValue } = buildRampTables(brand, role)

		expect(rampByValue.get('#004488')).toBe('#0079b8')
	})
})
