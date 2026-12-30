/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * What a shipped organisation set carries once an admin selects it: a complete
 * set brings its own brand colour, font and radius, and a partial set leaves the
 * tokens it does not define to css/systems/nldesign/defaults.css.
 *
 * @spec openspec/specs/extended-token-sets/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const declared = (css) => new Set([...css.matchAll(/(--nldesign-[a-z0-9-]+):/g)].map((m) => m[1]))
const value = (css, name) => css.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1].trim()

describe('Requirement: Support All Available Token Sets', () => {
	it('Scenario: Organization with complete token set, Utrecht brings its own colour, font and radius', () => {
		const css = read('css/tokens/utrecht.css')

		expect(value(css, '--nldesign-color-primary')).toBe('#24578F')
		expect(value(css, '--nldesign-font-family')).toBe('"Noto Sans Variable", "Arial", sans-serif')
		expect(value(css, '--nldesign-border-radius')).toBe('8px')
	})

	it('Scenario: Organization with incomplete token set, Groningen keeps its own values and leaves the rest to defaults.css', () => {
		const groningen = read('css/tokens/groningen.css')
		const defaults = read('css/systems/nldesign/defaults.css')

		expect(value(groningen, '--groningen-typography-font-weight-bold')).toBe('500')
		expect(value(groningen, '--groningen-typography-font-weight-normal')).toBe('400')

		const own = declared(groningen)
		const left = [...declared(defaults)].filter((name) => !own.has(name))
		expect(left).toContain('--nldesign-animation-easing')
		expect(left).toContain('--nldesign-color-button-primary-background')
		for (const name of left) {
			expect(value(defaults, name), `${name} has a default`).toBeTruthy()
		}
	})
})
