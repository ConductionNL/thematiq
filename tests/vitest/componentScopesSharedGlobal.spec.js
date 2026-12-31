/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Two components that consume the same Nextcloud global move independently.
 * The login button and every other primary button both paint from
 * `--color-primary-element`; css/component-scopes.css redirects that global
 * inside each component to the component's own token. Setting the login
 * button's token must recolour the login button and leave every other primary
 * button on the brand colour.
 *
 * The cascade for the custom properties is resolved here by hand (jsdom does
 * not resolve var()): for each element the matching declaration with the
 * highest specificity, later in the sheet on a tie, wins; an element with no
 * declaration of its own inherits its parent's computed value; `var()` is
 * substituted against the element's own computed values.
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

const BRAND = 'rgb(1, 2, 3)'
const LOGIN = 'rgb(200, 0, 0)'

/**
 * Specificity of one simple selector list entry as [ids, classes, types].
 * `:where()` counts nothing, `:not()` counts its argument.
 *
 * @param {string} selector The selector.
 * @return {number[]} The specificity.
 */
function specificity(selector) {
	let s = selector.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, '')
	s = s.replace(/:not\(((?:[^()]|\([^()]*\))*)\)/g, ' $1')
	s = s.replace(/\[[^\]]*\]/g, () => {
		return ' .attr'
	})
	const ids = (s.match(/#[\w-]+/g) || []).length
	const classes = (s.match(/[.:][\w-]+/g) || []).length
	const types = (
		s.replace(/[#.:][\w-]+/g, ' ').match(/(^|[\s>+~])[a-z][\w-]*/gi) || []
	).length
	return [ids, classes, types]
}

/**
 * Compares two specificities.
 *
 * @param {number[]} a First.
 * @param {number[]} b Second.
 * @return {number} Negative, zero or positive.
 */
function compare(a, b) {
	for (let i = 0; i < 3; i++) {
		if (a[i] !== b[i]) {
			return a[i] - b[i]
		}
	}
	return 0
}

/**
 * Custom-property declarations of the sheet that match the element, as a map
 * of property to winning raw value.
 *
 * @param {Element} element The element.
 * @return {Map<string, string>} The declared values.
 */
function declared(element) {
	const best = new Map()
	let order = 0
	ast.walkRules((rule) => {
		if (rule.parent.type === 'atrule') {
			return
		}
		const hits = rule.selectors
			.map((selector) => selector.trim())
			.filter((selector) => {
				try {
					return element.matches(selector)
				} catch {
					return false
				}
			})
		if (hits.length === 0) {
			return
		}
		const spec = hits.map(specificity).sort(compare).pop()
		order++
		rule.walkDecls(/^--/, (decl) => {
			const prev = best.get(decl.prop)
			if (!prev || compare(spec, prev.spec) >= 0) {
				best.set(decl.prop, { spec, order, value: decl.value })
			}
		})
	})
	return new Map([...best].map(([prop, { value }]) => [prop, value]))
}

/**
 * Substitutes every var() in a value against a lookup.
 *
 * @param {string} value The raw value.
 * @param {Function} lookup Property name to value or undefined.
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
 * The computed value of a custom property on an element.
 *
 * @param {Element|null} element The element; null is above the document.
 * @param {string} prop The property.
 * @param {Map<string, string>} rootValues What `:root` declares (core and the set).
 * @return {string|undefined} The value.
 */
function computed(element, prop, rootValues) {
	if (element === null) {
		return undefined
	}
	const own =
		element === element.ownerDocument.documentElement
			? rootValues
			: declared(element)
	if (own.has(prop)) {
		return substitute(own.get(prop), (name) =>
			computed(element, name, rootValues),
		)
	}
	return computed(element.parentElement, prop, rootValues)
}

/**
 * Renders the login page and an app page, returning their primary buttons.
 *
 * @return {{login: Element, appButtons: Element[]}} The buttons.
 */
function pages() {
	document.body.id = 'body-login'
	document.body.innerHTML =
		'<form class="login-form"><button type="submit" class="button-vue button-vue--primary">Log in</button></form>'
	const login = document.querySelector('button')
	const appDoc = document.implementation.createHTMLDocument('app')
	appDoc.body.id = 'body-user'
	appDoc.body.innerHTML =
		'<div id="content"><button class="button-vue button-vue--primary">Save</button><input type="submit" class="primary" value="Go"></div>'
	return { login, appButtons: [...appDoc.querySelectorAll('button, input')] }
}

/**
 * The colour a button paints its fill with.
 *
 * @param {Element} button The button.
 * @param {Map<string, string>} rootValues `:root` declarations.
 * @return {string|undefined} The colour.
 */
function fill(button, rootValues) {
	return computed(button, '--color-primary-element', rootValues)
}

describe('component-tokens: two components sharing one global move independently', () => {
	// @spec openspec/specs/component-tokens/spec.md#scenario-two-components-sharing-one-global-move-independently
	it('the login button takes its own token while every other primary button keeps the brand', () => {
		const rootValues = new Map([
			['--color-primary-element', BRAND],
			['--nldesign-component-login-button-background-color', LOGIN],
		])
		const { login, appButtons } = pages()

		expect(fill(login, rootValues)).toBe(LOGIN)
		expect(appButtons.length).toBe(2)
		for (const button of appButtons) {
			expect(fill(button, rootValues)).toBe(BRAND)
		}
	})

	it('without the login token, the login button is on the brand too', () => {
		const rootValues = new Map([['--color-primary-element', BRAND]])
		const { login, appButtons } = pages()

		expect(fill(login, rootValues)).toBe(BRAND)
		for (const button of appButtons) {
			expect(fill(button, rootValues)).toBe(BRAND)
		}
	})

	// @spec openspec/specs/component-tokens/spec.md#scenario-the-scope-does-not-need-to-outrank-the-brand-layer
	it('the scope does not need to outrank the brand layer: a token wins over an !important global on :root without !important of its own', () => {
		// custom-overrides.css declares the global on :root with !important;
		// importance only ranks declarations on the same element, and the
		// button inherits nothing it declares itself.
		const ADMIN = 'rgb(9, 9, 9)'
		const TOKEN = 'rgb(0, 120, 0)'
		const rootValues = new Map([
			['--color-primary-element', ADMIN],
			['--nldesign-component-button-primary-action-background-color', TOKEN],
		])
		const { appButtons } = pages()
		for (const button of appButtons) {
			expect(fill(button, rootValues)).toBe(TOKEN)
		}

		const important = []
		ast.walkRules((rule) => {
			rule.walkDecls('--color-primary-element', (decl) => {
				if (decl.important) {
					important.push(rule.selector)
				}
			})
		})
		expect(important).toEqual([])
	})
})
