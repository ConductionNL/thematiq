/**
 * css/workplace-apps/contacts.css: Contacts drawn as the CtContact, CtEdit, CtSettings and CtPhone
 * boards (screens-src/conduction/ContactsApp.buildmap.md in design-system). Asserts the rules the
 * build map names and the token discipline of the sheet.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-app-sheets/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const SOURCE = fs.readFileSync(
	path.join(ROOT, 'css/workplace-apps/contacts.css'),
	'utf8',
)
const root = postcss.parse(SOURCE)

/** The declarations of the first rule whose selector contains the text. */
function declarations(selectorPart, endsWith = false) {
	let found = null
	root.walkRules((rule) => {
		const selector = rule.selector.replace(/\s+/g, ' ')
		if (
			found === null
			&& (endsWith
				? selector.endsWith(selectorPart)
				: selector.includes(selectorPart))
		) {
			found = Object.fromEntries(
				rule.nodes
					.filter((n) => n.type === 'decl')
					.map((n) => [
						n.prop,
						n.important ? n.value + ' !important' : n.value,
					]),
			)
		}
	})
	return found
}

describe('Contacts sheet', () => {
	it('sets the app layer mark', () => {
		expect(SOURCE).toMatch(/--thematiq-app-layer: contacts;/)
	})

	it('draws the navigation at 264px and the list at 300px', () => {
		expect(declarations('.app-contacts #app-navigation-vue').width).toBe(
			'var(--thematiq-app-navigation-width, 264px)',
		)
		expect(declarations('.app-content-list.content-list').width).toBe('300px')
	})

	it('draws the wide New contact button as a 40px ghost (compact bar)', () => {
		const button = declarations('.new-contact-button-wide')
		expect(button.height).toBe('40px')
		expect(button['min-height']).toBe('40px')
		expect(button.background).toBe('var(--ct-panel)')
		expect(button.border).toBe('1px solid var(--ct-field-edge)')
	})

	it('marks the open contact row with the inset accent bar', () => {
		const open = declarations('.list-item__wrapper--active .list-item')
		expect(open['box-shadow']).toBe('inset 3px 0 0 var(--ct-accent)')
		expect(open.background).toBe('var(--ct-open)')
	})

	it('draws list and header avatars as hexes', () => {
		expect(
			declarations('.contacts-list__item-icon .avatardiv')['clip-path'],
		).toBe('var(--ct-hex)')
		expect(declarations('.contact-header-avatar__photo')['clip-path']).toBe(
			'var(--ct-hex)',
		)
	})

	it('keeps every icon button at a 44px or 40px target', () => {
		expect(declarations('.quick-actions :is(').height).toBe('44px')
		expect(
			declarations('.property__actions .action-item__menutoggle').height,
		).toBe('44px')
		expect(declarations('.contact-header-avatar__menu').height).toBe('40px')
	})

	it('gives inline links in a value a 24px line box', () => {
		const link = declarations('.property__value p a')
		expect(link['min-height']).toBe('24px')
		expect(link['line-height']).toBe('24px')
		expect(link['text-decoration']).toBe('underline')
	})

	it('lays the property label column at 200px and the value at 300px', () => {
		expect(declarations('.property__row .property__label').width).toBe('200px')
		expect(
			declarations('.app-contacts .property__row .property__value', true)
				.width,
		).toBe('300px')
	})

	it('draws the settings dialog address books on a 44px grid', () => {
		expect(
			declarations('.settings-addressbook-list')['grid-template-columns'],
		).toBe('44px minmax(0, 1fr) 44px 44px')
	})

	it('feeds the shared layout grounds through tokens, so dark is cobalt-800 as the Ct boards', () => {
		expect(SOURCE).toMatch(
			/--thematiq-global-color-main-background: var\(--ct-panel\);/,
		)
		expect(SOURCE).toMatch(
			/--nldesign-component-navigation-background-color: var\(--ct-panel\);/,
		)
		expect(SOURCE).toMatch(
			/\.app-content-wrapper \{[^}]*--color-main-background: var\(--ct-panel\);/,
		)
	})

	it('draws the phone search row 56px with a 44px transparent toggle (CtPhone)', () => {
		expect(SOURCE).toMatch(
			/\.search-contacts-field \.input-field \{\s*margin-block-start: 0;/,
		)
		expect(SOURCE).toMatch(
			/\.app-navigation-toggle \{\s*--button-size: 44px;[^}]*background: transparent;/,
		)
	})

	it('flips the dark scheme once, on the local names only', () => {
		const dark = []
		root.walkRules((rule) => {
			if (/data-theme-dark/.test(rule.selector)) {
				dark.push(rule)
			}
		})
		expect(dark.length).toBeGreaterThan(0)
		for (const rule of dark) {
			rule.walkDecls((decl) => {
				expect(decl.prop.startsWith('--ct-')).toBe(true)
			})
		}
	})

	it('uses no colour literal outside a var() fallback', () => {
		const literals = []
		root.walkDecls((decl) => {
			if (decl.prop.startsWith('--')) {
				return
			}
			if (/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(decl.value)) {
				literals.push(decl.parent.selector + ' { ' + decl.prop + ' }')
			}
		})
		expect(literals).toEqual([])
	})

	it('falls back to the Nextcloud variables so every set keeps its colours', () => {
		const vars = []
		root.walkDecls(/^--ct-(?!hex)/, (decl) => vars.push(decl.value))
		expect(vars.length).toBeGreaterThan(0)
		for (const value of vars) {
			expect(value).toMatch(/var\(\s*--c-[a-z-]+\d*,\s*var\(--color-/)
		}
	})
})
