/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Board officeeu/FilesNew: the Nieuw menu's entries are rows with 8px corners,
 * 10px in from each side, in the set's text colour. Nextcloud draws them
 * square, flush with the menu's edge, in its darker body ink.
 *
 * @spec openspec/specs/workplace-app-sheets/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const officeeu = fs.readFileSync(
	path.resolve(__dirname, '../../css/token-overrides/officeeu.css'),
	'utf8',
)

function declsOf(selector) {
	const decls = {}
	postcss.parse(officeeu).walkRules((rule) => {
		if (rule.selector.replace(/\s+/g, ' ') === selector) {
			rule.walkDecls((d) => {
				decls[d.prop] = d.value
			})
		}
	})
	return decls
}

describe('officeeu Files Nieuw menu entries', () => {
	const decls = declsOf(
		'.v-popper__popper li[data-cy-upload-picker-menu-entry] > .action-button',
	)

	it('rounds each entry with the 8px corners of board FilesNew', () => {
		expect(decls['border-radius']).toBe('8px')
	})

	it('sets the entry 10px in from each side, not flush with the menu', () => {
		expect(decls['padding-inline']).toBe('10px')
	})

	it('writes the entry in the set text colour, not Nextcloud body ink', () => {
		expect(decls.color).toBe('var(--officeeu-color-text)')
	})
})

describe('officeeu Files Nieuw menu card', () => {
	const menu = '.v-popper__popper:has(li[data-cy-upload-picker-menu-entry])'

	it('puts the active, focused or hovered entry on the soft wash in the darker ink', () => {
		const decls = declsOf(
			'.v-popper__popper li[data-cy-upload-picker-menu-entry]:is(.active, :hover, :focus-within) > .action-button',
		)
		expect(decls['background-color']).toBe('var(--officeeu-color-soft)')
		expect(decls.color).toBe('var(--officeeu-color-ink)')
	})

	it('draws the card at least 272px wide, borders included', () => {
		const decls = declsOf(menu + ' .v-popper__inner')
		expect(decls['min-width']).toBe('272px')
		expect(decls['box-sizing']).toBe('border-box')
	})

	it('draws the captions as 30px rows starting 8px in, without the 12px indent', () => {
		const decls = declsOf(menu + ' li.app-navigation-caption')
		expect(decls.height).toBe('30px')
		expect(decls['padding-block']).toBe('0')
		expect(decls['margin-inline']).toBe('0')
		expect(decls['padding-inline-start']).toBe('8px')
	})

	it('sets the first caption 4px under the top of the list', () => {
		const decls = declsOf(menu + ' li.app-navigation-caption:first-child')
		expect(decls['margin-top']).toBe('4px')
	})
})
