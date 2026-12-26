/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Zuiddrecht set's control border is at least 3:1 on every ground a control
 * sits on, and its neutral status pill (light and both dark scopes) is at least
 * 4.5:1 and carries the boards' grey tint and text; the status-badge scope reads
 * the pill pair and falls back to the global tokens when a set declares neither.
 *
 * @spec openspec/specs/control-border-three-to-one/spec.md
 * @spec openspec/specs/status-badge-neutral-tone/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../..', file), 'utf8')

/** Declarations of a property across a stylesheet, in source order. */
const declarations = (css, prop) => {
	const found = []
	postcss.parse(css).walkDecls(prop, (d) => found.push(d.value.trim()))
	return found
}

const channel = (v) => {
	const s = v / 255
	return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}
const luminance = (hex) => {
	const n = parseInt(hex.slice(1), 16)
	return (
		0.2126 * channel((n >> 16) & 255)
		+ 0.7152 * channel((n >> 8) & 255)
		+ 0.0722 * channel(n & 255)
	)
}
const contrast = (a, b) => {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
	return (hi + 0.05) / (lo + 0.05)
}

const light = read('css/tokens/zuiddrecht.css')
const dark = read('css/tokens/dark/zuiddrecht.css')

describe('zuiddrecht control border', () => {
	const [border] = declarations(light, '--nldesign-color-border-dark')

	it('is #828A95', () => {
		expect(border.toUpperCase()).toBe('#828A95')
	})

	it.each([
		['white', '#FFFFFF'],
		['the page ground', '#F5F6F8'],
		['the bulk band', '#EAF0F7'],
		['the switch ground', '#ECEEF1'],
	])('is at least 3:1 against %s', (_name, ground) => {
		expect(contrast(border, ground)).toBeGreaterThanOrEqual(3)
	})

	it('is 3.23:1 against the page ground', () => {
		expect(contrast(border, '#F5F6F8')).toBeCloseTo(3.23, 1)
	})
})

describe('zuiddrecht neutral status pill', () => {
	const bg = '--nldesign-component-status-badge-neutral-background-color'
	const fg = '--nldesign-component-status-badge-neutral-color'

	it('takes the boards grey tint and pill text in the light set', () => {
		expect(declarations(light, bg)[0].toUpperCase()).toBe('#F0F1F3')
		expect(declarations(light, fg)[0].toUpperCase()).toBe('#3D4047')
	})

	it('is at least 4.5:1 in the light set', () => {
		expect(
			contrast(declarations(light, fg)[0], declarations(light, bg)[0]),
		).toBeGreaterThanOrEqual(4.5)
	})

	it('declares the pair in both dark scopes, each at least 4.5:1', () => {
		const backgrounds = declarations(dark, bg)
		const colours = declarations(dark, fg)
		expect(backgrounds).toHaveLength(2)
		expect(colours).toHaveLength(2)
		backgrounds.forEach((value, i) => {
			expect(contrast(colours[i], value)).toBeGreaterThanOrEqual(4.5)
		})
	})

	it('is read by the status-badge scope with the global tokens as fallback', () => {
		const scopes = read('css/component-scopes.css')
		expect(scopes).toMatch(
			/--color-background-dark:\s*var\(\s*--nldesign-component-status-badge-neutral-background-color,\s*var\(--thematiq-global-color-background-dark\)/,
		)
		expect(scopes).toMatch(
			/--color-main-text:\s*var\(\s*--nldesign-component-status-badge-neutral-color,\s*var\(--thematiq-global-color-main-text\)/,
		)
	})
})
