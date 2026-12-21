/**
 * The component-scope layer is safe under a design system that knows
 * nothing about it: the layer declares no component token, and the design
 * systems that do not take part declare none either, so every scope rule
 * falls back to its captured global.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/component-tokens/spec.md#the-layer-is-safe-under-a-design-system-that-knows-nothing-about-it
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '../..')
const read = (file) => readFileSync(resolve(root, file), 'utf8')

const mapping = JSON.parse(read('scripts/mapping/component-tokens.json'))
const componentTokens = new Set(
	Object.values(mapping.components).flatMap((c) => Object.keys(c.tokens)),
)
const paintedWithoutFallback = new Set(
	Object.values(mapping.components).flatMap((c) =>
		Object.entries(c.tokens)
			.filter(([, spec]) => spec.paint && !('fallback' in spec.paint))
			.map(([name]) => name),
	),
)
const designSystems = Object.fromEntries(
	JSON.parse(read('design-systems.json')).map((ds) => [ds.id, ds]),
)
const scopes = read('css/component-scopes.css')

/** The scope layer without its comments. */
const body = () => scopes.replace(/\/\*[\s\S]*?\*\//g, '')

/** The values the scope layer gives one custom property. */
function declarationsOf(name) {
	return [...body().matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)]
		.filter(([, n]) => n === name)
		.map(([, , v]) => v.replace(/\s+/g, ''))
}

/** Every custom property a stylesheet declares (strips comments first). */
function declared(css) {
	const body = css.replace(/\/\*[\s\S]*?\*\//g, '')
	return [...body.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((m) => m[1])
}

/** The component tokens a design system's own stylesheets declare. */
function componentTokensOf(id) {
	const system = designSystems[id]
	return (system.stylesheets || [])
		.flatMap((sheet) => declared(read('css/' + sheet + '.css')))
		.filter((name) => componentTokens.has(name))
}

describe('component scopes under a design system that knows nothing about them', () => {
	it('reads component tokens the mapping names', () => {
		expect(componentTokens.size).toBeGreaterThan(100)
		for (const token of componentTokens) {
			expect(token.startsWith(mapping.componentPrefix)).toBe(true)
		}
	})

	it('declares a component token in the scope layer only as a chain that ends at the captured global', () => {
		const own = [
			...body().matchAll(/(--nldesign-component-[a-z0-9-]+)\s*:\s*([^;]+);/g),
		].filter(([, name]) => componentTokens.has(name))
		expect(own.length).toBeGreaterThan(0)
		for (const [, name, value] of own) {
			const compact = value.replace(/\s+/g, '')
			const chain = compact.match(
				/^var\(--nldesign-component-[a-z0-9-]+,var\((--thematiq-(?:global|alias)-[a-z0-9-]+)\)\)$/,
			)
			expect(chain, name + ': ' + compact).not.toBeNull()
			// An alias is the token's own value captured on body, so under a
			// system that declares nothing it is as undefined as the token.
			if (chain[1].startsWith('--thematiq-alias-')) {
				expect(chain[1]).toBe('--thematiq-alias-' + name.slice(2))
				expect(declarationsOf(chain[1])).toEqual(['var(' + name + ')'])
			}
		}
	})

	it.each(['none', 'summer-breeze', 'high-contrast'])(
		'leaves every component token undefined under %s',
		(id) => {
			expect(designSystems[id], id + ' is a design system').toBeTruthy()
			expect(componentTokensOf(id)).toEqual([])
		},
	)

	it('falls back in every scope rule that reads a component token, so an undefined token is the global', () => {
		const rules = [...body().matchAll(/([a-z0-9-]+)\s*:\s*([^;{}]+);/g)].filter(
			([, name]) =>
				!name.startsWith('--thematiq-alias-')
				&& !name.startsWith('--thematiq-contrast-'),
		)
		let reads = 0
		for (const [, name, value] of rules) {
			for (const [, token, comma] of value.matchAll(
				/var\(\s*(--nldesign-component-[a-z0-9-]+)\s*(,?)/g,
			)) {
				reads++
				expect(componentTokens.has(token), token).toBe(true)
				if (paintedWithoutFallback.has(token)) {
					continue
				}
				expect(comma, name + ' reads ' + token + ' without a fallback').toBe(
					',',
				)
			}
		}
		expect(reads).toBeGreaterThan(100)
	})

	it('paints without a fallback only where the invalid value computes to stock', () => {
		// `border: 1px solid var(<undefined>) !important` is invalid at
		// computed-value time, so the border computes to its initial `none`:
		// core's .guest-box declares no border, so that is stock. Any other
		// token painted without a fallback needs the same check by hand.
		expect([...paintedWithoutFallback]).toEqual([
			'--nldesign-component-login-box-border-color',
		])
	})

	it('reads a contrast helper, which is invalid while its token is undefined, only with a fallback', () => {
		const helpers = new Set(
			[...body().matchAll(/(--thematiq-contrast-[a-z0-9-]+)\s*:/g)].map(
				(m) => m[1],
			),
		)
		expect(helpers.size).toBeGreaterThan(0)
		for (const helper of helpers) {
			const reads = [
				...body().matchAll(
					new RegExp('var\\(\\s*' + helper + '\\s*(,?)', 'g'),
				),
			]
			expect(reads.length, helper + ' is read').toBeGreaterThan(0)
			for (const [, comma] of reads) {
				expect(comma, helper + ' read without a fallback').toBe(',')
			}
		}
	})
})
