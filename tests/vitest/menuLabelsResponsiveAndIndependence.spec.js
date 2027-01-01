/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Four scenarios of the menu-labels spec that the stylesheet decides: the
 * labels keep the header font, never truncate or wrap, never vanish at a
 * narrow width, and stay apart from the hide-slogan stylesheet.
 *
 * Both files are read with postcss, so the spec runs without a server.
 *
 * @spec openspec/specs/menu-labels/spec.md#requirement-label-display-and-typography
 * @spec openspec/specs/menu-labels/spec.md#requirement-responsive-behavior
 * @spec openspec/specs/menu-labels/spec.md#requirement-interaction-with-hide-slogan-feature
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const parse = (file) => postcss.parse(fs.readFileSync(path.join(root, 'css', file), 'utf8'))
const labels = parse('show-menu-labels.css')
const slogan = parse('hide-slogan.css')

/**
 * Every declaration of a stylesheet with the selectors of its rule.
 *
 * @param {import('postcss').Root} sheet The parsed stylesheet.
 * @return {Array<{selectors: string[], prop: string, value: string, atRule: string|null}>} The declarations.
 */
function declarations(sheet) {
	const found = []
	sheet.walkDecls((decl) => {
		const rule = decl.parent
		const media = rule.parent && rule.parent.type === 'atrule' ? rule.parent.name : null
		found.push({
			selectors: (rule.selectors || []).map((s) => s.trim()),
			prop: decl.prop,
			value: decl.value.trim(),
			atRule: media,
		})
	})
	return found
}

describe('menu-labels: label font, width and responsive behaviour', () => {
	// @spec openspec/specs/menu-labels/spec.md#scenario-labels-use-the-nl-design-font
	it('sets no font family, so a label keeps the header font of the active design system', () => {
		const fonts = declarations(labels).filter((d) => d.prop === 'font-family' || d.prop === 'font')
		expect(fonts).toEqual([])
	})

	// @spec openspec/specs/menu-labels/spec.md#scenario-labels-on-wide-viewport
	it('never truncates a label: no max-width, ellipsis or clipped overflow on a label rule', () => {
		const onLabels = declarations(labels).filter((d) => d.selectors.some((s) => /app-menu-entry__label/.test(s)))
		const byProp = Object.fromEntries(onLabels.map((d) => [d.prop, d.value.replace(/\s*!important/, '')]))
		expect(byProp['max-width']).toBe('none')
		expect(byProp['white-space']).toBe('nowrap')
		expect(onLabels.filter((d) => d.prop === 'text-overflow' || d.prop === 'overflow')).toEqual([])
	})

	// @spec openspec/specs/menu-labels/spec.md#scenario-labels-on-narrow-viewport
	it('keeps an entry at its natural width on a narrow header', () => {
		const entry = declarations(labels).filter((d) => d.selectors.includes('#header nav.app-menu .app-menu-entry'))
		const byProp = Object.fromEntries(entry.map((d) => [d.prop, d.value.replace(/\s*!important/, '')]))
		expect(byProp['flex-shrink']).toBe('0')
		expect(byProp.width).toBe('auto')
	})

	it('hides no label behind a media query, so a narrow viewport only overflows', () => {
		const inMedia = declarations(labels).filter((d) => d.atRule === 'media')
		expect(inMedia).toEqual([])
	})
})

describe('menu-labels: independent of the hide-slogan stylesheet', () => {
	// @spec openspec/specs/menu-labels/spec.md#scenario-both-features-enabled-simultaneously
	it('hide-slogan touches only the guest footer, never the header menu', () => {
		const selectors = declarations(slogan).flatMap((d) => d.selectors)
		expect(selectors.length).toBeGreaterThan(0)
		for (const selector of selectors) {
			expect(selector).toMatch(/footer\.guest-box/)
			expect(selector).not.toMatch(/app-menu|#header/)
		}
	})

	// @spec openspec/specs/menu-labels/spec.md#scenario-only-menu-labels-enabled
	it('show-menu-labels touches only the header menu and its popover, never the login footer', () => {
		const selectors = declarations(labels).flatMap((d) => d.selectors)
		for (const selector of selectors) {
			expect(selector).toMatch(/app-menu|app-item/)
			expect(selector).not.toMatch(/guest-box|body-login/)
		}
	})
})
