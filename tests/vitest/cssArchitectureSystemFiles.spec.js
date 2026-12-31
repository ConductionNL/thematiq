/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The css-architecture spec's file-level rules: where the La Suite system keeps
 * its files, why the Utrecht bridge can be removed without touching another
 * layer, and that an organisation's primary colour reaches the layers above it
 * only through the token.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8')
const cssFilesIn = (dir) =>
	fs
		.readdirSync(path.join(ROOT, dir))
		.filter((f) => f.endsWith('.css'))
		.map((f) => `${dir}/${f}`)

const declarations = (file) => {
	const out = []
	postcss.parse(read(file)).walkDecls((d) => out.push(d))
	return out
}

describe('css-architecture file rules', () => {
	// @spec openspec/specs/css-architecture/spec.md#scenario-la-suite-system-files-in-correct-directory
	it('keeps every La Suite stylesheet and font binary under css/systems/lasuite', () => {
		for (const file of ['fonts.css', 'defaults.css', 'brand-override.css', 'bridge.css', 'element-overrides.css']) {
			expect(fs.existsSync(path.join(ROOT, 'css/systems/lasuite', file)), file).toBe(true)
		}
		const fonts = fs.readdirSync(path.join(ROOT, 'css/systems/lasuite/fonts'))
		expect(fonts.some((f) => f.endsWith('.woff2'))).toBe(true)
	})

	// @spec openspec/specs/css-architecture/spec.md#scenario-la-suite-system-files-in-correct-directory
	it('keeps the --lasuite namespaces out of every other design system', () => {
		for (const system of ['nldesign', 'high-contrast', 'summer-breeze']) {
			for (const file of cssFilesIn(`css/systems/${system}`)) {
				expect(read(file), file).not.toMatch(/--lasuite/)
			}
		}
	})

	// @spec openspec/specs/css-architecture/spec.md#scenario-bridge-is-a-temporary-layer
	it('lets the Utrecht bridge be removed: it declares only its two component namespaces and no sheet imports it', () => {
		const decls = declarations('css/systems/nldesign/utrecht-bridge.css')
		expect(decls.length).toBeGreaterThan(0)
		const foreign = decls.filter((d) => !/^--(utrecht|nldesign-component)-/.test(d.prop))
		expect(foreign.map((d) => d.prop)).toEqual([])
		const sheets = [
			...cssFilesIn('css'),
			...cssFilesIn('css/systems/nldesign'),
			...cssFilesIn('css/tokens'),
		].filter((f) => !f.endsWith('utrecht-bridge.css'))
		for (const file of sheets) {
			expect(read(file), file).not.toMatch(/@import[^;]*utrecht-bridge/)
		}
	})

	// @spec openspec/specs/css-architecture/spec.md#scenario-organization-colors-applied
	it('sets the Amsterdam primary colour once, on :root of the token set', () => {
		let value = null
		postcss.parse(read('css/tokens/amsterdam.css')).walkRules(':root', (rule) => {
			rule.walkDecls('--nldesign-color-primary', (d) => {
				value = d.value
			})
		})
		expect(value).toBe('#004699')
	})

	// @spec openspec/specs/css-architecture/spec.md#scenario-organization-colors-applied
	it('lets the layers above the token set use the colour through var(), never by value', () => {
		for (const file of [
			'css/systems/nldesign/defaults.css',
			'css/systems/nldesign/utrecht-bridge.css',
			'css/systems/nldesign/element-overrides.css',
		]) {
			const primary = declarations(file).filter((d) => d.prop === '--nldesign-color-primary')
			if (file.endsWith('defaults.css')) {
				expect(primary.length, file).toBe(1)
				continue
			}
			expect(primary, file).toEqual([])
			expect(read(file), file).not.toMatch(/#004699/i)
		}
	})
})
