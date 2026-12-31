/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A complete token set, rijkshuisstijl as the example, declares the primary
 * colour and its text colour itself instead of leaving them to defaults.css, and every --nldesign-* variable
 * it sets is one defaults.css defines.
 *
 * @spec openspec/specs/token-sets/spec.md#scenario-complete-token-set
 */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '..', '..')

/**
 * The custom properties a stylesheet declares, by name.
 *
 * @param {string} rel The path from the app root.
 * @return {Map<string, string>} Name to the last declared value.
 */
function properties(rel) {
	const out = new Map()
	postcss.parse(readFileSync(join(ROOT, rel), 'utf8')).walkDecls((d) => {
		if (d.prop.startsWith('--')) out.set(d.prop, d.value.trim())
	})
	return out
}

const defaults = properties('css/systems/nldesign/defaults.css')
const rijks = properties('css/tokens/rijkshuisstijl.css')

describe('a complete token set loaded after defaults.css', () => {
	// @spec openspec/specs/token-sets/spec.md#scenario-complete-token-set
	it('declares the primary colour itself, in the value the organisation uses', () => {
		expect(defaults.has('--nldesign-color-primary')).toBe(true)
		expect(rijks.get('--nldesign-color-primary')).toMatch(/^#[0-9a-f]{6}$/i)
	})

	it('declares the text colour on the primary colour itself', () => {
		expect(rijks.get('--nldesign-color-primary-text')).toBeTruthy()
		expect(defaults.has('--nldesign-color-primary-text')).toBe(true)
	})

	it('sets no --nldesign-* variable that defaults.css does not define', () => {
		const unknown = [...rijks.keys()].filter(
			(n) => /^--nldesign-/.test(n) && !defaults.has(n),
		)
		expect(unknown).toEqual([])
	})
})
