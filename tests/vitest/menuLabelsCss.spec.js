/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Nextcloud 32 half of css/show-menu-labels.css: icons hidden, labels
 * visible and styled, entries sized, the active entry marked by weight.
 *
 * The stylesheet is the whole behaviour here, so the spec reads it with
 * postcss and asserts each declaration the menu-labels spec names; it runs
 * without a server. The waffle half is in menuLabelsWaffle.spec.js.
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

/**
 * The declarations of the one top-level rule whose selector list contains `selector`.
 *
 * @param {string} selector The exact selector.
 * @return {Record<string, import('postcss').Declaration>} Declarations by property.
 */
function declsFor(selector) {
	const found = []
	css.walkRules((rule) => {
		if (rule.selectors.map((s) => s.trim()).includes(selector)) {
			const decls = {}
			rule.walkDecls((d) => {
				decls[d.prop] = d
			})
			found.push(decls)
		}
	})
	expect(found.length, `${selector} has exactly one rule`).toBe(1)
	return found[0]
}

/**
 * Assert declarations exist with the given values, each `!important`.
 *
 * @param {string} selector The selector of the rule.
 * @param {Record<string, string>} expected Property to value.
 */
function expectImportant(selector, expected) {
	const decls = declsFor(selector)
	for (const [prop, value] of Object.entries(expected)) {
		expect(decls[prop], `${selector} declares ${prop}`).toBeDefined()
		expect(decls[prop].value).toBe(value)
		expect(decls[prop].important).toBe(true)
	}
}

const LABEL = '#header nav.app-menu .app-menu-entry__label'
const ENTRY = '#header nav.app-menu .app-menu-entry'
const LINK = '#header nav.app-menu .app-menu-entry__link'

describe('show menu labels on the Nextcloud 32 header', () => {
	// @spec openspec/specs/menu-labels/spec.md#scenario-app-menu-icons-hidden
	// @spec openspec/specs/menu-labels/spec.md#scenario-cognitive-accessibility
	it('hides both icon selectors with display none and visibility hidden', () => {
		for (const selector of [
			'#header nav.app-menu .app-menu-icon',
			'#header nav.app-menu .app-menu-entry__icon',
		]) {
			expectImportant(selector, { display: 'none', visibility: 'hidden' })
		}
	})

	// @spec openspec/specs/menu-labels/spec.md#scenario-icons-hidden-for-all-apps
	it('hides icons by class alone, never per app', () => {
		let scoped = 0
		css.walkRules((rule) => {
			if (
				/icon/.test(rule.selector)
				&& /data-app|app-menu-entry\[|:nth-/.test(rule.selector)
			) {
				scoped++
			}
		})
		expect(scoped).toBe(0)
	})

	it('sets no font of its own, so labels keep the application typography', () => {
		const fonts = []
		css.walkDecls(/^font(-family)?$/, (decl) => fonts.push(decl.parent.selector))
		expect(fonts).toEqual([])
	})

	// @spec openspec/specs/menu-labels/spec.md#scenario-labels-made-visible
	it('makes labels visible', () => {
		expectImportant(LABEL, {
			display: 'inline-block',
			visibility: 'visible',
			opacity: '1',
		})
	})

	// @spec openspec/specs/menu-labels/spec.md#scenario-label-typography
	// @spec openspec/specs/menu-labels/spec.md#scenario-active-item-distinguished-by-font-weight
	// @spec openspec/specs/menu-labels/spec.md#scenario-labels-with-nowrap-prevent-wrapping
	it('types labels at 14px, weight 400, line height 1.4, nowrap, and the active label at 600', () => {
		expectImportant(LABEL, {
			'font-size': '14px',
			'font-weight': '400',
			'line-height': '1.4',
			'white-space': 'nowrap',
		})
		expectImportant(
			'#header nav.app-menu .app-menu-entry--active .app-menu-entry__label',
			{ 'font-weight': '600' },
		)
	})

	// @spec openspec/specs/menu-labels/spec.md#scenario-label-positioning-overrides-nextcloud-defaults
	it('overrides the default label positioning', () => {
		expectImportant(LABEL, {
			position: 'static',
			transform: 'none',
			'max-width': 'none',
			'text-align': 'center',
		})
	})

	// @spec openspec/specs/menu-labels/spec.md#scenario-label-padding-for-spacing
	it('pads labels 0 8px and aligns them in the middle', () => {
		expectImportant(LABEL, { padding: '0 8px', 'vertical-align': 'middle' })
	})

	// @spec openspec/specs/menu-labels/spec.md#scenario-menu-entry-dimensions
	// @spec openspec/specs/menu-labels/spec.md#scenario-menu-stretches-to-accommodate-all-labels
	it('sizes each entry to its label, never below 80px', () => {
		expectImportant(ENTRY, {
			height: 'var(--header-height)',
			'min-width': '80px',
			width: 'auto',
			'flex-shrink': '0',
		})
	})

	// @spec openspec/specs/menu-labels/spec.md#scenario-menu-entry-link-layout
	it('lays the entry link out as a centred column over the full entry height', () => {
		expectImportant(LINK, {
			display: 'flex',
			'flex-direction': 'column',
			'align-items': 'center',
			'justify-content': 'center',
			height: '100%',
			padding: '0',
		})
	})

	// @spec openspec/specs/menu-labels/spec.md#scenario-default-active-indicator-removed
	it('removes the default active dot', () => {
		expectImportant('#header nav.app-menu .app-menu-entry--active::before', {
			'background-color': 'transparent',
			opacity: '0',
		})
	})

	// @spec openspec/specs/menu-labels/spec.md#scenario-active-state-visible-on-all-backgrounds
	it('leaves the label colour to the header text token', () => {
		expect(declsFor(LABEL).color).toBeUndefined()
		expect(
			declsFor(
				'#header nav.app-menu .app-menu-entry--active .app-menu-entry__label',
			).color,
		).toBeUndefined()
	})
})

describe('show menu labels leave the overflow menu working', () => {
	// @spec openspec/specs/menu-labels/spec.md#scenario-menu-overflow-icons-preserved
	it('never hides the overflow trigger or its dropdown', () => {
		const hidden = []
		css.walkRules((rule) => {
			const hides = rule.nodes.some((node) => node.type === 'decl'
				&& ((node.prop === 'display' && node.value === 'none')
					|| (node.prop === 'visibility' && node.value === 'hidden')))
			if (!hides) {
				return
			}
			for (const selector of rule.selectors) {
				if (/more|overflow|popover|popup/i.test(selector)) {
					hidden.push(selector.trim())
				}
			}
		})
		expect(hidden).toEqual([])
	})
})
