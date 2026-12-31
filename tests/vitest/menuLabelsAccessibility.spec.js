/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * What css/show-menu-labels.css guarantees for people who navigate by the
 * app's name: the name Nextcloud already renders in each entry is the one made
 * visible, so the visible text and the accessible name stay the same text, and
 * nothing in the sheet generates, hides or clips a name. Read with postcss, so
 * it runs without a server.
 *
 * @spec openspec/specs/menu-labels/spec.md#scenario-screen-reader-improvement
 * @spec openspec/specs/menu-labels/spec.md#scenario-cognitive-accessibility
 * @spec openspec/specs/menu-labels/spec.md#scenario-feature-satisfies-wcag-guidelines
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const css = postcss.parse(
	fs.readFileSync(path.join(root, 'css/show-menu-labels.css'), 'utf8'),
)

/** The selectors that carry an app's name, one per header Nextcloud ships. */
const NAME_SELECTORS = [
	'#header nav.app-menu .app-menu-entry__label',
	'#header nav.app-menu .app-menu__current-app-name',
	'.app-menu__popover .app-item__label',
]

/**
 * The declarations of every rule whose selector list contains `selector`.
 *
 * @param {string} selector The exact selector.
 * @return {Record<string, string>} Values by property, later rules winning.
 */
function declsFor(selector) {
	const decls = {}
	css.walkRules((rule) => {
		if (rule.selectors.map((s) => s.trim()).includes(selector)) {
			rule.walkDecls((d) => {
				decls[d.prop] = d.value.replace(/\s*!important/, '')
			})
		}
	})
	return decls
}

describe('Requirement: Accessibility Improvement', () => {
	it('Scenario: Screen reader improvement, shows the name the entry already renders and hides none of them', () => {
		for (const selector of NAME_SELECTORS) {
			const decls = declsFor(selector)
			expect(decls.visibility, selector).toBe('visible')
			expect(decls.opacity, selector).toBe('1')
			expect(decls.display, selector).toMatch(/^(inline-block|block)$/)
		}
	})

	it('Scenario: Screen reader improvement, writes no text of its own, so the visible name is the accessible name', () => {
		let generated = 0
		css.walkDecls('content', () => {
			generated += 1
		})
		expect(generated).toBe(0)
	})

	it('Scenario: Cognitive accessibility, a name is shown for the current app and for every tile of the grid', () => {
		expect(declsFor('#header nav.app-menu .app-menu__current-app').display).toBe(
			'flex',
		)
		expect(declsFor('.app-menu__popover .app-item__label').display).toBe('block')
		expect(declsFor('#header nav.app-menu .app-menu-entry__label').display).toBe(
			'inline-block',
		)
	})

	it('Scenario: Feature satisfies WCAG guidelines, no name is clipped, collapsed or typed so small it cannot be read', () => {
		for (const selector of NAME_SELECTORS) {
			const decls = declsFor(selector)
			expect(decls.clip, selector).toBeUndefined()
			expect(decls['clip-path'], selector).toBeUndefined()
			expect(decls['text-indent'], selector).toBeUndefined()
			expect(decls.height, selector).toBeUndefined()
			if (decls['font-size'] !== undefined) {
				expect(
					parseFloat(decls['font-size']),
					selector,
				).toBeGreaterThanOrEqual(14)
			}
		}
		expect(
			declsFor('#header nav.app-menu .app-menu-entry__label')['max-width'],
		).toBe('none')
	})
})
