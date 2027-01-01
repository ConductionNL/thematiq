/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Layers 1 and 2 of the stylesheet architecture, read from the files a page
 * loads: the Fira Sans font declarations and the default token definitions.
 * Also the status colours, what the overrides layer leaves alone for dark
 * mode, the font variable it maps, the bridge's fallbacks and the directory
 * the nldesign files live in.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const FONTS_DIR = 'css/systems/nldesign'

/** The @font-face rules of fonts.css, each as { family, weight, style, display, src }. */
function fontFaces() {
	const faces = []
	postcss
		.parse(read(`${FONTS_DIR}/fonts.css`))
		.walkAtRules('font-face', (rule) => {
			const face = {}
			rule.walkDecls((decl) => {
				face[decl.prop] = decl.value.replace(/\s+/g, ' ').trim()
			})
			faces.push({
				family: (face['font-family'] || '').replace(/['"]/g, ''),
				weight: face['font-weight'],
				style: face['font-style'],
				display: face['font-display'],
				src: face.src || '',
			})
		})
	return faces
}

/** The custom properties of the `:root` rule in defaults.css. */
function defaults() {
	const tokens = {}
	postcss.parse(read(`${FONTS_DIR}/defaults.css`)).walkRules(':root', (rule) => {
		rule.walkDecls(/^--/, (decl) => {
			tokens[decl.prop] = decl.value.replace(/\s+/g, ' ').trim()
		})
	})
	return tokens
}

const hexToRgb = (hex) => {
	const n = parseInt(hex.slice(1), 16)
	return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`
}

describe('Layer 1 -- font declarations', () => {
	const fira = fontFaces().filter((face) => face.family === 'Fira Sans')
	const webFaces = fira.filter((face) => /woff2/.test(face.src))

	// @spec openspec/specs/css-architecture/spec.md#scenario-fira-sans-font-faces-registered
	it('registers Fira Sans at 400 and 700, upright and italic', () => {
		for (const weight of ['400', '700']) {
			for (const style of ['normal', 'italic']) {
				expect(
					webFaces.some(
						(face) => face.weight === weight && face.style === style,
					),
					`Fira Sans ${weight} ${style}`,
				).toBe(true)
			}
		}
	})

	it('uses font-display: swap on every face', () => {
		expect(fira.length).toBeGreaterThan(0)
		for (const face of fira) {
			expect(face.display).toBe('swap')
		}
	})

	it('names local() first, then woff2, then woff, from the fonts directory', () => {
		expect(webFaces.length).toBeGreaterThan(0)
		for (const face of webFaces) {
			const sources = face.src.split(/,(?![^(]*\))/).map((part) => part.trim())
			expect(sources[0]).toMatch(/^local\(/)
			const woff2 = sources.findIndex((part) =>
				/format\(['"]woff2['"]\)/.test(part),
			)
			const woff = sources.findIndex((part) =>
				/format\(['"]woff['"]\)/.test(part),
			)
			expect(woff2).toBeGreaterThan(0)
			expect(woff).toBeGreaterThan(woff2)
			for (const part of sources.filter((p) => /^url\(/.test(p))) {
				const url = part.match(/url\(['"]?([^'")]+)['"]?\)/)[1]
				expect(url.startsWith('fonts/')).toBe(true)
				expect(fs.existsSync(path.join(ROOT, FONTS_DIR, url)), url).toBe(
					true,
				)
			}
		}
	})

	it('ships an OFL.txt with the copyright notice in every directory that carries Fira Sans', () => {
		for (const dir of [`${FONTS_DIR}/fonts`, 'css/fonts']) {
			const ofl = read(`${dir}/OFL.txt`)
			expect(ofl, dir).toMatch(
				/Fira Sans: Copyright 2012-2015 The Mozilla Foundation/,
			)
			expect(
				fs
					.readdirSync(path.join(ROOT, dir))
					.some((f) => f.startsWith('fira-sans-')),
				dir,
			).toBe(true)
		}
	})

	it('labels the font files OFL-1.1 in REUSE.toml and ships the licence text', () => {
		expect(read('REUSE.toml')).toMatch(/SPDX-License-Identifier = "OFL-1\.1"/)
		expect(read('REUSE.toml')).toContain(`${FONTS_DIR}/fonts/OFL.txt`)
		expect(fs.existsSync(path.join(ROOT, 'LICENSES/OFL-1.1.txt'))).toBe(true)
	})
})

describe('Layer 2 -- default token definitions', () => {
	const tokens = defaults()

	// @spec openspec/specs/css-architecture/spec.md#scenario-brand-color-tokens-defined
	it('defines the Rijkshuisstijl brand colours', () => {
		expect(tokens['--nldesign-color-primary']).toBe('#154273')
		expect(tokens['--nldesign-color-primary-text']).toBe('#ffffff')
		expect(tokens['--nldesign-color-primary-hover']).toBe('#1d5499')
		expect(tokens['--nldesign-color-primary-light']).toBe('#e8f0f8')
		expect(tokens['--nldesign-color-primary-light-hover']).toBe('#d4e4f2')
	})

	// @spec openspec/specs/css-architecture/spec.md#scenario-status-color-tokens-defined
	it('defines the four status colours, each with an -rgb variant that matches it', () => {
		const status = {
			error: '#d52b1e',
			warning: '#e17000',
			success: '#39870c',
			info: '#007bc7',
		}
		for (const [name, hex] of Object.entries(status)) {
			expect(tokens[`--nldesign-color-${name}`]).toBe(hex)
			expect(tokens[`--nldesign-color-${name}-rgb`]).toBe(hexToRgb(hex))
		}
	})

	// @spec openspec/specs/css-architecture/spec.md#scenario-all-token-categories-defined
	it('covers every token category the spec lists', () => {
		const names = Object.keys(tokens)
		const categories = [
			/^--nldesign-color-primary/,
			/^--nldesign-color-(error|warning|success|info)/,
			/^--nldesign-color-background/,
			/^--nldesign-color-text/,
			/^--nldesign-color-border/,
			/^--nldesign-(color-)?focus/,
			/^--nldesign-color-link/,
			/^--nldesign-font-family$/,
			/^--nldesign-border-radius/,
			/^--nldesign-color-placeholder/,
			/^--nldesign-color-logo|^--nldesign-size-lint/,
		]
		for (const category of categories) {
			expect(
				names.some((name) => category.test(name)),
				String(category),
			).toBe(true)
		}
	})

	// @spec openspec/specs/css-architecture/spec.md#scenario-component-tokens-defined
	it('defines the component tokens the spec lists', () => {
		const names = Object.keys(tokens)
		for (const component of [
			'button',
			'textbox',
			'heading',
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
		for (const level of ['1', '2', '3', '4', '5', '6']) {
			expect(
				names.some((name) =>
					name.startsWith(`--nldesign-component-heading-${level}-`),
				),
				`h${level}`,
			).toBe(true)
		}
	})
})

const SYSTEM = path.resolve(__dirname, '../../css/systems/nldesign')
const readSystem = (file) => fs.readFileSync(path.join(SYSTEM, file), 'utf8')
const declarations = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')

describe('Requirement: Layer 2 -- Default Token Definitions', () => {
	it('Scenario: Status color tokens defined, error, warning, success and info each carry a colour and an -rgb variant', () => {
		const defaults = declarations(readSystem('defaults.css'))
		const expected = {
			error: ['#d52b1e', '213, 43, 30'],
			warning: ['#e17000', '225, 112, 0'],
			success: ['#39870c', '57, 135, 12'],
			info: ['#007bc7', '0, 123, 199'],
		}

		for (const [status, [hex, rgb]] of Object.entries(expected)) {
			expect(defaults, status).toContain(`--nldesign-color-${status}: ${hex};`)
			expect(defaults, status).toContain(`--nldesign-color-${status}-rgb: ${rgb};`)
		}
	})
})

describe('Requirement: Layer 6 -- Nextcloud variable overrides', () => {
	const overrides = declarations(readSystem('overrides.css'))

	it('Scenario: Main background intentionally NOT overridden, the main background variables are never declared and each is explained', () => {
		for (const name of ['--color-main-background', '--color-main-background-rgb', '--color-main-background-translucent', '--color-background-plain']) {
			expect(overrides, name).not.toMatch(new RegExp(`${name}\\s*:`))
			expect(readSystem('overrides.css'), name).toMatch(new RegExp(`/\\* ${name}: intentionally not overridden — \\S`))
		}
	})

	it('Scenario: Dark mode compatibility preserved, the dark and bright inversion variables are never declared', () => {
		for (const name of ['--background-invert-if-dark', '--background-invert-if-bright']) {
			expect(overrides, name).not.toMatch(new RegExp(`${name}\\s*:`))
		}
	})

	it('Scenario: Typography variable mapped, --font-face is the nldesign font family with !important', () => {
		expect(overrides).toMatch(/--font-face:\s*var\(--nldesign-font-family\)\s*!important;/)
	})
})

describe('Requirement: Layer 4 -- Utrecht bridge', () => {
	// @spec openspec/specs/css-architecture/spec.md#scenario-no-circular-references
	it('Scenario: No circular references, no fallback in the bridge names the variable it is declaring', () => {
		const bridge = declarations(readSystem('utrecht-bridge.css'))
		const selfReferences = [...bridge.matchAll(/(--[\w-]+)\s*:\s*[^;]*var\(\s*(--[\w-]+)\s*,\s*[^;]*var\(\s*(--[\w-]+)/g)]
			.filter((match) => match[2] === match[3] || match[1] === match[3])

		expect(bridge).toContain('var(--utrecht-')
		expect(selfReferences).toEqual([])
	})
})

describe('Requirement: Design system directories', () => {
	it('Scenario: NL Design system files in correct directory, the six stylesheets sit in css/systems/nldesign/', () => {
		for (const file of ['fonts.css', 'defaults.css', 'utrecht-bridge.css', 'theme.css', 'overrides.css', 'element-overrides.css']) {
			expect(fs.existsSync(path.join(SYSTEM, file)), file).toBe(true)
		}
	})
})
