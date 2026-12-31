/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The VNG token set, read from the files a page loads.
 *
 * Each case reads css/tokens/vng.css (the one `:root` rule that carries the
 * set's tokens) or token-sets.json and checks the value the spec names, so a
 * token that drifts from the spec fails here.
 *
 * @spec openspec/specs/vng-token-set/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

/**
 * Custom properties declared on the token file's `:root` rules, the last
 * declaration of a property winning as the cascade does.
 *
 * @param {string} css The stylesheet.
 * @return {Record<string, string>} Property to raw value.
 */
function rootTokens(css) {
	const tokens = {}
	postcss.parse(css).walkRules((rule) => {
		if (rule.parent.type === 'root' && rule.selector.trim() === ':root') {
			rule.walkDecls(/^--/, (d) => {
				tokens[d.prop] = d.value.trim()
			})
		}
	})
	return tokens
}

/**
 * The WCAG contrast ratio of two six-digit hex colours.
 *
 * @param {string} first A colour such as `#1a1a1a`.
 * @param {string} second A colour such as `#ffffff`.
 * @return {number} The ratio, 1 to 21.
 */
function contrast(first, second) {
	const luminance = (hex) => {
		const [r, g, b] = [1, 3, 5]
			.map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
			.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
		return 0.2126 * r + 0.7152 * g + 0.0722 * b
	}
	const [hi, lo] = [luminance(first), luminance(second)].sort((a, b) => b - a)
	return (hi + 0.05) / (lo + 0.05)
}

const tokens = rootTokens(read('css/tokens/vng.css'))
const BRIDGE = rootTokens(read('css/systems/nldesign/utrecht-bridge.css'))

// Resolves a value's var() chain against the given tokens, taking a fallback when a token is absent.
function resolve(value, scope, depth = 0) {
	const match = /^var\(\s*(--[\w-]+)\s*(?:,\s*([\s\S]*))?\)$/.exec(value.trim())
	if (match === null || depth > 10) {
		return value.trim()
	}
	if (scope[match[1]] !== undefined) {
		return resolve(scope[match[1]], scope, depth + 1)
	}
	return match[2] === undefined
		? value.trim()
		: resolve(match[2], scope, depth + 1)
}
const ENTRY = JSON.parse(read('token-sets.json')).find((e) => e.id === 'vng')

describe('the VNG token set', () => {
	it('defines the semantic tokens and the whole VNG palette as resolved hex values', () => {
		for (const name of [
			'--nldesign-color-primary',
			'--nldesign-color-primary-text',
			'--nldesign-color-primary-hover',
			'--nldesign-color-error',
			'--nldesign-color-success',
			'--nldesign-color-warning',
			'--nldesign-color-text',
			'--nldesign-color-text-muted',
			'--nldesign-color-header-background',
			'--nldesign-color-header-text',
			'--nldesign-font-family',
			'--nldesign-border-radius',
		]) {
			expect(tokens[name], name).toBeTruthy()
		}
		for (const family of ['blue', 'red', 'green', 'orange', 'pink', 'gray']) {
			const shades = Object.entries(tokens).filter(([name]) =>
				name.startsWith(`--vng-color-${family}-`),
			)
			expect(shades.length, family).toBeGreaterThan(0)
			for (const [name, value] of shades) {
				expect(value, name).toMatch(/^#[0-9a-f]{6}$/i)
			}
		}
	})

	it('uses VNG blue for the primary colours', () => {
		expect(tokens['--nldesign-color-primary']).toBe('#004488')
		expect(tokens['--nldesign-color-primary-hover']).toBe('#3369a0')
		expect(tokens['--nldesign-color-primary-text']).toBe('#ffffff')
		expect(tokens['--nldesign-color-primary-light']).toBe('#e1f5fe')
	})

	it('uses the VNG palette for the status colours', () => {
		expect(tokens['--nldesign-color-error']).toBe('#d32f2f')
		expect(tokens['--nldesign-color-success']).toBe('#008542')
		expect(tokens['--nldesign-color-warning']).toBe('#b85300')
		expect(tokens['--nldesign-color-focus']).toBe('#ef6c00')
		expect(
			contrast(tokens['--nldesign-color-warning'], '#ffffff'),
		).toBeGreaterThanOrEqual(4.5)
	})

	it('uses the VNG ink and a palette grey for text', () => {
		expect(tokens['--nldesign-color-text']).toBe('#1a1a1a')
		expect(tokens['--nldesign-color-text-muted']).toBe('#6a6a6a')
	})

	it('sets Avenir as the first font with a sans-serif fallback', () => {
		const family = tokens['--nldesign-font-family']
		expect(family.startsWith("'Avenir'")).toBe(true)
		expect(family).toMatch(/sans-serif\s*$/)
	})

	it('defines the VNG type scale', () => {
		const scale = {
			sm: 14,
			md: 16,
			lg: 20,
			xl: 24,
			'2xl': 32,
			'3xl': 36,
			'4xl': 48,
		}
		for (const [step, size] of Object.entries(scale)) {
			expect(tokens[`--tilburg-typography-font-size-${step}`], step).toBe(
				`${size}px`,
			)
		}
	})

	it('resolves the heading and body sizes to that scale', () => {
		const steps = {
			1: '3xl',
			2: '2xl',
			3: 'xl',
			4: 'lg',
			5: 'md',
			6: 'sm',
		}
		for (const [level, step] of Object.entries(steps)) {
			expect(tokens[`--utrecht-heading-${level}-font-size`], level).toBe(
				`var(--tilburg-typography-font-size-${step})`,
			)
		}
		expect(tokens['--utrecht-document-font-size']).toBe(
			'var(--tilburg-typography-font-size-md)',
		)
	})

	it('defines the animal spacing scale', () => {
		expect(tokens['--tilburg-space-row-snail']).toBe('8px')
		expect(tokens['--tilburg-space-row-rat']).toBe('16px')
	})

	it('resolves component padding from the spacing scale', () => {
		expect(tokens['--utrecht-textarea-padding-block-start']).toBe(
			'var(--tilburg-space-block-snail)',
		)
		expect(
			resolve(tokens['--utrecht-textarea-padding-block-start'], tokens),
		).toMatch(/^\d+px$/)
		expect(
			Object.keys(tokens).some((t) => t.startsWith('--nldesign-spacing-')),
		).toBe(false)
	})

	it('supplies the Utrecht component tokens the bridge reads, in one :root block', () => {
		const roots = []
		postcss.parse(read('css/tokens/vng.css')).walkRules((rule) => {
			if (rule.selector.trim() === ':root') {
				roots.push(rule)
			}
		})
		expect(roots).toHaveLength(1)
		expect(resolve(tokens['--utrecht-button-border-radius'], tokens)).toBe('8px')
		const bridged = BRIDGE['--nldesign-component-button-border-radius']
		expect(bridged).toContain('--utrecht-button-border-radius')
		expect(resolve(bridged, { ...BRIDGE, ...tokens })).toBe('8px')
	})

	it('uses the VNG medium border radius', () => {
		expect(tokens['--nldesign-border-radius']).toBe('8px')
	})

	it('has a white header with dark text that reaches WCAG AA', () => {
		expect(tokens['--nldesign-color-header-background']).toBe('#ffffff')
		expect(tokens['--nldesign-color-header-text']).toBe('#1a1a1a')
		expect(
			contrast(
				tokens['--nldesign-color-header-text'],
				tokens['--nldesign-color-header-background'],
			),
		).toBeGreaterThanOrEqual(4.5)
	})

	it('is listed in the token set manifest with its name and a description', () => {
		expect(ENTRY).toBeDefined()
		expect(ENTRY.name).toBe('VNG Vereniging Nederlandse Gemeenten')
		expect(ENTRY.description.length).toBeGreaterThan(0)
	})
})
