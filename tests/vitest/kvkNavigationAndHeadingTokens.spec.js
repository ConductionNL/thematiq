/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The kvk set's heading tokens and its navigation rules, read from the
 * override file a page loads (css/token-overrides/kvk.css).
 *
 * @spec openspec/specs/token-sets/spec.md#scenario-headings-read-the-sets-heading-tokens
 * @spec openspec/specs/token-sets/spec.md#scenario-the-create-button-wears-the-action-colour
 * @spec openspec/specs/token-sets/spec.md#scenario-the-selected-entry-has-a-straight-primary-line
 * @spec openspec/specs/token-sets/spec.md#scenario-dark-logo-consumed-by-the-generated-dark-variant
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const kvk = fs.readFileSync(path.join(ROOT, 'css/token-overrides/kvk.css'), 'utf8')

/** The declarations of the first rule whose selector (whitespace collapsed) ends with this text. */
function ruleEndingWith(selector) {
	for (const m of kvk.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
		const head = m[1]
			.replace(/\/\*[\s\S]*?\*\//g, '')
			.replace(/\s+/g, ' ')
			.trim()
		if (head.endsWith(selector)) {
			return m[2]
		}
	}
	return null
}

describe('The kvk heading tokens', () => {
	it("hands the set's heading face and colour to the shared heading tokens", () => {
		expect(kvk).toContain(
			'--nldesign-component-heading-font-family: var(--kvk-basis-heading-font-family);',
		)
		expect(kvk).toContain(
			'--nldesign-component-heading-color: var(--kvk-basis-heading-color);',
		)
	})

	it('names the colour of each of the six levels too, so none stays the body grey', () => {
		for (const level of [1, 2, 3, 4, 5, 6]) {
			expect(kvk).toContain(
				`--nldesign-component-heading-${level}-color: var(--kvk-basis-heading-color);`,
			)
		}
	})
})

describe('The kvk navigation', () => {
	it('draws the create button in the action colour, 42px high', () => {
		const button = ruleEndingWith(
			'#app-navigation-vue .app-navigation-new .button-vue',
		)
		expect(button).toMatch(/height:\s*42px !important/)
		expect(button).toContain(
			'background-color: var(--nldesign-color-action) !important',
		)
		expect(button).toContain(
			'color: var(--nldesign-color-action-text) !important',
		)
	})

	it('draws the selected entry on the light primary with a straight 3px primary line', () => {
		const entry = ruleEndingWith(
			'#app-navigation-vue .app-navigation-entry:not(.app-navigation-entry--legacy).active',
		)
		expect(entry).toContain(
			'background-color: var(--nldesign-color-primary-light) !important',
		)
		expect(entry).toContain(
			'box-shadow: inset 3px 0 0 var(--nldesign-color-primary) !important',
		)
	})

	it("hides Nextcloud's own leading bar so the line is drawn once", () => {
		const bar = ruleEndingWith(
			'#app-navigation-vue .app-navigation-entry.active::before',
		)
		expect(bar).toMatch(/display:\s*none !important/)
	})
})

describe('The generated dark variant of a set with a dark logo', () => {
	const sets = JSON.parse(
		fs.readFileSync(path.join(ROOT, 'token-sets.json'), 'utf8'),
	)
	const withDarkLogo = sets.filter(
		(set) =>
			set.theming?.logo_dark
			&& fs.existsSync(path.join(ROOT, set.theming.logo_dark)),
	)

	it('has at least one set that declares an existing dark logo', () => {
		expect(withDarkLogo.length).toBeGreaterThan(0)
	})

	it('overrides --nldesign-logo-url with that dark logo', () => {
		const missing = withDarkLogo
			.filter((set) => {
				const dark = fs.readFileSync(
					path.join(ROOT, `css/tokens/dark/${set.id}.css`),
					'utf8',
				)
				return !new RegExp(
					`--nldesign-logo-url:\\s*url\\([^)]*${path.basename(set.theming.logo_dark)}`,
				).test(dark)
			})
			.map((set) => set.id)
		expect(missing).toEqual([])
	})
})
