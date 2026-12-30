/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Northwind set: Conduction 2026 with a white workplace bar (thematiq#4343).
 *
 * @spec openspec/changes/northwind-set/specs/token-set-inheritance/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const MANIFEST = JSON.parse(read('token-sets.json'))
const SET = MANIFEST.find((e) => e.id === 'northwind')

/** The custom properties a token file declares, last declaration wins. */
function declared(rel) {
	const out = {}
	postcss.parse(read(rel)).walkDecls(/^--/, (decl) => {
		out[decl.prop] = decl.value.trim()
	})
	return out
}

/** Relative luminance contrast of two #rrggbb colours. */
function contrast(a, b) {
	const lum = (hex) => {
		const [r, g, bl] = [1, 3, 5].map((i) => {
			const c = parseInt(hex.slice(i, i + 2), 16) / 255
			return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
		})
		return 0.2126 * r + 0.7152 * g + 0.0722 * bl
	}
	const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
	return (hi + 0.05) / (lo + 0.05)
}

describe('northwind token set', () => {
	it('extends conduction-new and keeps its design system', () => {
		const parent = MANIFEST.find((e) => e.id === 'conduction-new')
		expect(SET.extends).toBe('conduction-new')
		expect(SET.design_system).toBe(parent.design_system)
	})

	it('overrides only the workplace header tokens', () => {
		expect(Object.keys(declared('css/tokens/northwind.css')).sort()).toEqual([
			'--nldesign-component-header-background-color',
			'--nldesign-component-header-color',
			'--nldesign-component-header-hover-background-color',
		])
	})

	it('draws a white bar with navy ink above 4.5:1, hover included', () => {
		const palette = declared('css/tokens/conduction-new.css')
		const own = declared('css/tokens/northwind.css')
		const colour = (value) => palette[value.replace(/^var\((.*)\)$/, '$1')]
		const bar = colour(own['--nldesign-component-header-background-color'])
		const ink = colour(own['--nldesign-component-header-color'])
		const hover = colour(
			own['--nldesign-component-header-hover-background-color'],
		)
		expect(bar.toLowerCase()).toBe('#ffffff')
		expect(contrast(bar, ink)).toBeGreaterThanOrEqual(4.5)
		expect(contrast(hover, ink)).toBeGreaterThanOrEqual(4.5)
	})

	it('leaves conduction-new with its cobalt bar', () => {
		const parent = declared('css/tokens/conduction-new.css')
		expect(parent['--nldesign-component-header-background-color']).toBe(
			'var(--c-blue-cobalt)',
		)
		expect(parent['--nldesign-component-header-color']).toBe('var(--c-white)')
	})

	it('keeps the dark bar of conduction-new in dark mode', () => {
		const strip = (css) =>
			css
				.split('\n')
				.slice(1)
				.join('\n')
				.replace(/\/\*[\s\S]*?\*\//g, '')
				.trim()
		expect(strip(read('css/tokens/dark/northwind.css'))).toBe(
			strip(read('css/tokens/dark/conduction-new.css')),
		)
	})
})
