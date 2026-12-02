/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Rijkshuisstijl, read from the files a page loads.
 *
 * The generated set derives every line from the primary. The set's own
 * override layer (css/token-overrides/rijkshuisstijl.css) gives each role the
 * value the NL Design System source gives it, from steps of the Rijksoverheid
 * palette (docs/reference/token-set-notes/rijkshuisstijl.md). The layer may
 * choose which step paints a role; it may not invent a colour.
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const set = read('css/tokens/rijkshuisstijl.css')
const overrides = read('css/token-overrides/rijkshuisstijl.css')
/** Every token of the generated set, colours lower-cased (`--rijkshuisstijl-color-rood-500` → `#d52b1e`, `--rijkshuisstijl-border-radius-sm` → `2px`). */
const ramp = new Map(
	[...set.matchAll(/(--rijkshuisstijl-[\w-]+):\s*([^;]+);/g)].map((m) => [
		m[1],
		m[2].trim().toLowerCase(),
	]),
)
const upstream = new Set([...ramp.values()].filter((value) => /^#[0-9a-f]{6}$/.test(value)))

const lightBlock = overrides.slice(0, overrides.indexOf('@media'))
const darkBlocks = overrides.slice(overrides.indexOf('@media'))

/** The declarations of one block, `var()` references resolved against the set's ramp. */
function declarations(css) {
	const out = {}
	for (const m of css.matchAll(/(--nldesign-[\w-]+):\s*([^;]+);/g)) {
		const value = m[2].trim()
		const ref = value.match(/^var\((--rijkshuisstijl-[\w-]+)\)$/)
		out[m[1]] = ref ? (ramp.get(ref[1]) ?? value) : value
	}
	return out
}

const srgb = (hex) =>
	[1, 3, 5].map((i) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255
		return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
	})
const luminance = (hex) => {
	const [r, g, b] = srgb(hex)
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
	return (hi + 0.05) / (lo + 0.05)
}

describe('the Rijkshuisstijl override layer', () => {
	const light = declarations(lightBlock)
	const dark = declarations(darkBlocks)

	it('draws every colour from a step of the set\'s own ramps', () => {
		const colours = [...overrides.matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0].toLowerCase())
		expect(colours.length).toBeGreaterThan(5)
		expect(colours.filter((colour) => !upstream.has(colour))).toEqual([])
		for (const ref of overrides.matchAll(/var\((--rijkshuisstijl-[\w-]+)\)/g)) {
			expect(set, `${ref[1]} is a token of the set`).toContain(`${ref[1]}:`)
		}
	})

	it('draws the lines in cool grey, the field edge in the accent and the secondary text in the subtle step', () => {
		expect(light['--nldesign-color-border']).toBe(ramp.get('--rijkshuisstijl-color-cool-grey-300'))
		expect(light['--nldesign-color-border-dark']).toBe(ramp.get('--rijkshuisstijl-color-lintblauw-500'))
		expect(light['--nldesign-color-text-muted']).toBe(ramp.get('--rijkshuisstijl-color-cool-grey-700'))
		expect(light['--nldesign-color-background-darker']).toBe(ramp.get('--rijkshuisstijl-color-cool-grey-200'))
		expect(light['--nldesign-color-primary-light']).toBe(ramp.get('--rijkshuisstijl-color-lintblauw-50'))
		expect(light['--nldesign-color-error']).toBe(ramp.get('--rijkshuisstijl-color-rood-500'))
	})

	it('hangs the source\'s 1:2 logo ribbon, 3rem by 6rem, in lintblauw', () => {
		expect(light['--nldesign-color-logo-background']).toBe('#154273')
		expect(light['--nldesign-size-lint']).toBe('48px')
		expect(light['--nldesign-size-lint-height']).toBe('96px')
	})

	it('keeps every corner square, the source\'s border-radius none', () => {
		const none = ramp.get('--rijkshuisstijl-border-radius-none')
		expect(none).toBe('0px')
		expect(light['--nldesign-border-radius-small']).toBe(none)
		expect(light['--nldesign-border-radius']).toBe(none)
		expect(light['--nldesign-border-radius-large']).toBe(none)
	})

	it('reaches AA in the light', () => {
		const white = '#ffffff'
		const ground = ramp.get('--rijkshuisstijl-color-cool-grey-100')
		expect(contrast(light['--nldesign-color-text-muted'], white)).toBeGreaterThanOrEqual(4.5)
		expect(contrast(light['--nldesign-color-text-muted'], ground)).toBeGreaterThanOrEqual(4.5)
		expect(contrast(light['--nldesign-color-error'], white)).toBeGreaterThanOrEqual(4.5)
		expect(contrast('#154273', light['--nldesign-color-primary-light'])).toBeGreaterThanOrEqual(4.5)
		expect(contrast(light['--nldesign-color-border-dark'], white)).toBeGreaterThanOrEqual(3)
	})

	it('gives every overridden colour the source\'s dark twin, AA on the source\'s dark ground', () => {
		const background = dark['--nldesign-color-background']
		expect(background, 'the dark ground is the source\'s dark wit').toBe(ramp.get('--rijkshuisstijl-color-dark-wit'))
		for (const name of [
			'--nldesign-color-text',
			'--nldesign-color-primary',
			'--nldesign-color-primary-text',
			'--nldesign-color-logo-background',
			'--nldesign-color-link',
			'--nldesign-color-border',
			'--nldesign-color-border-dark',
			'--nldesign-color-text-muted',
			'--nldesign-color-background-darker',
			'--nldesign-color-placeholder-dark',
			'--nldesign-color-error',
			'--nldesign-color-error-hover',
		]) {
			expect(dark[name], `${name} has a dark value`).toMatch(/^#[0-9a-f]{6}$/)
		}
		expect(dark['--nldesign-color-primary']).toBe(ramp.get('--rijkshuisstijl-color-dark-lintblauw-500'))
		expect(dark['--nldesign-color-logo-background']).toBe(ramp.get('--rijkshuisstijl-color-dark-lintblauw-500'))
		expect(dark['--nldesign-color-link']).toBe(ramp.get('--rijkshuisstijl-color-dark-donkerblauw-500'))
		expect(dark['--nldesign-color-text']).toBe(ramp.get('--rijkshuisstijl-color-dark-cool-grey-900'))
		for (const name of ['--nldesign-color-text', '--nldesign-color-text-muted', '--nldesign-color-link', '--nldesign-color-primary', '--nldesign-color-error']) {
			expect(contrast(dark[name], background), `${name} on the dark ground`).toBeGreaterThanOrEqual(4.5)
		}
		expect(contrast(dark['--nldesign-color-primary-text'], dark['--nldesign-color-primary'])).toBeGreaterThanOrEqual(4.5)
		expect(contrast(dark['--nldesign-color-border-dark'], background)).toBeGreaterThanOrEqual(3)
		// Both dark scopes carry the same values.
		const scopes = darkBlocks.split(':root body[data-theme-dark]')
		expect(scopes).toHaveLength(2)
		expect(declarations(scopes[0])).toEqual(declarations(scopes[1]))
	})

	it('has notes on its reference page', () => {
		expect(read('docs/reference/token-set-notes/rijkshuisstijl.md')).toContain(
			'## How the Rijkshuisstijl colours map onto Nextcloud',
		)
	})
})
