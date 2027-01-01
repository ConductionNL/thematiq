/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The footer logo takes its own size only from a set that declares one (the kvk
 * board's 116x32). Another set, zuiddrecht, declares none, so the bridge draws
 * the footer logo at the size of that set's header logo, as before.
 *
 * @spec openspec/specs/kvk-token-set/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')

/**
 * Custom properties declared anywhere in a stylesheet.
 *
 * @param {string} rel Path of the stylesheet from the app root.
 * @return {Record<string, string>} Property to raw value, the last declaration winning.
 */
function declarations(rel) {
	const props = {}
	postcss
		.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'))
		.walkDecls(/^--/, (d) => {
			props[d.prop] = d.value.replace(/\s+/g, ' ')
		})
	return props
}

/**
 * Resolve a value the way a page does: `var(--x, fallback)` is the set's value of
 * `--x` over the bridge's, else the fallback, followed until a literal is left.
 *
 * @param {string} value A declared value.
 * @param {Record<string, string>} bridge The public bridge's declarations.
 * @param {Record<string, string>} set The set's declarations.
 * @return {string} The literal value.
 */
function resolveValue(value, bridge, set) {
	const text = value.trim()
	if (!text.startsWith('var(') || !text.endsWith(')')) {
		return text
	}
	const body = text.slice(4, -1)
	const comma = body.indexOf(',')
	const name = (comma === -1 ? body : body.slice(0, comma)).trim()
	const fallback = comma === -1 ? '' : body.slice(comma + 1)
	const declared = set[name] ?? bridge[name]
	return resolveValue(declared ?? fallback, bridge, set)
}

/**
 * Resolve a property on a set over the bridge.
 *
 * @param {string} name The custom property.
 * @param {Record<string, string>} bridge The public bridge's declarations.
 * @param {Record<string, string>} set The set's declarations.
 * @return {string} The literal value.
 */
function resolve(name, bridge, set) {
	return resolveValue(set[name] ?? bridge[name], bridge, set)
}

describe('footer logo size on a set without its own footer size', () => {
	const bridge = declarations('css/public-bridge.css')
	const zuiddrecht = declarations('css/tokens/zuiddrecht.css')
	const kvk = declarations('css/tokens/kvk.css')

	it('is declared by kvk alone, at the board size', () => {
		expect(zuiddrecht['--nldesign-website-footer-logo-height']).toBeUndefined()
		expect(zuiddrecht['--nldesign-website-footer-logo-width']).toBeUndefined()
		expect(kvk['--conduction-logo-footer-block-size']).toContain('32px')
		expect(kvk['--conduction-logo-footer-inline-size']).toContain('116px')
	})

	it("gives the zuiddrecht footer logo its header logo's size", () => {
		const header = {
			height: resolve(
				'--conduction-logo-header-block-size',
				bridge,
				zuiddrecht,
			),
			width: resolve(
				'--conduction-logo-header-inline-size',
				bridge,
				zuiddrecht,
			),
		}
		expect(header).toEqual({ height: '50px', width: '234px' })
		expect(
			resolve('--conduction-logo-footer-block-size', bridge, zuiddrecht),
		).toBe(header.height)
		expect(
			resolve('--conduction-logo-footer-inline-size', bridge, zuiddrecht),
		).toBe(header.width)
	})
})
