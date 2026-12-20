/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A token set brings its own heading size. The level 1 heading of the
 * workspace is sized by `--nldesign-component-heading-1-font-size`
 * (systems/nldesign/theme.css), which the Utrecht bridge reads from the set's
 * `--utrecht-heading-1-font-size` and otherwise from the design system
 * default. Resolved here over the shipped stylesheets in their cascade order
 * (defaults, bridge, then the set's own file), so the KVK set's 36px and
 * Rijkshuisstijl's 2.5rem are read from the files, not restated.
 *
 * @spec openspec/specs/token-editor-ui/spec.md#requirement-font-family-size-and-weight-come-from-the-house-style
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const SIZE = '--nldesign-component-heading-1-font-size'

/** The custom properties a stylesheet declares on :root, last one wins. */
function rootDeclarations(rel) {
	const out = {}
	postcss.parse(read(rel)).walkRules((rule) => {
		if (rule.selector.trim() !== ':root') {
			return
		}
		rule.walkDecls(/^--/, (decl) => {
			out[decl.prop] = decl.value.replace(/\s+/g, ' ').trim()
		})
	})
	return out
}

/** A value with every var() resolved against the declarations, using its fallback where unset. */
function resolve(value, declared, depth = 0) {
	expect(depth).toBeLessThan(20)
	const match = /var\(\s*(--[\w-]+)\s*(?:,\s*(.*))?\)\s*$/.exec(value.trim())
	if (match === null) {
		return value.trim()
	}
	if (declared[match[1]] !== undefined) {
		return resolve(declared[match[1]], declared, depth + 1)
	}
	expect(match[2], match[1] + ' is unset and has no fallback').toBeDefined()
	return resolve(match[2], declared, depth + 1)
}

/** The level 1 heading size a page wearing this set gets. */
function headingSize(setId) {
	const declared = {
		...rootDeclarations('css/systems/nldesign/defaults.css'),
		...rootDeclarations('css/systems/nldesign/utrecht-bridge.css'),
		...rootDeclarations('css/tokens/' + setId + '.css'),
	}
	return resolve('var(' + SIZE + ')', declared)
}

describe('a token set brings its own heading size', () => {
	it('sizes the workspace level 1 heading from the component token', () => {
		const h1 = []
		postcss.parse(read('css/systems/nldesign/theme.css')).walkRules((rule) => {
			if (/(^|,)\s*h1\b/.test(rule.selector)) {
				rule.walkDecls('font-size', (decl) => h1.push(decl.value))
			}
		})
		expect(h1).toContain('var(' + SIZE + ')')
	})

	it('wears both sets on the NL Design System bridge', () => {
		const sets = JSON.parse(read('token-sets.json'))
		for (const id of ['kvk', 'rijkshuisstijl']) {
			const set = sets.find((entry) => entry.id === id)
			expect(set, id).toBeDefined()
			expect(set.design_system ?? 'nldesign', id).toBe('nldesign')
		}
		const systems = JSON.parse(read('design-systems.json'))
		expect(
			systems.find((system) => system.id === 'nldesign').stylesheets,
		).toEqual(
			expect.arrayContaining([
				'systems/nldesign/defaults',
				'systems/nldesign/utrecht-bridge',
				'systems/nldesign/theme',
			]),
		)
	})

	it('gives the KVK set its declared 36px', () => {
		expect(rootDeclarations('css/tokens/kvk.css')).toHaveProperty(
			'--utrecht-heading-1-font-size',
		)
		expect(headingSize('kvk')).toBe('36px')
	})

	it('gives Rijkshuisstijl, which declares no heading size, the design system default of 2.5rem', () => {
		const declared = rootDeclarations('css/tokens/rijkshuisstijl.css')
		expect(declared).not.toHaveProperty('--utrecht-heading-1-font-size')
		expect(declared).not.toHaveProperty(SIZE)
		expect(headingSize('rijkshuisstijl')).toBe('2.5rem')
	})
})
