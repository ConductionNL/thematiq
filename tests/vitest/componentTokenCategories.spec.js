/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The component token categories the component-tokens spec lists for buttons,
 * form inputs and typography: the Utrecht bridge or the defaults declare a
 * `--nldesign-component-*` token for each named property and state, so a token
 * set that defines the `--utrecht-*` one reaches the component.
 *
 * @spec openspec/specs/component-tokens/spec.md#scenario-button-tokens
 * @spec openspec/specs/component-tokens/spec.md#scenario-form-input-tokens
 * @spec openspec/specs/component-tokens/spec.md#scenario-typography-tokens
 */
import { describe, expect, it } from 'vitest'
import fs from 'fs'
import path from 'path'

const bridge = ['utrecht-bridge.css', 'defaults.css']
	.map((file) =>
		fs.readFileSync(
			path.resolve(__dirname, '../../css/systems/nldesign', file),
			'utf8',
		),
	)
	.join('\n')
	.replace(/\/\*[\s\S]*?\*\//g, '')

/** Every `--nldesign-component-*` token the bridge or the defaults declare. */
const declared = new Set(
	[...bridge.matchAll(/(--nldesign-component-[a-z0-9-]+)\s*:/g)].map(
		(match) => match[1],
	),
)

/**
 * The tokens of a component and state that the bridge does not declare.
 *
 * @param {string} component The component part of the token name, such as `button-hover`.
 * @param {string[]} properties The properties the spec names.
 * @return {string[]} The missing token names.
 */
function missing(component, properties) {
	return properties
		.map((property) => `--nldesign-component-${component}-${property}`)
		.filter((token) => !declared.has(token))
}

describe('Requirement: Component Token Categories', () => {
	it('Scenario: Button tokens, every named property exists for the button', () => {
		expect(
			missing('button', [
				'background-color',
				'color',
				'border-radius',
				'border-width',
				'border-color',
				'font-family',
				'font-size',
				'padding-block',
				'padding-inline',
			]),
		).toEqual([])
	})

	it('Scenario: Button tokens, every named state has a token', () => {
		for (const state of [
			'hover',
			'active',
			'disabled',
			'focus',
			'primary-action',
			'secondary-action',
		]) {
			const own = [...declared].filter((token) =>
				token.startsWith(`--nldesign-component-button-${state}-`),
			)
			expect(own.length, `button ${state}`).toBeGreaterThan(0)
		}
	})

	it('Scenario: Form input tokens, the four components and their states exist', () => {
		for (const component of [
			'textbox',
			'form-field',
			'form-select',
			'form-fieldset',
		]) {
			const own = [...declared].filter((token) =>
				token.startsWith(`--nldesign-component-${component}-`),
			)
			expect(own.length, component).toBeGreaterThan(0)
		}
		for (const state of ['focus', 'hover', 'disabled', 'invalid']) {
			const own = [...declared].filter((token) =>
				token.startsWith(`--nldesign-component-textbox-${state}-`),
			)
			expect(own.length, `textbox ${state}`).toBeGreaterThan(0)
		}
		const selectFocus = [...declared].filter((token) =>
			/^--nldesign-component-(form-select|select)-focus-/.test(token),
		)
		expect(selectFocus.length, 'select focus').toBeGreaterThan(0)
	})

	it('Scenario: Typography tokens, heading levels 1 to 6 and the paragraph carry their properties', () => {
		for (let level = 1; level <= 6; level += 1) {
			expect(
				missing(`heading-${level}`, [
					'font-size',
					'font-weight',
					'line-height',
					'color',
				]),
				`heading ${level}`,
			).toEqual([])
		}
		expect(missing('paragraph', ['font-size', 'line-height', 'color'])).toEqual(
			[],
		)
	})

	it('refuses a property the bridge does not declare, so the check can fail', () => {
		expect(missing('button', ['no-such-property'])).toEqual([
			'--nldesign-component-button-no-such-property',
		])
	})
})
