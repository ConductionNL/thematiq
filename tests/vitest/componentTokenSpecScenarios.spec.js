/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The component tokens the spec names: button, form input and typography.
 *
 * Each case reads css/systems/nldesign/defaults.css and checks that every
 * token the scenario lists is declared, so a dropped token fails here.
 *
 * @spec openspec/specs/component-tokens/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const PREFIX = '--nldesign-component-'

/**
 * Custom properties declared on the stylesheet's `:root` rules.
 *
 * @param {string} rel Path of the stylesheet from the repository root.
 * @return {Record<string, string>} Property to raw value.
 */
function rootTokens(rel) {
	const tokens = {}
	postcss
		.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'))
		.walkRules((rule) => {
			if (rule.parent.type === 'root' && rule.selector.trim() === ':root') {
				rule.walkDecls(/^--/, (d) => {
					tokens[d.prop] = d.value.replace(/\s+/g, ' ').trim()
				})
			}
		})
	return tokens
}

const DEFAULTS = rootTokens('css/systems/nldesign/defaults.css')

/**
 * The component tokens of one component prefix, without the shared prefix.
 *
 * @param {string} component The component, for example `button`.
 * @return {string[]} Token names after `--nldesign-component-<component>-`.
 */
function tokensOf(component) {
	const start = `${PREFIX}${component}-`
	return Object.keys(DEFAULTS)
		.filter((p) => p.startsWith(start))
		.map((p) => p.slice(start.length))
}

describe('component tokens named by the spec scenarios', () => {
	// @spec openspec/specs/component-tokens/spec.md#scenario-button-tokens
	it('supports the button tokens and their state variants', () => {
		const names = tokensOf('button')
		for (const base of [
			'background-color',
			'color',
			'border-radius',
			'border-width',
			'border-color',
			'font-family',
			'font-size',
			'padding-block',
			'padding-inline',
		]) {
			expect(names, base).toContain(base)
		}
		for (const state of [
			'hover',
			'active',
			'disabled',
			'focus',
			'primary-action',
			'secondary-action',
		]) {
			expect(
				names.some((n) => n.startsWith(`${state}-`)),
				state,
			).toBe(true)
		}
	})

	// @spec openspec/specs/component-tokens/spec.md#scenario-form-input-tokens
	it('supports the textbox, form field, select and fieldset tokens with their states', () => {
		const textbox = tokensOf('textbox')
		for (const state of ['focus', 'hover', 'disabled', 'invalid']) {
			expect(
				textbox.some((n) => n.startsWith(`${state}-`)),
				`textbox ${state}`,
			).toBe(true)
		}
		expect(tokensOf('form-field').length).toBeGreaterThan(0)
		expect(tokensOf('form-select')).toContain('focus-border-color')
		expect(tokensOf('form-fieldset').length).toBeGreaterThan(0)
	})

	// @spec openspec/specs/component-tokens/spec.md#scenario-typography-tokens
	it('supports four tokens for each heading level and the paragraph tokens', () => {
		for (let level = 1; level <= 6; level++) {
			for (const prop of [
				'font-size',
				'font-weight',
				'line-height',
				'color',
			]) {
				expect(
					DEFAULTS[`${PREFIX}heading-${level}-${prop}`],
					`h${level} ${prop}`,
				).toBeDefined()
			}
		}
		for (const prop of ['font-size', 'line-height', 'color']) {
			expect(
				DEFAULTS[`${PREFIX}paragraph-${prop}`],
				`paragraph ${prop}`,
			).toBeDefined()
		}
	})

	// @spec openspec/specs/component-tokens/spec.md#scenario-component-token-defaults-are-self-consistent
	it('gives every default a value of its own that never points at another component token that is missing', () => {
		for (const [prop, value] of Object.entries(DEFAULTS)) {
			if (!prop.startsWith(PREFIX)) {
				continue
			}
			expect(value, prop).not.toBe('')
			for (const [, ref] of value.matchAll(
				/var\(\s*(--nldesign-component-[\w-]+)/g,
			)) {
				expect(DEFAULTS[ref], `${prop} reads ${ref}`).toBeDefined()
			}
		}
	})
})
