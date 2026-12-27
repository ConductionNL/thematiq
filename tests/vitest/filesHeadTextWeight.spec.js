/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Nextcloud draws the Files column head's label in its own span at normal
 * weight. The shared Files sheet gives the head font to the sort button, so
 * the label span has to inherit the button's weight, or a set's head weight
 * (officeeu: 600) never reaches the text.
 *
 * @spec openspec/specs/workplace-app-sheets/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const css = fs.readFileSync(
	path.resolve(__dirname, '../../css/workplace-apps/files.css'),
	'utf8',
)

function declsFor(selectorPart, prop) {
	const found = []
	postcss.parse(css).walkRules((rule) => {
		if (rule.selector.includes(selectorPart)) {
			rule.walkDecls(prop, (d) =>
				found.push({
					selector: rule.selector,
					value: d.value,
					important: d.important,
				}),
			)
		}
	})
	return found
}

describe('Files column head label weight', () => {
	it('lets the label span inherit the sort button weight, outweighing Nextcloud', () => {
		const rules = declsFor('.files-list__column-sort-button-text', 'font-weight')
		expect(rules).toHaveLength(1)
		expect(rules[0].value).toBe('inherit')
		expect(rules[0].important).toBe(true)
		expect(rules[0].selector).toContain('.app-files')
	})

	it('keeps the head font, which the label inherits, on the sort button', () => {
		const rules = declsFor('.files-list__column-sort-button', 'font').filter(
			(r) => !r.selector.includes('-text'),
		)
		expect(rules).toHaveLength(1)
		expect(rules[0].value).toContain('--thematiq-files-head-font')
	})
})

describe('officeeu Files view toggle size', () => {
	const officeeu = fs.readFileSync(
		path.resolve(__dirname, '../../css/token-overrides/officeeu.css'),
		'utf8',
	)

	it('draws the grid toggle at the 44px of board FilesSearch, not Nextcloud 34px', () => {
		const decls = {}
		postcss.parse(officeeu).walkRules((rule) => {
			if (
				rule.selector
				=== ':is(#content, #content-vue).app-files .files-list__header-grid-button'
			) {
				rule.walkDecls((d) => {
					decls[d.prop] = d.value
				})
			}
		})
		expect(decls['--button-size']).toBe('44px')
		expect(decls['--default-clickable-area']).toBe('44px')
		expect(decls.width).toBe('44px')
		expect(decls.height).toBe('44px')
		expect(decls['min-height']).toBe('44px')
	})
})
