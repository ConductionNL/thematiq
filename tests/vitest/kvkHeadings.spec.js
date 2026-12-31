/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The KVK set draws its headings in its heading face and colour, from its own
 * override file, in its own tokens.
 *
 * @spec openspec/changes/kvk-headings/specs/token-sets/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const sheet = read('css/token-overrides/kvk.css').replace(/\/\*[\s\S]*?\*\//g, '')

/** The declarations of every rule whose selector contains each part. */
const blocks = (...parts) =>
	[...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
		.filter(([, selector]) => parts.every((part) => selector.includes(part)))
		.map(([, , body]) => body)

/** The one rule with those parts that declares the given property. */
const ruleWith = (property, ...parts) => {
	const rule = blocks(...parts).find((body) => body.includes(`${property}:`))
	expect(rule, `rule with ${parts.join(' ')} declaring ${property}`).toBeDefined()
	return rule
}

describe('the KVK headings', () => {
	// @spec openspec/specs/token-sets/spec.md#scenario-headings-read-the-sets-heading-tokens
	it('maps the set heading tokens onto the generic heading tokens', () => {
		const root = ruleWith('--nldesign-component-heading-font-family', ':root')
		expect(root).toMatch(
			/--nldesign-component-heading-font-family: var\(--kvk-basis-heading-font-family\);/,
		)
		expect(root).toMatch(
			/--nldesign-component-heading-font-weight: var\(--kvk-basis-heading-font-weight\);/,
		)
		expect(root).toMatch(
			/--nldesign-component-heading-color: var\(--kvk-basis-heading-color\);/,
		)
	})

	it('names every level in light mode too: the bridge derives them from text, not from the shared colour', () => {
		const root = ruleWith('--nldesign-component-heading-font-family', ':root')
		for (let level = 1; level <= 6; level++) {
			expect(root).toMatch(
				new RegExp(
					`--nldesign-component-heading-${level}-color: var\\(--kvk-basis-heading-color\\);`,
				),
			)
		}
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-dark-headings-keep-the-sets-dark-heading-colour
	it('keeps the set dark heading colour on every level in both dark scopes', () => {
		for (const scope of [
			'body:not([data-theme-light])',
			'body[data-theme-dark]',
		]) {
			const dark = ruleWith('--nldesign-component-heading-color', scope)
			for (const level of ['', '-1', '-2', '-3', '-4', '-5', '-6']) {
				expect(dark, `${scope} level${level}`).toMatch(
					new RegExp(
						`--nldesign-component-heading${level}-color: var\\(--kvk-basis-heading-color\\);`,
					),
				)
			}
		}
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-the-list-title-is-32px
	it('draws the board-look list title 32px in the heading face and colour', () => {
		const title = ruleWith(
			'font-size',
			'.cn-look-board',
			'.cn-page-header__title',
		)
		expect(title).toMatch(/font-size: 32px;/)
		expect(title).toMatch(/color: var\(--nldesign-component-heading-color\);/)
		expect(title).toMatch(
			/font-family: var\(--nldesign-component-heading-font-family\);/,
		)
		// element-overrides paints headings in the surface ink, !important
		expect(title).toMatch(
			/--nldesign-color-on-surface: var\(--nldesign-component-heading-color\);/,
		)
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-navigation-section-labels-keep-the-body-face
	it('keeps the navigation section labels in the body face', () => {
		const caption = ruleWith('font-family', '.app-navigation-caption__name')
		expect(caption).toMatch(
			/font-family: var\(--nldesign-font-family\) !important;/,
		)
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-ciutadella-has-a-fallback
	it('names Ciutadella first with a shipped face behind it', () => {
		const set = read('css/tokens/kvk.css')
		expect(set).toMatch(
			/--kvk-basis-heading-font-family: Ciutadella, Roboto, sans-serif;/,
		)
		expect(set).toMatch(/--kvk-basis-heading-color: #00526e;/)
		expect(read('css/tokens/dark/kvk.css')).toMatch(/--kvk-basis-heading-color:/)
	})
})
