/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The shared Cunningham defaults are the published blue base, the deployed
 * violet lives in its own override layer, and the `lasuite` design system loads
 * that layer after the defaults while `cunningham` does not load it at all.
 *
 * @spec openspec/specs/lasuite-parity/spec.md
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const BRAND_600 = '--lasuite--globals--colors--brand-600'
const BRAND_650 = '--lasuite--globals--colors--brand-650'

/** Every custom-property declaration of a sheet, comments not included. */
function declarations(path) {
	const found = []
	postcss.parse(read(path)).walkDecls((decl) => {
		if (decl.prop.startsWith('--')) {
			found.push([decl.prop, decl.value.trim().toLowerCase()])
		}
	})
	return found
}

const systems = JSON.parse(read('design-systems.json'))
const system = (id) =>
	(Array.isArray(systems) ? systems : systems.designSystems).find(
		(s) => s.id === id,
	)

describe('the Cunningham blue base and the violet override', () => {
	it('sets brand-600 to the published blue #0659c5 wherever the defaults declare it', () => {
		const values = declarations('css/systems/lasuite/defaults.css')
			.filter(([prop]) => prop === BRAND_600)
			.map(([, value]) => value)
		expect(values.length).toBeGreaterThan(0)
		expect(new Set(values)).toEqual(new Set(['#0659c5']))
	})

	it('holds no violet deployment value in a declaration of the defaults', () => {
		const violet = declarations('css/systems/lasuite/defaults.css').filter(
			([, value]) => /#534fc2|#4844ad/.test(value),
		)
		expect(violet).toEqual([])
	})

	it('puts the violet brand-600 and brand-650 in the override layer', () => {
		const override = Object.fromEntries(
			declarations('css/systems/lasuite/brand-override.css'),
		)
		expect(override[BRAND_600]).toBe('#534fc2')
		expect(override[BRAND_650]).toBe('#4844ad')
	})

	it('loads the override after the defaults for lasuite, and not at all for cunningham', () => {
		const lasuite = system('lasuite').stylesheets
		const defaults = lasuite.indexOf('systems/lasuite/defaults')
		const override = lasuite.indexOf('systems/lasuite/brand-override')
		expect(defaults).toBeGreaterThanOrEqual(0)
		expect(override).toBeGreaterThan(defaults)
		expect(system('cunningham').stylesheets).toContain(
			'systems/lasuite/defaults',
		)
		expect(system('cunningham').stylesheets).not.toContain(
			'systems/lasuite/brand-override',
		)
	})
})
