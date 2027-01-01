/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The hoog-contrast set is shipped and themes the instance: it is declared in
 * token-sets.json and bound to the high-contrast design system, every
 * stylesheet of that system and the token file exist on disk, and the set's
 * primary pair reaches the AAA ratio. Selecting it therefore injects those
 * files; nothing else is needed.
 *
 * @spec openspec/specs/high-contrast-token-set/spec.md
 * @spec openspec/specs/high-contrast-token-set/spec.md#scenario-high-contrast-set-is-selectable-and-themes-the-instance
 */

import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'))
const entries = (doc) => (Array.isArray(doc) ? doc : doc.sets ?? [])

/** Relative luminance of a #rrggbb colour (WCAG 2.2). */
function luminance(hex) {
	const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
	const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
	return (0.2126 * r) + (0.7152 * g) + (0.0722 * b)
}

const ratio = (a, b) => {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
	return (hi + 0.05) / (lo + 0.05)
}

/** The set's own :root custom properties, read from its token file. */
function tokens() {
	const css = fs.readFileSync(path.join(ROOT, 'css/tokens/hoog-contrast.css'), 'utf8')
	const out = {}
	for (const match of css.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
		out[match[1]] = match[2].trim().toLowerCase()
	}
	return out
}

describe('hoog-contrast set binding', () => {
	const set = entries(readJson('token-sets.json')).find((entry) => entry.id === 'hoog-contrast')
	const system = readJson('design-systems.json').find((entry) => entry.id === 'high-contrast')

	it('is declared as a token set bound to the high-contrast design system', () => {
		expect(set).toBeDefined()
		expect(set.name).toBe('Hoog contrast (WCAG AAA)')
		expect(set.design_system).toBe('high-contrast')
		expect(system).toBeDefined()
	})

	it('has its token file and every stylesheet of the design system on disk', () => {
		expect(fs.existsSync(path.join(ROOT, 'css/tokens/hoog-contrast.css'))).toBe(true)
		expect(system.stylesheets.length).toBeGreaterThan(0)
		for (const sheet of system.stylesheets) {
			expect(fs.existsSync(path.join(ROOT, 'css', `${sheet}.css`)), sheet).toBe(true)
		}
	})

	it('reaches 7:1 between the primary colour and its text', () => {
		const t = tokens()
		expect(ratio(t['--nldesign-color-primary'], t['--nldesign-color-primary-text'])).toBeGreaterThanOrEqual(7)
	})

	it('keeps the primary colour at 4.5:1 or better on the set background', () => {
		const t = tokens()
		expect(ratio(t['--nldesign-color-primary'], t['--nldesign-color-background'])).toBeGreaterThanOrEqual(4.5)
	})
})
