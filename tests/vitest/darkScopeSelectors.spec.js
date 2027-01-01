/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Which dark block applies to which body (dark-mode spec, "Dark Scope
 * Selectors"). The generated dark file of a shipped set is parsed, and each
 * `body` selector is evaluated against bodies that carry the attributes
 * Nextcloud's theming puts there: the media-scoped block for the automatic
 * theme and the anonymous login page, the explicit block for an explicit dark
 * choice, and neither for an explicit light one. The `:root` twins use
 * `:has()`, which jsdom lacks; their shape is pinned by
 * tests/Unit/Service/DarkPaletteServiceTest.php.
 *
 * @spec openspec/specs/dark-mode/spec.md#scenario-os-switch-flips-theme-live-without-app-involvement
 * @spec openspec/specs/dark-mode/spec.md#scenario-both-kinds-of-dark-user-see-the-same-override
 * @spec openspec/specs/dark-mode/spec.md#scenario-a-light-theme-user-is-not-affected-by-dark-values
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const dark = postcss.parse(
	fs.readFileSync(path.join(root, 'css/tokens/dark/amsterdam.css'), 'utf8'),
)

/**
 * The `body ...` selectors of the rules, split by whether an at-rule wraps them.
 *
 * @return {{media: string[], explicit: string[], mediaQuery: string}} The selectors.
 */
function bodySelectors() {
	const media = []
	const explicit = []
	let mediaQuery = ''
	dark.walkRules((rule) => {
		const bodies = rule.selectors
			.map((s) => s.trim())
			.filter((s) => s.startsWith('body'))
		if (rule.parent.type === 'atrule') {
			mediaQuery = `${rule.parent.name} ${rule.parent.params}`
			media.push(...bodies)
		} else {
			explicit.push(...bodies)
		}
	})
	return { media, explicit, mediaQuery }
}

/**
 * Whether any selector of the list matches a body with the given attributes.
 *
 * @param {string[]} selectors The selectors.
 * @param {Record<string, string>} attributes The body's attributes.
 * @return {boolean} True when one matches.
 */
function matches(selectors, attributes) {
	document.body.removeAttribute('data-theme-default')
	for (const name of [...document.body.getAttributeNames()]) {
		document.body.removeAttribute(name)
	}
	for (const [name, value] of Object.entries(attributes)) {
		document.body.setAttribute(name, value)
	}
	return selectors.some((s) => document.body.matches(s))
}

describe('the scope of a generated dark file', () => {
	const { media, explicit, mediaQuery } = bodySelectors()

	it('keeps the automatic block inside prefers-color-scheme: dark and the explicit block outside it', () => {
		expect(mediaQuery).toBe('media (prefers-color-scheme: dark)')
		expect(media.length).toBeGreaterThan(0)
		expect(explicit).toEqual([
			'body[data-theme-dark]',
			'body[data-themes*=dark]',
		])
	})

	// @spec openspec/specs/dark-mode/spec.md#scenario-auto-theme-follows-a-dark-os
	it('applies the media block to the System default theme on a dark OS', () => {
		const body = { 'data-theme-default': '', 'data-themes': 'default' }
		expect(matches(media, body)).toBe(true)
		expect(matches(explicit, body)).toBe(false)
	})

	// @spec openspec/specs/dark-mode/spec.md#scenario-explicit-light-choice-on-a-dark-os-stays-light
	it('applies neither block to an explicit light choice', () => {
		const body = { 'data-theme-light': '', 'data-themes': 'light' }
		expect(matches(media, body)).toBe(false)
		expect(matches(explicit, body)).toBe(false)
	})

	// @spec openspec/specs/dark-mode/spec.md#scenario-explicit-dark-choice-on-a-light-os-renders-dark
	it('applies the explicit block to an explicit dark choice and keeps the media block off it', () => {
		const body = { 'data-theme-dark': '', 'data-themes': 'dark' }
		expect(matches(explicit, body)).toBe(true)
		expect(matches(media, body)).toBe(false)
	})

	// @spec openspec/specs/dark-mode/spec.md#scenario-anonymous-login-page-follows-the-os
	it('applies the media block to an anonymous page with no theme attributes', () => {
		expect(matches(media, { 'data-themes': '' })).toBe(true)
		expect(matches(media, {})).toBe(true)
	})
})
