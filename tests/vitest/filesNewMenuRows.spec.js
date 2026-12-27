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
