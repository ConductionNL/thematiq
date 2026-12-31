/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * With no component token set, every scope rule in css/component-scopes.css
 * hands its component the global it had before the layer existed: the rule
 * redirects a Nextcloud variable to `var(<component token>, <captured global>)`,
 * and the capture on `body` copies whatever the page declares for that global.
 * So an unset component token is indistinguishable from stock, and when an
 * admin overrides a brand global, a component with no token of its own takes
 * the admin's value.
 *
 * Every declaration is evaluated by substituting its var() chain: component
 * and `--nldesign-*` tokens undefined, each `--thematiq-global-*` through its
 * capture declaration, every other variable as the page's own value.
 *
 * @spec openspec/specs/component-tokens/spec.md
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const ast = postcss.parse(
	fs.readFileSync(path.join(root, 'css/component-scopes.css'), 'utf8'),
)

/**
 * Rules that paint a fixed value with `!important` instead of redirecting a
 * global, each with the value Nextcloud itself paints there (so with the token
 * unset the component still looks as it did).
 */
const PAINTS_NEXTCLOUDS_OWN = {
	'--user-status-color-online': '#2D7B41',
	'--input-border-color': 'page(--color-main-text)',
}

const isCapture = (rule) => rule.selector.trim().startsWith('body')

const capture = new Map()
ast.walkRules((rule) => {
	if (isCapture(rule)) {
		rule.walkDecls(/^--/, (decl) => capture.set(decl.prop, decl.value))
	}
})

/**
 * Substitutes every var() in a value against a lookup.
 *
 * @param {string} value The raw value.
 * @param {Function} lookup Property name to value, or undefined when unset.
 * @return {string|undefined} The substituted value, undefined when invalid.
 */
function substitute(value, lookup) {
	const at = value.indexOf('var(')
	if (at === -1) {
		return value.trim()
	}
	let depth = 0
	let end = at + 4
	for (; end < value.length; end++) {
		if (value[end] === '(') {
			depth++
		} else if (value[end] === ')') {
			if (depth === 0) {
				break
			}
			depth--
		}
	}
	const inner = value.slice(at + 4, end)
	const comma = inner.indexOf(',')
	const name = (comma === -1 ? inner : inner.slice(0, comma)).trim()
	let resolved = lookup(name)
	if (resolved === undefined && comma !== -1) {
		resolved = substitute(inner.slice(comma + 1), lookup)
	}
	if (resolved === undefined) {
		return undefined
	}
	return substitute(value.slice(0, at) + resolved + value.slice(end + 1), lookup)
}

/**
 * Every custom property a scope rule declares, evaluated with no token set.
 *
 * @param {Function} page Global name to the value the page declares for it.
 * @return {Array<{selector: string, prop: string, value: string|undefined}>} The evaluated declarations.
 */
function evaluate(page) {
	const atBody = (name) =>
		name.startsWith('--nldesign-') ? undefined : page(name)
	const inScope = (name) => {
		if (name.startsWith('--nldesign-')) {
			return undefined
		}
		if (capture.has(name)) {
			return substitute(capture.get(name), atBody)
		}
		if (name.startsWith('--thematiq-')) {
			return `uncaptured(${name})`
		}
		return page(name)
	}
	const out = []
	ast.walkRules((rule) => {
		if (isCapture(rule) || rule.parent.type === 'atrule') {
			return
		}
		rule.walkDecls(/^--/, (decl) => {
			// A component token aliased to another inside a scope is not a
			// Nextcloud global; it is undefined when nothing sets either.
			if (decl.prop.startsWith('--nldesign-')) {
				return
			}
			out.push({
				selector: rule.selector.replace(/\s+/g, ' '),
				prop: decl.prop,
				value: substitute(decl.value, inScope),
			})
		})
	})
	return out
}

describe('component-tokens: the capture falls back to what the page declares', () => {
	// @spec openspec/specs/component-tokens/spec.md#scenario-an-unset-component-token-is-indistinguishable-from-stock
	it('an unset component token is indistinguishable from stock', () => {
		const page = (name) => `page(${name})`
		const rows = evaluate(page)

		expect(rows.length).toBeGreaterThan(100)
		for (const { selector, prop, value } of rows) {
			const stock = PAINTS_NEXTCLOUDS_OWN[prop] ?? page(prop)
			expect(value, `${selector} ${prop}`).toBe(stock)
		}
	})

	// @spec openspec/specs/component-tokens/spec.md#scenario-the-capture-loses-to-an-admin-override
	it('the capture loses to an admin override: a component with no token of its own takes the admin value', () => {
		const admin = (name) => `admin(${name})`
		const rows = evaluate(admin)

		const primary = rows.filter((row) => row.prop === '--color-primary-element')
		expect(primary.length).toBeGreaterThan(5)
		for (const { selector, prop, value } of rows) {
			if (prop in PAINTS_NEXTCLOUDS_OWN) {
				continue
			}
			expect(value, `${selector} ${prop}`).toBe(admin(prop))
		}
	})

	// @spec openspec/specs/component-tokens/spec.md#scenario-off-is-a-no-op-on-an-instance-that-never-themed-a-component
	it('off is a no-op on an instance that never themed a component: every primary-coloured component resolves to the brand primary', () => {
		const brand = (name) => `brand(${name})`
		const primaries = evaluate(brand).filter((row) =>
			row.prop.startsWith('--color-primary-element'),
		)

		expect(primaries.length).toBeGreaterThan(5)
		for (const { selector, prop, value } of primaries) {
			expect(value, `${selector} ${prop}`).toBe(brand(prop))
		}
	})
})
