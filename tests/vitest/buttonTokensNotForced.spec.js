/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The nldesign layer hands the button weight to buttons as a token, never as a
 * forced value, so a component rule that sets its own weight still wins.
 *
 * @spec openspec/specs/button-tokens-not-forced/spec.md#scenario-a-component-draws-its-own-button-weight
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const LAYER = ['defaults', 'overrides', 'theme']

const read = (name) =>
	fs.readFileSync(
		path.resolve(__dirname, '../../css/systems/nldesign/', `${name}.css`),
		'utf8',
	)

const isButtonRule = (selector) => /button|\.btn\b|\.action-item/i.test(selector)

describe('button weight is a token, not a forced value', () => {
	it('no button rule of the nldesign layer forces a font weight', () => {
		const forced = []
		for (const name of LAYER) {
			postcss.parse(read(name)).walkDecls('font-weight', (decl) => {
				if (decl.important && isButtonRule(decl.parent.selector || '')) {
					forced.push(`${name}: ${decl.parent.selector} ${decl.value}`)
				}
			})
		}
		expect(forced).toEqual([])
	})

	it('hands the weight to NcButton through the control weight variable', () => {
		const overrides = read('overrides')
		expect(overrides).toMatch(
			/--font-weight-element:\s*var\(--nldesign-font-weight-element\)/,
		)
		expect(read('defaults')).toMatch(/--nldesign-font-weight-element:\s*\d+/)
	})
})
