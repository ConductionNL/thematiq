/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Utrecht bridge (component-tokens spec): `--utrecht-*` tokens of an
 * organisation set arrive as `--nldesign-component-*` tokens, and a set that
 * leaves one out gets the default from defaults.css.
 *
 * The stylesheets are cascaded by hand in the order the app loads them
 * (defaults, then the set's tokens, then the bridge) and every `var()` is
 * resolved the way a browser does it, so no server or browser is needed.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const bridgeSource = read('css/systems/nldesign/utrecht-bridge.css')

/**
 * The `:root` custom properties of a stylesheet.
 *
 * @param {string} source The CSS text.
 * @return {Record<string, string>} Property to value, whitespace collapsed.
 */
function rootProps(source) {
	const out = {}
	postcss.parse(source).walkRules(':root', (rule) => {
		rule.walkDecls(/^--/, (d) => {
			out[d.prop] = d.value
				.replace(/\s+/g, ' ')
				.replace(/\( /g, '(')
				.replace(/ \)/g, ')')
		})
	})
	return out
}

const defaults = rootProps(read('css/systems/nldesign/defaults.css'))
const bridge = rootProps(bridgeSource)

/**
 * Split a `var(...)` argument list at its first top-level comma.
 *
 * @param {string} args Text between the outer parentheses.
 * @return {[string, string|null]} Name and fallback.
 */
function splitVar(args) {
	let depth = 0
	for (let i = 0; i < args.length; i++) {
		if (args[i] === '(') depth++
		else if (args[i] === ')') depth--
		else if (args[i] === ',' && depth === 0) {
			return [args.slice(0, i).trim(), args.slice(i + 1).trim()]
		}
	}
	return [args.trim(), null]
}

/**
 * Resolve a value against a cascaded property map, as a browser resolves `var()`.
 *
 * @param {string} value The value.
 * @param {Record<string, string>} env The cascaded custom properties.
 * @return {string|null} The resolved text, or null when it is guaranteed-invalid.
 */
function resolve(value, env) {
	const start = value.indexOf('var(')
	if (start === -1) return value
	let depth = 0
	let end = -1
	for (let i = start + 3; i < value.length; i++) {
		if (value[i] === '(') depth++
		else if (value[i] === ')' && --depth === 0) {
			end = i
			break
		}
	}
	const [name, fallback] = splitVar(value.slice(start + 4, end))
	let inner = name in env ? resolve(env[name], env) : null
	if (inner === null && fallback !== null) inner = resolve(fallback, env)
	if (inner === null) return null
	return resolve(value.slice(0, start) + inner + value.slice(end + 1), env)
}

/**
 * Cascade the layers in load order and resolve one property.
 *
 * @param {string} prop The property to read.
 * @param {Record<string, string>} set Declarations of the organisation token set.
 * @param {boolean} withBridge Whether the bridge is loaded.
 * @return {string|null} The resolved value.
 */
function computed(prop, set = {}, withBridge = true) {
	const env = { ...defaults, ...set, ...(withBridge ? bridge : {}) }
	return env[prop] === undefined ? null : resolve(env[prop], env)
}

describe('the Utrecht bridge', () => {
	it('makes a button and a heading token of the set available as nldesign component tokens', () => {
		const set = {
			'--utrecht-button-primary-action-background-color': '#c00',
			'--utrecht-heading-1-font-size': '2rem',
		}
		expect(
			computed(
				'--nldesign-component-button-primary-action-background-color',
				set,
			),
		).toBe('#c00')
		expect(computed('--nldesign-component-heading-1-font-size', set)).toBe(
			'2rem',
		)
	})

	it('maps a set value onto its component token', () => {
		const set = { '--utrecht-button-border-radius': '4px' }
		expect(computed('--nldesign-component-button-border-radius', set)).toBe(
			'4px',
		)
	})

	it('falls back to the value from defaults.css for a token the set leaves out', () => {
		const brand = { '--nldesign-border-radius': '6px' }
		for (const prop of [
			'--nldesign-component-button-border-radius',
			'--nldesign-component-heading-1-font-size',
		]) {
			expect(computed(prop, brand)).not.toBeNull()
			expect(computed(prop, brand)).toBe(computed(prop, brand, false))
		}
		expect(computed('--nldesign-component-button-border-radius', brand)).toBe(
			'6px',
		)
	})

	// @spec openspec/specs/component-tokens/spec.md#scenario-component-token-defaults-reference-brand-tokens
	it('defaults the primary button to the brand colour', () => {
		expect(
			defaults['--nldesign-component-button-primary-action-background-color'],
		).toContain('var(--nldesign-color-primary)')
		const brand = { '--nldesign-color-primary': '#154273' }
		expect(
			computed(
				'--nldesign-component-button-primary-action-background-color',
				brand,
			),
		).toBe('#154273')
		expect(
			computed(
				'--nldesign-component-button-primary-action-background-color',
				brand,
				false,
			),
		).toBe('#154273')
	})

	it('says in its header that it is temporary, until the NL Design System has a vendor-neutral prefix', () => {
		const header = bridgeSource.slice(0, bridgeSource.indexOf('*/'))
		expect(header).toMatch(/TEMPORARY/)
		expect(header).toMatch(/vendor-neutral prefix/)
		expect(header).toMatch(/this bridge file can be removed/)
		expect(header).toContain('https://github.com/nl-design-system/themes')
	})
})
