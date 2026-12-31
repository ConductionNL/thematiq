/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The shipped catalogue of token sets, read from `css/tokens/` and
 * `token-sets.json`: which sets exist, that the manifest and the files agree,
 * and what a complete set declares.
 *
 * @spec openspec/specs/token-sets/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const MANIFEST = JSON.parse(read('token-sets.json'))
const FILES = fs
	.readdirSync(path.join(ROOT, 'css/tokens'))
	.filter((file) => file.endsWith('.css'))
	.map((file) => file.slice(0, -'.css'.length))

/** The `:root` custom properties of one token file. */
function rootTokens(id) {
	const tokens = {}
	postcss.parse(read(`css/tokens/${id}.css`)).walkRules(':root', (rule) => {
		rule.walkDecls(/^--/, (decl) => {
			tokens[decl.prop] = decl.value.trim()
		})
	})
	return tokens
}

describe('the shipped token set catalogue', () => {
	// @spec openspec/specs/token-sets/spec.md#scenario-all-required-token-sets-present
	it('contains the core sets and at least 40 token files', () => {
		for (const id of [
			'rijkshuisstijl',
			'amsterdam',
			'utrecht',
			'rotterdam',
			'denhaag',
			'nextcloud',
			'lasuite',
		]) {
			expect(FILES, id).toContain(id)
		}
		expect(FILES.length).toBeGreaterThanOrEqual(40)
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-token-sets-include-major-dutch-municipalities
	it('includes the major Dutch municipalities and the government organisations', () => {
		for (const id of [
			'amsterdam',
			'rotterdam',
			'denhaag',
			'utrecht',
			'groningen',
			'nijmegen',
			'leiden',
			'tilburg',
			'zwolle',
			'haarlem',
			'rijkshuisstijl',
			'duo',
			'vng',
		]) {
			expect(FILES, id).toContain(id)
		}
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-token-set-count-matches-manifest
	it('gives every manifest entry a CSS file', () => {
		for (const entry of MANIFEST) {
			expect(FILES, entry.id).toContain(entry.id)
		}
	})

	it('has one manifest entry per id and a name for each', () => {
		const ids = MANIFEST.map((entry) => entry.id)
		expect(new Set(ids).size).toBe(ids.length)
		for (const entry of MANIFEST) {
			expect(typeof entry.name, entry.id).toBe('string')
			expect(entry.name.length, entry.id).toBeGreaterThan(0)
		}
	})

	it('declares the design system of a set in the manifest, and the stock set draws none', () => {
		const known = new Set(
			JSON.parse(read('design-systems.json')).map((system) => system.id),
		)
		for (const entry of MANIFEST) {
			if (entry.design_system !== undefined) {
				expect(
					known.has(entry.design_system),
					`${entry.id}: ${entry.design_system}`,
				).toBe(true)
			}
		}
		expect(
			MANIFEST.find((entry) => entry.id === 'nextcloud').design_system,
		).toBe('none')
		expect(
			MANIFEST.find((entry) => entry.id === 'amsterdam').design_system
				?? 'nldesign',
		).toBe('nldesign')
	})
})

describe('a complete token set', () => {
	it('overrides the primary colour and the text on it, and may override any other nldesign token', () => {
		const tokens = rootTokens('rijkshuisstijl')
		expect(tokens['--nldesign-color-primary']).toMatch(/^#[0-9a-f]{3,8}$/i)
		expect(tokens['--nldesign-color-primary-text']).toMatch(/^#[0-9a-f]{3,8}$/i)
		expect(
			Object.keys(tokens).filter((name) => name.startsWith('--nldesign-'))
				.length,
		).toBeGreaterThan(2)
	})

	it('matches the primary colour the manifest names for it', () => {
		const normalise = (hex) => {
			const value = hex.trim().toLowerCase()
			return /^#[0-9a-f]{3}$/.test(value)
				? `#${[...value.slice(1)].map((c) => c + c).join('')}`
				: value
		}
		const entry = MANIFEST.find((candidate) => candidate.id === 'amsterdam')
		expect(normalise(rootTokens('amsterdam')['--nldesign-color-primary'])).toBe(
			normalise(entry.theming.primary_color),
		)
	})
})
