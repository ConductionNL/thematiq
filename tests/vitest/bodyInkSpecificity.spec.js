/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The nldesign layer sets the body text colour on `body` alone, with zero
 * specificity and without `!important`, so a component's own text colour
 * outranks the inherited one.
 *
 * @spec openspec/specs/body-ink-zero-specificity/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const DIR = path.resolve(__dirname, '../../css/systems/nldesign')

/**
 * Every `color` declaration on a rule that targets the body element itself.
 *
 * @return {Array<{file: string, selector: string, important: boolean}>} The declarations.
 */
function bodyColourDeclarations() {
	const found = []
	for (const file of fs.readdirSync(DIR).filter((name) => name.endsWith('.css'))) {
		const root = postcss.parse(fs.readFileSync(path.join(DIR, file), 'utf8'))
		root.walkRules((rule) => {
			const targetsBody = rule.selectors.some((selector) =>
				['body', ':where(body)'].includes(selector.trim()),
			)
			if (!targetsBody) {
				return
			}
			rule.walkDecls('color', (decl) => {
				found.push({
					file,
					selector: rule.selector.trim(),
					important: decl.important === true,
				})
			})
		})
	}
	return found
}

describe('the body text colour is inherited, never forced', () => {
	const declarations = bodyColourDeclarations()

	it('is set once, on :where(body)', () => {
		expect(declarations.map((d) => d.selector)).toEqual([':where(body)'])
	})

	it('carries no !important', () => {
		expect(declarations.filter((d) => d.important)).toEqual([])
	})
})
