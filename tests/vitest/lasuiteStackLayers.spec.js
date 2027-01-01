/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The La Suite stack, read from the files a page loads: the order of its
 * bundle, the brand base the generated defaults keep, the dark-theme variables
 * the bridge leaves alone and the fonts the element layer does not force.
 *
 * @spec openspec/specs/lasuite-stack/spec.md#scenario-bundle-resolves-and-loads-in-declared-order
 * @spec openspec/specs/lasuite-stack/spec.md#scenario-brand-base-matches-the-published-cunningham-blue-base
 * @spec openspec/specs/lasuite-stack/spec.md#scenario-dark-compatibility-variables-untouched
 * @spec openspec/specs/lasuite-stack/spec.md#scenario-icon-fonts-survive
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const raw = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const read = (rel) => raw(rel).replace(/\/\*[\s\S]*?\*\//g, '')

describe('The La Suite bundle', () => {
	it('lists its five stylesheets in the declared order', () => {
		const systems = JSON.parse(raw('design-systems.json'))
		const lasuite = systems.find((s) => s.id === 'lasuite')
		expect(lasuite.stylesheets).toEqual([
			'systems/lasuite/fonts',
			'systems/lasuite/defaults',
			'systems/lasuite/brand-override',
			'systems/lasuite/bridge',
			'systems/lasuite/element-overrides',
		])
	})

	it('has a file for every stylesheet it lists', () => {
		const systems = JSON.parse(raw('design-systems.json'))
		const lasuite = systems.find((s) => s.id === 'lasuite')
		for (const sheet of lasuite.stylesheets) {
			expect(
				fs.existsSync(path.join(ROOT, 'css', `${sheet}.css`)),
				sheet,
			).toBe(true)
		}
	})
})

describe('The brand base', () => {
	it('is the published Cunningham blue in the generated defaults, the violet only in the brand override', () => {
		const defaults = read('css/systems/lasuite/defaults.css')
		const override = read('css/systems/lasuite/brand-override.css')
		expect(defaults).toMatch(
			/--lasuite--globals--colors--brand-600:\s*#0659c5;/i,
		)
		expect(defaults).not.toMatch(/#4844ad/i)
		expect(override).toMatch(
			/--lasuite--globals--colors--brand-650:\s*#4844ad;/i,
		)
	})
})

describe('The dark theme variables', () => {
	it('are not declared by the bridge or the element layer: Nextcloud keeps its own dark values', () => {
		for (const sheet of ['bridge', 'element-overrides']) {
			const css = read(`css/systems/lasuite/${sheet}.css`)
			expect(css, sheet).not.toMatch(
				/(^|[;{\s])--(color-main-background|background-invert-if-dark|background-invert-if-bright)\s*:/m,
			)
		}
	})
})

describe('The element layer', () => {
	it('forces no font on a universal selector, so icon fonts and code blocks keep their own', () => {
		const css = read('css/systems/lasuite/element-overrides.css')
		const universal = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(
			([, selector, body]) =>
				/(^|,)\s*(\*|\*::before|\*::after)\s*(,|$)/.test(selector.trim())
				&& /font-family/.test(body),
		)
		expect(universal).toEqual([])
		expect(css).toMatch(/font-family:\s*var\(--lasuite-font-family\)/)
	})
})
