/**
 * The environment marker's place on the page (#2583): on a page with Nextcloud's header bar it is
 * a bar above the header and the page moves down by its height, so the label covers no header
 * control; the sign-in page, which has no header bar, keeps the tab hanging from the stripe.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/environment-marker/spec.md
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(
	resolve(__dirname, '../../css/environment-marker.css'),
	'utf8',
)

/**
 * The declarations of the first rule whose selector matches.
 *
 * @param {RegExp} selector The selector.
 * @return {string} The declarations.
 */
function rule(selector) {
	const match = new RegExp(selector.source + '\\s*\\{([^}]*)\\}').exec(css)
	expect(match, 'no rule for ' + selector).not.toBeNull()
	return match[1]
}

const headerPages =
	/body:is\(#body-user, #body-settings, #body-public\):not\(\.layout-base\)/

describe('environment marker layout', () => {
	it("moves the page with a header bar down by the marker's height", () => {
		const body = rule(
			new RegExp(
				headerPages.source + ':has\\(\\s*> \\.thematiq-env-marker\\s*\\)',
			),
		)
		expect(body).toMatch(/--thematiq-env-marker-height:\s*22px;/)
		expect(body).toMatch(/top:\s*var\(--thematiq-env-marker-height\);/)
		expect(body).toMatch(/bottom:\s*env\(safe-area-inset-bottom\);/)
		expect(body).toMatch(/height:\s*auto;/)
		// The containing block of Nextcloud's fixed content, menus and modals.
		expect(body).toMatch(/transform:\s*translateY\(0\);/)
	})

	it('draws the marker in the space above the header, with the label inside it', () => {
		const marker = rule(
			new RegExp(headerPages.source + '\\s*> \\.thematiq-env-marker'),
		)
		expect(marker).toMatch(
			/top:\s*calc\(-1 \* var\(--thematiq-env-marker-height\)\);/,
		)
		expect(marker).toMatch(/height:\s*var\(--thematiq-env-marker-height\);/)

		const label = rule(
			new RegExp(
				headerPages.source
					+ '\\s*> \\.thematiq-env-marker\\s*\\.thematiq-env-marker__label',
			),
		)
		expect(label).toMatch(/margin-top:\s*0;/)
		expect(label).toMatch(/line-height:\s*var\(--thematiq-env-marker-height\);/)
	})

	it('keeps the stripe and its hanging tab on pages without a header bar', () => {
		const marker = rule(/\n\.thematiq-env-marker/)
		expect(marker).toMatch(/position:\s*fixed;/)
		expect(marker).toMatch(/top:\s*0;/)
		expect(marker).toMatch(/pointer-events:\s*none;/)
		expect(rule(/\n\.thematiq-env-marker__label/)).toMatch(/margin-top:\s*4px;/)
	})

	it("lets La Suite's full-height content leave room for the marker", () => {
		const lasuite = readFileSync(
			resolve(__dirname, '../../css/systems/lasuite/element-overrides.css'),
			'utf8',
		)
		expect(lasuite).toMatch(
			/height:\s*calc\(\s*100vh - var\(--header-height, 50px\) - var\(--thematiq-env-marker-height, 0px\)\s*\)\s*!important;/,
		)
	})
})
