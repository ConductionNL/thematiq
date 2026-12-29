/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The amsterdam token set declares Amsterdam blue as its primary colour on
 * :root, and the derived primary tokens of the set are declared beside it.
 *
 * @spec openspec/specs/css-architecture/spec.md#scenario-organization-colors-applied
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const dir = path.dirname(fileURLToPath(import.meta.url))
const file = path.resolve(dir, '../../css/tokens/amsterdam.css')

/** Collect the custom properties a set declares on :root, last one wins. */
function rootTokens() {
	const tokens = {}
	postcss.parse(fs.readFileSync(file, 'utf8')).walkRules((rule) => {
		if (rule.selector.trim() !== ':root') {
			return
		}
		rule.walkDecls(/^--nldesign-/, (decl) => {
			tokens[decl.prop] = decl.value.trim().toLowerCase()
		})
	})
	return tokens
}

describe('amsterdam token set primary colour', () => {
	it('resolves --nldesign-color-primary to Amsterdam blue on :root', () => {
		expect(rootTokens()['--nldesign-color-primary']).toBe('#004699')
	})

	it('declares the primary text and hover colours beside it', () => {
		const tokens = rootTokens()
		expect(tokens['--nldesign-color-primary-text']).toBe('#ffffff')
		expect(tokens['--nldesign-color-primary-hover']).toBe('#003677')
	})
})
