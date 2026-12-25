/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Reduced motion still wins over a slow "Animation fast": the design system's
 * reduced-motion block silences the primary button with `none !important`, and
 * it comes after every rule that sets a transition, so equal specificity and
 * later source order decide for it.
 *
 * @spec openspec/specs/token-editor-ui/spec.md
 */

import { describe, it, expect } from 'vitest'
import * as fs from 'fs'
import * as path from 'path'

const FILE = path.resolve(__dirname, '../../css/systems/nldesign/theme.css')
const MEDIA = '@media (prefers-reduced-motion: reduce)'

const source = fs.readFileSync(FILE, 'utf8')
const at = source.lastIndexOf(MEDIA)
const block = source.slice(at)
const before = source.slice(0, at).replace(/\/\*[\s\S]*?\*\//g, '')

describe('reduced motion in the design system theme', () => {
	it('puts the block after every rule that sets a transition or an animation', () => {
		expect(at).toBeGreaterThan(-1)
		expect(before).toMatch(/transition\s*:/)
		expect(source.indexOf(MEDIA)).toBe(at)
	})

	it('silences the primary button and its text, in the app and on the login page', () => {
		const open = block.indexOf('{')
		const inner = block.indexOf('{', open + 1)
		const selectors = block
			.slice(open + 1, inner)
			.split(',')
			.map((selector) => selector.replace(/\s+/g, ' ').trim())
		const reset = block.slice(inner)
		expect(selectors).toContain('#body-login .button-vue--vue-primary')
		expect(selectors).toContain('.button-vue:not(.action-button)')
		expect(selectors).toContain(
			'.button-vue:not(.action-button) .button-vue__text',
		)
		expect(reset).toMatch(/transition\s*:\s*none\s*!important/)
		expect(reset).toMatch(/animation\s*:\s*none\s*!important/)
	})
})
