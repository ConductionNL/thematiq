/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The NL Design font reaches every element by inheritance from the body
 * (Layer 5), plus the five form controls that take their font from the
 * browser's own stylesheet instead (Layer 7). No layer sets the font on a
 * universal selector, which would clobber icon fonts and code editors
 * (ADR-CSS-001).
 *
 * @spec openspec/specs/css-architecture/spec.md
 */
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'

const ROOT = path.resolve(__dirname, '..', '..')
const SYSTEM = 'css/systems/nldesign'
const FONT = 'var(--nldesign-font-family)'

/**
 * Every font-family declaration of a sheet with the selectors of its rule.
 *
 * @param {string} rel Sheet path, relative to the app root.
 * @return {Array<{selectors: string[], value: string, important: boolean}>} The declarations.
 */
function fontDeclarations(rel) {
	const out = []
	postcss
		.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'))
		.walkDecls('font-family', (decl) => {
			if (decl.parent.type !== 'rule') {
				return
			}
			out.push({
				selectors: decl.parent.selectors.map((s) => s.trim()),
				value: decl.value,
				important: decl.important,
			})
		})
	return out
}

describe('the NL Design font family reach', () => {
	// @spec openspec/specs/css-architecture/spec.md#scenario-font-family-forced-on-all-elements
	it('sets the font on the body and the app containers in Layer 5', () => {
		const body = fontDeclarations(`${SYSTEM}/theme.css`).find(
			(d) => d.value === FONT && d.selectors.includes('body'),
		)
		expect(body).toBeDefined()
		expect(body.selectors).toEqual(
			expect.arrayContaining([
				'body',
				'#body-user',
				'#body-login',
				'#body-public',
				'#app',
				'#content',
				'.app-content',
			]),
		)
	})

	it('sets the font on exactly the five form control types in Layer 7, without !important', () => {
		const set = fontDeclarations(`${SYSTEM}/element-overrides.css`).filter(
			(d) => d.value === FONT,
		)
		expect(set).toHaveLength(1)
		expect([...set[0].selectors].sort()).toEqual([
			'button',
			'input',
			'label',
			'select',
			'textarea',
		])
		expect(set[0].important === true).toBe(false)
	})

	it('sets no font on a universal or wildcard descendant selector in any layer', () => {
		for (const file of fs.readdirSync(path.join(ROOT, SYSTEM))) {
			if (!file.endsWith('.css')) {
				continue
			}
			for (const decl of fontDeclarations(`${SYSTEM}/${file}`)) {
				for (const selector of decl.selectors) {
					// A `*` inside :not() excludes descendants; it targets nothing.
					const target = selector.replace(/:not\([^()]*\)/g, '')
					expect(target, `${file}: ${selector}`).not.toMatch(
						/(^|[\s>+~])\*(?![=\]])/,
					)
				}
			}
		}
	})
})
