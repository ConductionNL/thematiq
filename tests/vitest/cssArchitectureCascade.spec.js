/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Layers 3 to 6 of the stylesheet architecture and the design system
 * directories, read from the files a page loads: the token files, the Utrecht
 * bridge, the theme and override layers, and the contrast of the default
 * colours.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const parse = (rel) => postcss.parse(read(rel))
const SYSTEM = 'css/systems/nldesign'

/** Declarations of every rule whose selector list contains `selector`, as { prop: value }. */
function declarationsOf(rel, selector) {
	const found = {}
	parse(rel).walkRules((rule) => {
		if (rule.parent.type !== 'root') return
		if (!rule.selectors.includes(selector)) return
		rule.walkDecls((decl) => {
			found[decl.prop] =
				decl.value.replace(/\s+/g, ' ').trim()
				+ (decl.important ? ' !important' : '')
		})
	})
	return found
}

/** WCAG relative luminance and contrast ratio of two #rrggbb colours. */
function luminance(hex) {
	const n = parseInt(hex.slice(1), 16)
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
		.map((c) => {
			const v = c / 255
			return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
		})
		.reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
}
const contrast = (a, b) => {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
	return (hi + 0.05) / (lo + 0.05)
}

const bundles = Object.fromEntries(
	JSON.parse(read('design-systems.json')).map((system) => [
		system.id,
		system.stylesheets,
	]),
)

describe('Layer 3 -- organisation token overrides', () => {
	// @spec openspec/specs/css-architecture/spec.md#scenario-token-set-only-overrides-root-scope
	it('declares every custom property of every token set on :root, with no element selectors', () => {
		const files = fs
			.readdirSync(path.join(ROOT, 'css/tokens'))
			.filter((f) => f.endsWith('.css'))
		expect(files.length).toBeGreaterThan(0)
		for (const file of files) {
			parse(`css/tokens/${file}`).walkRules((rule) => {
				if (rule.parent.type === 'root') {
					expect(rule.selector, file).toBe(':root')
				}
			})
		}
	})

	it('gives the default layer an invisible lint, so a set without a logo background draws none', () => {
		const root = declarationsOf(`${SYSTEM}/defaults.css`, ':root')
		expect(root['--nldesign-color-logo-background']).toBe('transparent')
		expect(root['--nldesign-size-lint']).toBe('0px')
		expect(root['--nldesign-size-lint-height']).toBe('0px')
	})
})

describe('Layer 4 -- the Utrecht bridge', () => {
	const bridge = read(`${SYSTEM}/utrecht-bridge.css`)

	// @spec openspec/specs/css-architecture/spec.md#scenario-utrecht-token-present-in-token-set
	// @spec openspec/specs/css-architecture/spec.md#scenario-utrecht-token-absent-fallback-to-defaults
	it("reads the set's Utrecht token first and falls back to the primary colour", () => {
		const root = declarationsOf(`${SYSTEM}/utrecht-bridge.css`, ':root')
		const value =
			root['--nldesign-component-button-primary-action-background-color']
		expect(value).toContain('--utrecht-button-primary-action-background-color')
		expect(value).toContain('var(--nldesign-color-primary)')
		expect(
			value.indexOf('--utrecht-button-primary-action-background-color'),
		).toBeLessThan(value.indexOf('var(--nldesign-color-primary)'))
	})

	it('never names a property as its own fallback', () => {
		const root = declarationsOf(`${SYSTEM}/utrecht-bridge.css`, ':root')
		for (const [prop, value] of Object.entries(root)) {
			const references = [...value.matchAll(/var\(\s*(--[a-z0-9-]+)/gi)].map(
				(match) => match[1],
			)
			expect(references, prop).not.toContain(prop)
		}
	})

	// @spec openspec/specs/css-architecture/spec.md#scenario-component-categories-bridged
	it('bridges the component categories the spec lists', () => {
		const names = Object.keys(
			declarationsOf(`${SYSTEM}/utrecht-bridge.css`, ':root'),
		)
		for (const component of [
			'button',
			'textbox',
			'paragraph',
			'link',
			'table',
			'badge',
			'separator',
		]) {
			expect(
				names.some((name) =>
					name.startsWith(`--nldesign-component-${component}-`),
				),
				component,
			).toBe(true)
		}
		expect(bridge).toMatch(/--utrecht-button-/)
	})
})

describe('Layer 5 -- theme', () => {
	it('maps the Nextcloud primary variables on body to the nldesign tokens, with !important', () => {
		const body = declarationsOf(`${SYSTEM}/theme.css`, 'body')
		expect(body['--color-primary']).toBe(
			'var(--nldesign-color-primary) !important',
		)
		expect(body['--color-primary-text']).toBe(
			'var(--nldesign-color-primary-text) !important',
		)
	})

	it('lets the header overflow, so the lint bar can hang below it', () => {
		const header = declarationsOf(`${SYSTEM}/theme.css`, '#header')
		expect(header.overflow).toBe('visible !important')
	})
})

describe('Layer 6 -- overrides', () => {
	const overrides = `${SYSTEM}/overrides.css`

	it('maps the primary variables to the nldesign tokens with !important', () => {
		const root = declarationsOf(overrides, ':root')
		expect(root['--color-primary']).toBe(
			'var(--nldesign-color-primary) !important',
		)
		expect(root['--color-primary-text']).toBe(
			'var(--nldesign-color-primary-text) !important',
		)
		expect(root['--color-primary-hover']).toBe(
			'var(--nldesign-color-primary-hover) !important',
		)
		expect(root['--color-primary-element']).toBe(
			'var(--nldesign-color-primary) !important',
		)
	})

	it('leaves the main background and the dark mode variables alone, each with a comment saying why', () => {
		const root = declarationsOf(overrides, ':root')
		const source = read(overrides)
		for (const name of [
			'--color-main-background',
			'--color-main-background-rgb',
			'--color-main-background-translucent',
			'--color-background-plain',
			'--background-invert-if-dark',
			'--background-invert-if-bright',
		]) {
			expect(root, name).not.toHaveProperty(name)
			expect(source, name).toMatch(
				new RegExp(`/\\* ${name}: intentionally not overridden`),
			)
		}
	})

	it('maps the font face to the nldesign font family', () => {
		const root = declarationsOf(overrides, ':root')
		expect(root['--font-face']).toBe('var(--nldesign-font-family) !important')
		expect(
			declarationsOf(`${SYSTEM}/defaults.css`, ':root')[
				'--nldesign-font-family'
			],
		).toContain('Fira Sans')
	})
})

describe('Contrast of the default colours', () => {
	// @spec openspec/specs/css-architecture/spec.md#scenario-primary-text-on-primary-background
	// @spec openspec/specs/css-architecture/spec.md#scenario-default-text-on-default-background
	// @spec openspec/specs/css-architecture/spec.md#scenario-muted-text-meets-minimum-contrast
	it('reaches 4.5:1 for the primary text on the primary and for the body text on white', () => {
		expect(contrast('#ffffff', '#154273')).toBeGreaterThanOrEqual(4.5)
		expect(contrast('#333333', '#ffffff')).toBeGreaterThanOrEqual(4.5)
		expect(contrast('#696969', '#ffffff')).toBeGreaterThanOrEqual(4.5)
	})

	it('measures the pairs from the defaults file, not from numbers typed here', () => {
		const root = declarationsOf(`${SYSTEM}/defaults.css`, ':root')
		expect(
			contrast(
				root['--nldesign-color-primary-text'],
				root['--nldesign-color-primary'],
			),
		).toBeGreaterThanOrEqual(4.5)
		expect(
			contrast(root['--nldesign-color-text'], '#ffffff'),
		).toBeGreaterThanOrEqual(4.5)
		expect(
			contrast(root['--nldesign-color-text-muted'], '#ffffff'),
		).toBeGreaterThanOrEqual(4.5)
	})
})

describe('Design system directories', () => {
	it('keeps every nldesign stylesheet in css/systems/nldesign and the token sets in css/tokens', () => {
		expect(bundles.nldesign).toEqual(
			[
				'fonts',
				'defaults',
				'utrecht-bridge',
				'theme',
				'overrides',
				'element-overrides',
			].map((name) => `systems/nldesign/${name}`),
		)
		for (const sheet of bundles.nldesign) {
			expect(
				fs.existsSync(path.join(ROOT, 'css', `${sheet}.css`)),
				sheet,
			).toBe(true)
		}
		expect(fs.existsSync(path.join(ROOT, 'css/tokens/amsterdam.css'))).toBe(true)
	})

	it('serves La Suite from five stylesheets in order, with its fonts in its own directory', () => {
		expect(bundles.lasuite).toEqual(
			[
				'fonts',
				'defaults',
				'brand-override',
				'bridge',
				'element-overrides',
			].map((name) => `systems/lasuite/${name}`),
		)
		for (const sheet of bundles.lasuite) {
			expect(
				fs.existsSync(path.join(ROOT, 'css', `${sheet}.css`)),
				sheet,
			).toBe(true)
		}
		expect(
			fs.statSync(path.join(ROOT, 'css/systems/lasuite/fonts')).isDirectory(),
		).toBe(true)
	})

	// @spec openspec/specs/css-architecture/spec.md#scenario-cunningham-reuses-the-lasuite-directory
	it('serves Cunningham from the shared lasuite files without the brand override', () => {
		expect(bundles.cunningham).toEqual(
			['fonts', 'defaults', 'bridge', 'element-overrides'].map(
				(name) => `systems/lasuite/${name}`,
			),
		)
		expect(bundles.cunningham).not.toContain('systems/lasuite/brand-override')
	})

	// @spec openspec/specs/css-architecture/spec.md#scenario-future-design-systems-have-separate-directories
	it('gives every other design system its own directory, apart from the nldesign files', () => {
		for (const [id, sheets] of Object.entries(bundles)) {
			if (['none', 'nldesign', 'lasuite', 'cunningham'].includes(id)) continue
			for (const sheet of sheets) {
				expect(sheet.startsWith(`systems/${id}/`), `${id}: ${sheet}`).toBe(
					true,
				)
				expect(sheet.startsWith('systems/nldesign/')).toBe(false)
			}
		}
	})

	it('loads no stylesheet for the stock Nextcloud design system', () => {
		expect(bundles.none).toEqual([])
	})
})
