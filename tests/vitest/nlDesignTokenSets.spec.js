/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The nl-design spec's token scenarios, read from the files a page loads:
 * the shipped token files, token-sets.json, defaults.css, overrides.css and
 * theme.css.
 *
 * @spec openspec/specs/nl-design/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

/**
 * Custom properties declared in a stylesheet, with their raw values.
 *
 * @param {string} css The stylesheet.
 * @return {Record<string, string>} Property to raw value.
 */
function declared(css) {
	const tokens = {}
	postcss.parse(css).walkDecls(/^--/, (d) => {
		tokens[d.prop] = d.value.replace(/\s+/g, ' ').trim()
	})
	return tokens
}

const tokenFiles = fs
	.readdirSync(path.join(ROOT, 'css/tokens'))
	.filter((name) => name.endsWith('.css'))
	.map((name) => name.replace(/\.css$/, ''))
const tokenSets = JSON.parse(read('token-sets.json'))

describe('Supported token sets (nl-design)', () => {
	it('every listed set with a design system has its token file', () => {
		const withSheet = tokenSets
			.filter((set) => set.design_system !== 'none')
			.map((set) => set.id)
		const entryOnly = withSheet.filter((id) => !tokenFiles.includes(id))

		expect(tokenFiles.length).toBeGreaterThan(50)
		expect(entryOnly).toEqual([])
	})

	it("an app adapts to a municipality: the Nextcloud primary variables read the set's primary token", () => {
		const overrides = declared(read('css/systems/nldesign/overrides.css'))

		expect(overrides['--color-primary']).toBe('var(--nldesign-color-primary)')
		expect(overrides['--color-primary-element']).toBe(
			'var(--nldesign-color-primary)',
		)
		const amsterdam = declared(read('css/tokens/amsterdam.css'))
		expect(amsterdam['--nldesign-color-primary']).toBe('#004699')
	})

	it('a set that leaves tokens out falls back to a default for each of them', () => {
		const defaults = declared(read('css/systems/nldesign/defaults.css'))
		const amsterdam = declared(read('css/tokens/amsterdam.css'))
		const left = [
			'--nldesign-color-button-primary-background',
			'--nldesign-color-button-primary-text',
			'--nldesign-color-logo-background',
		]

		for (const token of left) {
			expect(
				amsterdam[token],
				`${token} is not in the Amsterdam file`,
			).toBeUndefined()
			expect(defaults[token], `${token} has a default`).toBeDefined()
		}
		expect(amsterdam['--nldesign-color-primary']).toBe('#004699')
		expect(defaults['--nldesign-color-primary']).toBeDefined()
	})
})

describe('Design token usage (nl-design)', () => {
	it('a button takes its radius from the component token, which a set can set', () => {
		const theme = postcss.parse(read('css/systems/nldesign/theme.css'))
		const radii = []
		theme.walkDecls('border-radius', (d) => {
			if (d.value.includes('--nldesign-component-button-border-radius')) {
				radii.push(d.value.replace(/\s+/g, ' ').trim())
			}
		})
		const defaults = declared(read('css/systems/nldesign/defaults.css'))
		const kvk = declared(read('css/tokens/kvk.css'))

		expect(radii.length).toBeGreaterThan(0)
		expect(radii[0]).toBe('var(--nldesign-component-button-border-radius)')
		expect(defaults['--nldesign-component-button-border-radius']).toBe(
			'var(--nldesign-border-radius)',
		)
		expect(kvk['--nldesign-component-button-border-radius']).toBeDefined()
		expect(kvk['--nldesign-component-button-border-radius']).not.toBe(
			defaults['--nldesign-component-button-border-radius'],
		)
	})
})
