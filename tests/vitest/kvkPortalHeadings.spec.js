/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The kvk portal's headings: the public bridge reads the set's website
 * heading tokens before the face and colour it uses for the workplace, so a
 * kvk portal sets every heading level in Ciutadella (Roboto behind it) and
 * in the petrol #00526e. Resolves the shipped bridge against the shipped
 * kvk tokens, var() by var().
 *
 * @spec openspec/specs/token-sets/spec.md
 */
import { describe, expect, it } from 'vitest'
import * as fs from 'fs'
import * as path from 'path'

const ROOT = path.resolve(__dirname, '..', '..')

/**
 * The first declaration of every custom property in a sheet.
 *
 * @param {string} file The sheet, relative to the app.
 * @return {Map<string, string>} Name to value.
 */
function declarations(file) {
	const css = fs
		.readFileSync(path.join(ROOT, file), 'utf8')
		.replace(/\/\*[\s\S]*?\*\//g, '')
	const out = new Map()
	for (const m of css.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+);/g)) {
		if (!out.has(m[1])) {
			out.set(m[1], m[2].replace(/\s+/g, ' ').trim())
		}
	}
	return out
}

/**
 * A value with every var() replaced by what it resolves to.
 *
 * @param {string} value The value.
 * @param {Map<string, string>} scope The declared properties.
 * @param {number} depth Guard against a cycle.
 * @return {string} The resolved value.
 */
function resolve(value, scope, depth = 0) {
	expect(depth).toBeLessThan(20)
	const at = value.indexOf('var(')
	if (at === -1) {
		return value
	}
	let level = 0
	let end = at + 4
	for (; end < value.length; end++) {
		if (value[end] === '(') {
			level++
		} else if (value[end] === ')') {
			if (level === 0) {
				break
			}
			level--
		}
	}
	const inner = value.slice(at + 4, end)
	const comma = inner.indexOf(',')
	const name = (comma === -1 ? inner : inner.slice(0, comma)).trim()
	const fallback = comma === -1 ? '' : inner.slice(comma + 1).trim()
	const replaced = scope.has(name)
		? resolve(scope.get(name), scope, depth + 1)
		: resolve(fallback, scope, depth + 1)
	return resolve(
		value.slice(0, at) + replaced + value.slice(end + 1),
		scope,
		depth + 1,
	)
}

const bridge = declarations('css/public-bridge.css')
const kvk = declarations('css/tokens/kvk.css')

describe("the kvk portal's headings", () => {
	const scope = new Map([...bridge, ...kvk])

	it.each([1, 2, 3, 4, 5, 6])(
		'sets heading level %i in Ciutadella, Roboto behind it, in #00526e',
		(level) => {
			const family = resolve(
				bridge.get(`--utrecht-heading-${level}-font-family`),
				scope,
			)
			const colour = resolve(
				bridge.get(`--utrecht-heading-${level}-color`),
				scope,
			)
			const faces = family.split(',').map((f) => f.trim())
			expect(faces[0]).toBe('Ciutadella')
			expect(faces[1]).toBe('Roboto')
			expect(colour.toLowerCase()).toBe('#00526e')
		},
	)

	it('keeps the workplace face and text colour for a set that names neither', () => {
		const plain = new Map(
			[...scope].filter(
				([name]) =>
					name !== '--nldesign-website-heading-color'
					&& name !== '--nldesign-website-heading-font-family',
			),
		)
		expect(resolve(bridge.get('--utrecht-heading-1-color'), plain)).toBe(
			resolve('var(--thematiq-website-text)', plain),
		)
		expect(resolve(bridge.get('--utrecht-heading-1-font-family'), plain)).toBe(
			resolve(
				'var(--nldesign-component-heading-font-family, var(--nldesign-font-family, system-ui, sans-serif))',
				plain,
			),
		)
	})
})
