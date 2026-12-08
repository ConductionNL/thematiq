/**
 * The Role select of the Upload font card keeps core's chevron (#2593): core
 * draws it as the select's background image, so no rule for the select may
 * use the `background` shorthand, which clears that image.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/custom-fonts/spec.md
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const rulesFor = (file, selector) => {
	const css = readFileSync(resolve(__dirname, '../../css', file), 'utf8')
	return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
		.filter(([, selectors]) =>
			selectors.split(',').some((part) => part.trim().endsWith(selector)),
		)
		.map(([, , body]) => body)
}

describe('Role select on Typefaces', () => {
	it('sets only the background colour, never the shorthand', () => {
		const bodies = [
			...rulesFor('admin.css', '#nldesign-font-role'),
			...rulesFor('admin-panels.css', '.thematiq-fonts-panel__field select'),
		]
		expect(bodies.length).toBeGreaterThan(1)
		for (const body of bodies) {
			expect(body).not.toMatch(/(^|[\s;])background\s*:/)
			expect(body).not.toMatch(/background-image\s*:/)
		}
		expect(bodies.join('')).toMatch(
			/background-color:\s*var\(--color-main-background\)/,
		)
	})
})
