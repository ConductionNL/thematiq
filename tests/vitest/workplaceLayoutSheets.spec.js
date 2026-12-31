/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The small stylesheets of the light workplace layout, read from the files a
 * page loads: the navigation width, the soft active entry, the login
 * watermark switch.
 *
 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-width-stylesheet-reads-the-inline-variable-only
 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-soft-entry-is-the-accent-on-its-tint-the-primary-otherwise
 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-watermark-switch-takes-the-mark-off-the-layout-sheets-pseudo-element
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const noComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const read = (rel) => noComments(fs.readFileSync(path.join(ROOT, rel), 'utf8'))

/** Every `property: value` declaration of a stylesheet, as [property, value]. */
const declarations = (css) =>
	[...css.matchAll(/(?:^|[{;\s])((?:--)?[a-z-]+)\s*:\s*([^;{}]+?)\s*(?=[;}])/g)]
		.filter(
			([, property]) => !/^(hover|focus|not|is|where|active)$/.test(property),
		)
		.map(([, property, value]) => [property, value])

describe('The navigation width sheet', () => {
	const css = read('css/navigation-width.css')

	it('reads --thematiq-navigation-width in every value and names no pixel literal', () => {
		const values = declarations(css)
		expect(values.length).toBeGreaterThan(4)
		for (const [property, value] of values) {
			expect(value, property).toContain('--thematiq-navigation-width')
			expect(value, property).not.toMatch(/\d+px/)
		}
	})
})

describe('The soft active entry', () => {
	const css = read('css/navigation-active-soft.css')

	it('grounds the entry on the accent tint, the primary tint as fallback', () => {
		expect(css).toMatch(
			/background-color:\s*var\(\s*--nldesign-color-accent-light,\s*var\(--nldesign-color-primary-light,/,
		)
	})

	it('sets its label in the accent text colour at weight 600, the primary as fallback', () => {
		expect(css).toMatch(/font-weight:\s*600/)
		expect(css).toMatch(
			/color:\s*var\(\s*--nldesign-color-accent-text,[\s\S]*?--nldesign-color-primary,/,
		)
	})

	it('hides the leading bar and names no colour literal', () => {
		expect(css).toMatch(
			/\.active::before[^{]*\{[^}]*display:\s*none\s*!important/,
		)
		expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i)
	})
})

describe('The login watermark switch', () => {
	it("addresses the layout sheet's pseudo-element and clears its content and image, !important", () => {
		const layout = read('css/workplace-layout.css')
		const off = read('css/login-watermark-off.css')
		const selector = 'body#body-login::before'
		expect(layout).toContain(`${selector} {`)
		expect(off).toContain(`${selector} {`)
		expect(off).toMatch(/content:\s*none\s*!important/)
		expect(off).toMatch(/background-image:\s*none\s*!important/)
	})
})
