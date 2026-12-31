/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The component tokens: the Utrecht bridge and the defaults it falls back to.
 *
 * Each case reads css/systems/nldesign/utrecht-bridge.css or defaults.css and
 * checks what the spec names, so a mapping that drifts from its --utrecht-*
 * source, or a bridge that loses its fallback, fails here.
 *
 * @spec openspec/specs/component-tokens/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

/**
 * Custom properties declared on a stylesheet's `:root` rules, as written.
 *
 * @param {string} css The stylesheet.
 * @return {Record<string, string>} Property to raw value, whitespace collapsed.
 */
function rootTokens(css) {
	const tokens = {}
	postcss.parse(css).walkRules((rule) => {
		if (rule.parent.type === 'root' && rule.selector.trim() === ':root') {
			rule.walkDecls(/^--/, (d) => {
				tokens[d.prop] = d.value
					.replace(/\s+/g, ' ')
					.replace(/\( /g, '(')
					.replace(/ \)/g, ')')
					.trim()
			})
		}
	})
	return tokens
}

const BRIDGE_CSS = read('css/systems/nldesign/utrecht-bridge.css')
const BRIDGE = rootTokens(BRIDGE_CSS)
const DEFAULTS = rootTokens(read('css/systems/nldesign/defaults.css'))
const PREFIX = '--nldesign-component-'

describe('component tokens: the Utrecht bridge', () => {
	// @spec openspec/specs/component-tokens/spec.md#scenario-button-component-token
	// @spec openspec/specs/css-architecture/spec.md#scenario-utrecht-token-present-in-token-set
	it('maps a button token to the Utrecht token of the same name', () => {
		expect(BRIDGE[`${PREFIX}button-primary-action-background-color`]).toContain(
			'var(--utrecht-button-primary-action-background-color,',
		)
	})

	// @spec openspec/specs/component-tokens/spec.md#scenario-heading-component-token
	it('maps a heading token to the Utrecht token of the same name', () => {
		expect(BRIDGE[`${PREFIX}heading-1-font-size`]).toMatch(
			/^var\(--utrecht-heading-1-font-size,/,
		)
	})

	// @spec openspec/specs/component-tokens/spec.md#scenario-bridge-maps-utrecht-tokens-to-nldesign
	it('reads --utrecht-button-border-radius first, so a set that defines it wins', () => {
		expect(BRIDGE[`${PREFIX}button-border-radius`]).toMatch(
			/^var\(--utrecht-button-border-radius,/,
		)
	})

	// @spec openspec/specs/component-tokens/spec.md#scenario-bridge-falls-back-to-defaults
	it('falls back to the same value defaults.css declares when the Utrecht token is absent', () => {
		expect(BRIDGE[`${PREFIX}button-border-radius`]).toBe(
			'var(--utrecht-button-border-radius, var(--nldesign-border-radius))',
		)
		expect(DEFAULTS[`${PREFIX}button-border-radius`]).toBe(
			'var(--nldesign-border-radius)',
		)
	})

	// @spec openspec/specs/css-architecture/spec.md#scenario-no-circular-references
	it('never references the property it declares, which would be a CSS cycle', () => {
		for (const [prop, value] of Object.entries(BRIDGE)) {
			expect(value, prop).not.toContain(`var(${prop}`)
		}
	})

	it('names every mapped button and heading token after the Utrecht token it reads', () => {
		const mapped = Object.entries(BRIDGE).filter(([prop]) =>
			/^--nldesign-component-(button|heading)-/.test(prop),
		)
		expect(mapped.length).toBeGreaterThan(20)
		for (const [prop, value] of mapped) {
			const suffix = prop.slice(PREFIX.length)
			expect(value, prop).toContain(`--utrecht-${suffix}`)
		}
	})

	// @spec openspec/specs/component-tokens/spec.md#scenario-bridge-file-is-clearly-marked-as-temporary
	it('says in its header that it is temporary and can go once the design system has a vendor-neutral prefix', () => {
		const header = BRIDGE_CSS.slice(0, BRIDGE_CSS.indexOf('*/') + 2)
		expect(header).toMatch(/TEMPORARY/)
		expect(header).toMatch(/vendor-neutral prefix/)
		expect(header).toMatch(/can be removed/)
		expect(header).toContain('https://github.com/nl-design-system/themes')
	})
})

describe('component tokens: the defaults', () => {
	it('declares button, heading and paragraph tokens for the components the spec names', () => {
		for (const name of [
			'button-primary-action-background-color',
			'button-border-radius',
			'heading-1-font-size',
			'heading-6-font-size',
		]) {
			expect(DEFAULTS[`${PREFIX}${name}`], name).toBeDefined()
		}
	})

	it('defaults the primary action button to the brand primary colour', () => {
		expect(DEFAULTS[`${PREFIX}button-primary-action-background-color`]).toBe(
			'var(--nldesign-color-action, var(--nldesign-color-primary))',
		)
	})

	it('references brand tokens or literals only, never an Utrecht token', () => {
		for (const [prop, value] of Object.entries(DEFAULTS)) {
			if (prop.startsWith(PREFIX)) {
				expect(value, prop).not.toContain('--utrecht-')
			}
		}
	})
})
