/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * How the layers hand a token to Nextcloud: a mapped variable is overridden from
 * its token, a token without an organisation value keeps its default, an
 * organisation value wins over it, and the design system lists its sheets in
 * the order they load. Read from the files a page loads.
 *
 * @spec openspec/specs/nextcloud-variable-mapping/spec.md#scenario-mapped-variable
 * @spec openspec/specs/nextcloud-variable-mapping/spec.md#scenario-token-has-no-organization-specific-override
 * @spec openspec/specs/nextcloud-variable-mapping/spec.md#scenario-token-is-overridden-by-organization
 * @spec openspec/specs/nextcloud-variable-mapping/spec.md#scenario-new-nldesign-token-is-added
 * @spec openspec/specs/nextcloud-variable-mapping/spec.md#scenario-css-files-load-in-correct-order
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const defaults = read('css/systems/nldesign/defaults.css')
const overrides = read('css/systems/nldesign/overrides.css')
const tokenSets = fs
	.readdirSync(path.join(ROOT, 'css/tokens'))
	.filter((f) => f.endsWith('.css'))

/** The value a stylesheet gives a custom property, the first declaration. */
const valueOf = (css, name) =>
	css.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1].trim()

describe('A mapped variable', () => {
	it('is overridden from its --nldesign token, with !important', () => {
		const mapped = [
			...overrides.matchAll(/^\s*(--color-[\w-]+):\s*([^;]+);/gm),
		].filter((m) => m[2].includes('var(--nldesign-'))
		expect(mapped.length).toBeGreaterThan(20)
		const loose = mapped
			.filter((m) => !/!important\s*$/.test(m[2]))
			.map((m) => m[1])
		expect(loose).toEqual([])
	})
})

describe('A token with and without an organisation value', () => {
	it('keeps the default of defaults.css when a set does not define it', () => {
		const without = tokenSets.filter(
			(f) => !read(`css/tokens/${f}`).includes('--nldesign-color-favorite:'),
		)
		expect(without.length).toBeGreaterThan(0)
		expect(valueOf(defaults, '--nldesign-color-favorite')).toBe('#e17000')
	})

	it("takes the set's value over the default when a set defines it", () => {
		const amsterdam = read('css/tokens/amsterdam.css')
		expect(valueOf(amsterdam, '--nldesign-color-primary')).toBe('#004699')
		expect(valueOf(defaults, '--nldesign-color-primary')).not.toBe('#004699')
	})
})

describe('The defaults layer', () => {
	it('declares a default for every token the overrides layer maps a Nextcloud variable from', () => {
		const declared = new Set(
			[...defaults.matchAll(/(--nldesign-[\w-]+):/g)].map((m) => m[1]),
		)
		// A bare var(--nldesign-x) has no fallback, so the default is what a
		// set that leaves the token out resolves to. Tokens read with a
		// fallback are optional by design.
		const read = new Set(
			[
				...overrides.matchAll(
					/^\s*--[\w-]+:\s*var\((--nldesign-[\w-]+)\)\s*!important/gm,
				),
			].map((m) => m[1]),
		)
		expect(read.size).toBeGreaterThan(20)
		const missing = [...read].filter((t) => !declared.has(t))
		expect(missing).toEqual([])
	})
})

describe('The design system lists its stylesheets in load order', () => {
	it('puts fonts, defaults, the utrecht bridge, theme, overrides and element overrides in that order', () => {
		const systems = JSON.parse(read('design-systems.json'))
		const nldesign = systems.find((s) => s.id === 'nldesign')
		expect(nldesign.stylesheets).toEqual([
			'systems/nldesign/fonts',
			'systems/nldesign/defaults',
			'systems/nldesign/utrecht-bridge',
			'systems/nldesign/theme',
			'systems/nldesign/overrides',
			'systems/nldesign/element-overrides',
		])
	})
})
