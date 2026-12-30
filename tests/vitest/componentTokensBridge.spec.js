/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * How the Utrecht bridge turns --utrecht-* tokens into --nldesign-component-*
 * tokens, and what the defaults layer falls back to, read from the CSS files.
 *
 * @spec openspec/specs/component-tokens/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const SYSTEM = path.resolve(__dirname, '../../css/systems/nldesign')
const bridgeSource = fs.readFileSync(path.join(SYSTEM, 'utrecht-bridge.css'), 'utf8')
const defaultsSource = fs.readFileSync(path.join(SYSTEM, 'defaults.css'), 'utf8')
const flat = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ')
const bridge = flat(bridgeSource)
const defaults = flat(defaultsSource)

describe('Requirement: Component tokens bridged from the NL Design System', () => {
	it.each([
		['button-primary-action-background-color', 'utrecht-button-primary-action-background-color'],
		['heading-1-font-size', 'utrecht-heading-1-font-size'],
		['button-border-radius', 'utrecht-button-border-radius'],
	])('Scenario: Bridge maps Utrecht tokens to nldesign, --nldesign-component-%s reads --%s', (component, utrecht) => {
		expect(bridge).toContain(`--nldesign-component-${component}: var(`)
		expect(bridge).toMatch(new RegExp(`--nldesign-component-${component}: var\\([^;]*--${utrecht},`))
	})

	it('Scenario: Bridge falls back to defaults, the button radius falls back to the default border radius', () => {
		expect(bridge).toMatch(/--nldesign-component-button-border-radius: var\( ?--utrecht-button-border-radius, ?var\(--nldesign-border-radius\) ?\);/)
		expect(defaults).toContain('--nldesign-component-button-border-radius: var(--nldesign-border-radius);')
	})

	it('Scenario: Bridge file is clearly marked as temporary, its header says so, names the removal condition and the themes repository', () => {
		const header = bridgeSource.slice(0, bridgeSource.indexOf('*/'))

		expect(header).toContain('TEMPORARY')
		expect(header).toContain('this bridge file can be removed')
		expect(header).toContain('vendor-neutral prefix')
		expect(header).toContain('https://github.com/nl-design-system/themes')
	})
})

describe('Requirement: Component token defaults', () => {
	it('Scenario: Component token defaults reference brand tokens, the primary action background ends in the primary colour', () => {
		expect(defaults).toMatch(/--nldesign-component-button-primary-action-background-color: var\( ?--nldesign-color-action, ?var\(--nldesign-color-primary\) ?\);/)
	})
})
