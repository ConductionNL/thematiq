/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The NL Design layers of the CSS architecture, read from the stylesheets a
 * page loads: the defaults that fill a set's gaps, the lint tokens of a set
 * that draws no ribbon, and the Nextcloud variables, header and focus ring the
 * theme layers draw from the tokens.
 *
 * @spec openspec/specs/css-architecture/spec.md#scenario-defaults-serve-as-fallback-for-incomplete-token-sets
 * @spec openspec/specs/css-architecture/spec.md#scenario-non-lint-theme-no-logo-background
 * @spec openspec/specs/css-architecture/spec.md#scenario-nextcloud-css-variables-overridden-on-body
 * @spec openspec/specs/css-architecture/spec.md#scenario-header-styled-from-tokens
 * @spec openspec/specs/css-architecture/spec.md#scenario-focus-states-for-accessibility
 * @spec openspec/specs/css-architecture/spec.md#scenario-primary-color-variables-mapped
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const defaults = read('css/systems/nldesign/defaults.css')
const theme = read('css/systems/nldesign/theme.css')
const overrides = read('css/systems/nldesign/overrides.css')

/** The text of the first rule whose selector list contains this selector exactly. */
function ruleFor(css, selector) {
	for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
		const selectors = m[1]
			.replace(/\/\*[\s\S]*?\*\//g, '')
			.split(',')
			.map((s) => s.replace(/\s+/g, ' ').trim())
		if (selectors.includes(selector)) {
			return m[2]
		}
	}
	return null
}

/** Every file in css/tokens/ except the dark twins directory. */
const tokenSets = fs
	.readdirSync(path.join(ROOT, 'css/tokens'))
	.filter((f) => f.endsWith('.css'))

describe('Layer 2 defaults serve as the fallback', () => {
	it('gives the error colour the Rijkshuisstijl red a set can leave out', () => {
		expect(defaults).toMatch(/--nldesign-color-error:\s*#d52b1e;/i)
	})

	it('leaves the error colour to the default in every set that does not define it', () => {
		const silent = tokenSets.filter(
			(f) => !/--nldesign-color-error:/.test(read(`css/tokens/${f}`)),
		)
		expect(silent.length).toBeGreaterThan(0)
		// The theme layer reads the token, so a set without it resolves to the default.
		expect(theme).toContain(
			'--color-error: var(--nldesign-color-error) !important;',
		)
	})
})

describe('A set that draws no lint', () => {
	it('gets an invisible ribbon and an unfiltered logo from the defaults', () => {
		expect(defaults).toMatch(/--nldesign-color-logo-background:\s*transparent;/)
		expect(defaults).toMatch(/--nldesign-size-lint:\s*0px;/)
		expect(defaults).toMatch(/--nldesign-size-lint-height:\s*0px;/)
		expect(defaults).toMatch(/--nldesign-logo-filter:\s*none;/)
	})

	it('has no shipped token set that gives the header a ribbon colour', () => {
		const coloured = tokenSets.filter((f) =>
			[
				...read(`css/tokens/${f}`).matchAll(
					/--nldesign-color-logo-background:\s*([^;]+);/g,
				),
			].some((m) => m[1].trim() !== 'transparent'),
		)
		expect(coloured).toEqual([])
	})

	it('applies the logo filter token to the logo, so the default leaves it in its natural colours', () => {
		expect(theme).toContain(
			'filter: var(--nldesign-logo-filter, none) !important;',
		)
	})
})

describe('Layer 5 draws Nextcloud from the tokens', () => {
	it('sets the Nextcloud variables on body from the tokens, !important', () => {
		const body = ruleFor(theme, 'body[data-themes]')
		expect(body).toContain(
			'--color-primary: var(--nldesign-color-primary) !important;',
		)
		expect(body).toContain(
			'--color-primary-text: var(--nldesign-color-primary-text) !important;',
		)
		expect(body).toContain(
			'--color-error: var(--nldesign-color-error) !important;',
		)
		expect(body).toContain(
			'--color-warning: var(--nldesign-color-warning) !important;',
		)
		expect(body).toContain(
			'--color-success: var(--nldesign-color-success) !important;',
		)
		expect(body).toContain(
			'--border-radius: var(--nldesign-border-radius) !important;',
		)
		expect(body).toContain(
			'--border-radius-large: var(--nldesign-border-radius-large) !important;',
		)
	})

	it('draws the header from the header tokens and lets the lint hang below it', () => {
		const header = ruleFor(theme, '#header')
		expect(header).toContain('var(--nldesign-color-header-background)')
		expect(header).toMatch(/overflow:\s*visible\s*!important/)
		expect(ruleFor(theme, '#header *')).toContain(
			'var(--nldesign-color-header-text)',
		)
	})

	it('shows a 2px opaque outline at 2px offset and a 6px halo of the focus colour', () => {
		const focus = ruleFor(theme, '*:focus-visible')
		expect(focus).toMatch(
			/outline:\s*2px solid var\(--nldesign-focus-ring-color\) !important/,
		)
		expect(focus).toMatch(/outline-offset:\s*2px !important/)
		expect(focus).toMatch(
			/box-shadow:\s*0 0 0 6px var\(--nldesign-color-focus\) !important/,
		)
		expect(focus).toContain(
			'--nldesign-focus-ring-color: rgb(var(--nldesign-color-focus-rgb))',
		)
		expect(theme).toContain(
			'--nldesign-focus-ring-color: rgb(from var(--nldesign-color-focus) r g b / 1)',
		)
	})
})

describe('Layer 6 maps the primary variables', () => {
	it('maps every primary variable of Nextcloud to a token, !important', () => {
		for (const [variable, token] of [
			['--color-primary', '--nldesign-color-primary'],
			['--color-primary-text', '--nldesign-color-primary-text'],
			['--color-primary-hover', '--nldesign-color-primary-hover'],
			['--color-primary-element', '--nldesign-color-primary'],
			['--color-primary-element-hover', '--nldesign-color-primary-hover'],
			['--color-primary-element-text', '--nldesign-color-primary-text'],
		]) {
			expect(overrides).toContain(`${variable}: var(${token}) !important;`)
		}
	})
})
