/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Board officeeu/FilesSharing: the two share fields are plain search fields,
 * a 40px box with the field edge and 8px corners and no dropdown button.
 * Nextcloud's select adds an open and a clear button beside the input, so the
 * set hides those buttons and draws the frame itself, above the shared rule in
 * css/workplace-apps/files.css that sets the frame as important.
 *
 * @spec openspec/specs/workplace-app-sheets/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) => fs.readFileSync(path.resolve(__dirname, '../../css', file), 'utf8')
const officeeu = read('token-overrides/officeeu.css')
const files = read('workplace-apps/files.css')

function rulesOf(css, match) {
	const rules = []
	postcss.parse(css).walkRules((rule) => {
		const selector = rule.selector.replace(/\s+/g, ' ')
		if (match(selector)) {
			const decls = {}
			rule.walkDecls((d) => {
				decls[d.prop] = { value: d.value, important: d.important }
			})
			rules.push({ selector, decls })
		}
	})
	return rules
}

// Ids, then classes and attributes, of a selector; :is() counts its first argument.
function specificity(selector) {
	const flat = selector.replace(/:is\(([^,)]*)[^)]*\)/g, '$1')
	return [(flat.match(/#[\w-]+/g) || []).length, (flat.match(/\.[\w-]+|\[[^\]]+\]/g) || []).length]
}

const outranks = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])

describe('officeeu share fields', () => {
	it('hides the select buttons of the share fields only', () => {
		const [rule] = rulesOf(officeeu, (s) => s.endsWith('.sharing-search .vs__actions'))
		expect(rule.decls.display).toEqual({ value: 'none', important: true })
		expect(rule.selector).toContain('#tab-sharing')
	})

	it('draws the field as the board does: 40px, the field edge, 8px corners', () => {
		const [rule] = rulesOf(officeeu, (s) => s.endsWith('.sharing-search .vs__dropdown-toggle'))
		expect(rule.decls['min-height'].value).toBe('40px')
		expect(rule.decls.border.value).toBe('1px solid var(--officeeu-color-field)')
		expect(rule.decls['border-radius'].value).toBe('8px')
	})

	it('outranks the shared sharing-field rule, which is important too', () => {
		const [shared] = rulesOf(files, (s) => s.endsWith('#tab-sharing .vs__dropdown-toggle'))
		const [own] = rulesOf(officeeu, (s) => s.endsWith('.sharing-search .vs__dropdown-toggle'))
		expect(shared.decls.border.important).toBe(true)
		expect(outranks(specificity(own.selector), specificity(shared.selector))).toBe(true)
	})
})
