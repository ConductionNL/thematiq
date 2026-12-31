/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Two promises of the nldesign layers to the rest of the page:
 * - the header glyphs, which Nextcloud ships white, take the header text
 *   colour by `color` (their fill follows currentColor) and no filter, while
 *   the avatar and the user-status badge keep their own colours;
 * - another app can draw in the active set's brand colour with plain
 *   `var(--color-primary-element)`, no import and no script.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8')

const flat = (selector) => selector.replace(/\s+/g, ' ').trim()

const rulesOf = (css) => {
	const out = []
	postcss.parse(css).walkRules((rule) => {
		const decls = {}
		rule.walkDecls((d) => {
			decls[d.prop] = d.important ? `${d.value} !important` : d.value
		})
		out.push({
			selectors: rule.selectors.map(flat),
			decls,
		})
	})
	return out
}

describe('header glyphs on a light header', () => {
	const css = read('css/systems/nldesign/element-overrides.css')
	const rules = rulesOf(css)

	const GLYPHS = [
		'#header .header-end svg',
		'#header .header-end .button-vue__icon',
		'#header .header-end .icon-vue',
		'#header .header-end .unified-search__button',
		'#header .header-start svg',
		'#header .header-start .button-vue__icon',
		'#header .header-start .icon-vue',
		'#header .app-menu__waffle',
	]

	// @spec openspec/specs/css-architecture/spec.md#scenario-header-icons-visible-on-themed-background
	it('colours every header glyph in the header text colour with no filter, keeping the avatar and the status badge out of the forced fill', () => {
		const glyph = rules.find((r) => GLYPHS.every((g) => r.selectors.includes(g)))
		expect(glyph).toBeDefined()
		expect(glyph.decls.color.replace(/\s+/g, ' ')).toBe(
			'var(--nldesign-component-header-color, var(--nldesign-color-header-text)) !important',
		)
		expect(glyph.decls.filter).toBe('none !important')

		// No rule gives a named glyph a filter back (the old invert/brightness(0)
		// one forced every glyph to black and flattened the avatar).
		for (const r of rules) {
			if (r.decls.filter && r.selectors.some((s) => GLYPHS.includes(s))) {
				expect(r.decls.filter).toBe('none !important')
			}
		}

		// The forced fill skips the avatar and the user-status icon ...
		const fill = rules.filter(
			(r) =>
				r.decls.fill === 'currentColor !important'
				&& r.selectors.some((s) => s.startsWith('#header .header-end svg')),
		)
		expect(fill.length).toBeGreaterThan(0)
		for (const r of fill) {
			for (const s of r.selectors) {
				expect(s).toContain(":not([class*='avatar' i] svg)")
				expect(s).toContain(':not(.user-status-icon svg)')
			}
		}
		// ... which carry no filter of their own either.
		const own = rules.find(
			(r) =>
				r.selectors.includes('#header .avatardiv')
				&& r.selectors.includes("#header [class*='avatar' i]")
				&& r.selectors.includes('#header .user-status-icon'),
		)
		expect(own.decls.filter).toBe('none !important')
	})
})

describe('another app uses the brand colour', () => {
	it("draws var(--color-primary-element) in the rijkshuisstijl set's primary colour", () => {
		const set = JSON.parse(read('token-sets.json')).find(
			(s) => s.id === 'rijkshuisstijl',
		)
		// A known set that names no design system gets the nldesign bundle.
		expect(set.design_system ?? 'nldesign').toBe('nldesign')
		const bundle = JSON.parse(read('design-systems.json')).find(
			(d) => d.id === 'nldesign',
		).stylesheets

		// Every page-level declaration of --color-primary-element in the
		// bundle points at the set's primary token.
		const found = []
		for (const sheet of bundle) {
			for (const r of rulesOf(read(`css/${sheet}.css`))) {
				const value = r.decls['--color-primary-element']
				if (
					value
					&& r.selectors.some((s) => [':root', 'body'].includes(s))
				) {
					found.push(value)
				}
			}
		}
		expect(found.length).toBeGreaterThan(0)
		for (const value of found) {
			expect(value).toBe('var(--nldesign-color-primary) !important')
		}
		// The set's own file sets that token to its primary, and its overrides
		// do not move the variable.
		const tokens = read('css/tokens/rijkshuisstijl.css')
		const primary = [
			...tokens.matchAll(/--nldesign-color-primary:\s*([^;]+);/g),
		].map((m) => m[1].trim())
		expect(primary.length).toBeGreaterThan(0)
		expect(primary.at(-1).toLowerCase()).toBe(
			set.theming.primary_color.toLowerCase(),
		)
		const own = path.join(ROOT, 'css/token-overrides/rijkshuisstijl.css')
		if (fs.existsSync(own)) {
			expect(read('css/token-overrides/rijkshuisstijl.css')).not.toMatch(
				/--color-primary-element\s*:/,
			)
		}
	})
})
