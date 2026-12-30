/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The status colours of the defaults layer, what the overrides layer leaves
 * alone for dark mode, the font variable it maps, the bridge's fallbacks and
 * the directory the nldesign files live in, read from the CSS files.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const SYSTEM = path.resolve(__dirname, '../../css/systems/nldesign')
const read = (file) => fs.readFileSync(path.join(SYSTEM, file), 'utf8')
const declarations = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')

describe('Requirement: Layer 2 -- Default Token Definitions', () => {
	it('Scenario: Status color tokens defined, error, warning, success and info each carry a colour and an -rgb variant', () => {
		const defaults = declarations(read('defaults.css'))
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
	const overrides = declarations(read('overrides.css'))

	it('Scenario: Main background intentionally NOT overridden, the main background variables are never declared and each is explained', () => {
		for (const name of ['--color-main-background', '--color-main-background-rgb', '--color-main-background-translucent', '--color-background-plain']) {
			expect(overrides, name).not.toMatch(new RegExp(`${name}\\s*:`))
			expect(read('overrides.css'), name).toMatch(new RegExp(`/\\* ${name}: intentionally not overridden — \\S`))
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
	it('Scenario: No circular references, no fallback in the bridge names the variable it is declaring', () => {
		const bridge = declarations(read('utrecht-bridge.css'))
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
