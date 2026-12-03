/**
 * The "In the token set" links of Website: lettering and of the Layout panel
 * open a new tab, so they show the open-in-new-tab icon and say so to screen
 * readers; they and "Open dark variant" are underlined like links.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-lettering-and-dark-variant-is-drawn-as-tqadminfonts-req-aset-108
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '../..')
const template = readFileSync(resolve(root, 'templates/settings/admin.php'), 'utf8')
const read = (file) => readFileSync(resolve(root, file), 'utf8')

/**
 * The anchor element carrying a class, as the template writes it.
 *
 * @param {string} className The class.
 * @return {string} The element's markup.
 */
function anchor(className) {
	const start = template.indexOf('<a class="' + className + '"')
	expect(start).toBeGreaterThan(-1)
	return template.slice(start, template.indexOf('</a>', start) + 4)
}

describe('token set links', () => {
	it.each(['thematiq-lettering__link', 'thematiq-layout-panel__website-link'])(
		'%s says it opens a new tab, with the icon',
		(className) => {
			const link = anchor(className)
			expect(link).toContain('target="_blank"')
			expect(link).toContain(
				'<span class="thematiq-page-header__icon thematiq-page-header__icon--external" aria-hidden="true"></span>',
			)
			expect(link).toContain(
				'<span class="hidden-visually"> <?php p($l->t(\'(opens in a new tab)\')); ?></span>',
			)
		},
	)

	it('underlines the links in the Layout panel facts and the lettering foot', () => {
		const panels = read('css/admin-panels.css')
		const facts = panels.slice(
			panels.indexOf('.thematiq-panel .thematiq-panel__fact-value a {'),
		)
		expect(facts.slice(0, facts.indexOf('}'))).toContain(
			'text-decoration: underline',
		)
		const cards = read('css/admin-typography-cards.css')
		const lettering = cards.slice(
			cards.indexOf('.thematiq-typography__foot .thematiq-lettering__link {'),
		)
		expect(lettering.slice(0, lettering.indexOf('}'))).toContain(
			'text-decoration: underline',
		)
	})
})
