/**
 * The stylesheet of the Name, colour and logo tab (css/admin-core-theming-cards.css).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-name-colour-and-logo-tab-is-drawn-as-tqadminnamecolourlogo-req-aset-107
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(
	resolve(__dirname, '../../css/admin-core-theming-cards.css'),
	'utf8',
)

/** The declarations of the rule with exactly this selector. */
function rule(selector) {
	const at = css.indexOf(selector + ' {')
	return at === -1 ? null : css.slice(at, css.indexOf('}', at))
}

describe('Name, colour and logo stylesheet', () => {
	it("hides the divider Nextcloud's form collapses to a dot (#2521)", () => {
		expect(
			rule('#settings-admin-theming > .settings-section > div > hr'),
		).toContain('display: none')
	})

	it('lets Link to the imprint keep the grid column it lands in (#2520)', () => {
		expect(rule('#thematiq-core-cards .thematiq-core-links')).toContain(
			'grid-template-columns: repeat(2, minmax(0, 1fr))',
		)
		expect(css).not.toMatch(/__field--imprintUrl[^{]*\{[^}]*max-width/)
		expect(css).not.toMatch(/__field--imprintUrl[^{]*\{[^}]*grid-column/)
	})
})
