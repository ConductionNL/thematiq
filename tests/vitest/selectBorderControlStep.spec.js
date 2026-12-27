/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A select's edge is the control border: the nldesign defaults give the select
 * border token the control border step, and the Utrecht bridge falls back to
 * it. A set that sets no select border of its own, like Zuiddrecht, therefore
 * draws a select edge equal to a text box's.
 *
 * @spec openspec/specs/nldesign-select-border-control-step/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const SELECT = '--nldesign-component-form-select-border-color'
const CONTROL = '--nldesign-color-border-dark'

/**
 * The value a stylesheet gives a custom property, from its first declaration.
 *
 * @param {string} rel The stylesheet, relative to the app root.
 * @param {string} prop The custom property.
 * @return {string|null} The raw value, or null when it is not declared.
 */
function declared(rel, prop) {
	let value = null
	postcss.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8')).walkDecls(prop, (decl) => {
		value ??= decl.value.replace(/\s+/g, ' ').trim()
	})
	return value
}

describe("a select's edge is the control border", () => {
	it('is the control border token in the nldesign defaults', () => {
		expect(declared('css/systems/nldesign/defaults.css', SELECT)).toBe(`var(${CONTROL})`)
	})

	it("is the control border as the Utrecht bridge's fallback", () => {
		expect(declared('css/systems/nldesign/utrecht-bridge.css', SELECT)).toMatch(
			new RegExp(`,\\s*var\\(${CONTROL}\\)(\\s*\\))+$`),
		)
	})

	it('is left to those defaults by Zuiddrecht, whose control border is rgb(130, 138, 149)', () => {
		expect(declared('css/tokens/zuiddrecht.css', SELECT)).toBeNull()
		expect(declared('css/tokens/zuiddrecht.css', CONTROL)).toBe('#828A95')
	})
})
