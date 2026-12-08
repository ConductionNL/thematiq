/**
 * The environment marker's place on the page (#2583): on a page with Nextcloud's header bar it is
 * a bar above the header, the header moves down by its height and everything placed from
 * `--header-height` gets that much more room, so the label covers no header control; the sign-in
 * page, which has no header bar, keeps the tab hanging from the stripe.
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
const withMarker = new RegExp(
	headerPages.source + ':has\\(\\s*> \\.thematiq-env-marker\\s*\\)',
)

describe('environment marker layout', () => {
	it("derives the header offset from the set's own header height", () => {
		const body = rule(withMarker)
		expect(body).toMatch(/--thematiq-env-marker-height:\s*22px;/)
		expect(body).toMatch(
			/--thematiq-env-header-height:\s*calc\(\s*var\(--thematiq-global-header-height, var\(--header-height\)\) \+\s*var\(--thematiq-env-marker-height\)\s*\);/,
		)
		expect(body).toMatch(
			/--thematiq-env-body-height:\s*calc\(\s*var\(--thematiq-global-body-height, var\(--body-height\)\) -\s*var\(--thematiq-env-marker-height\)\s*\);/,
		)
		// Declared on body it would read itself: a cycle, and the variable would be invalid.
		expect(body).not.toMatch(/(^|[\s;])--header-height:/)
		expect(body).not.toMatch(/(^|[\s;])--body-height:/)
	})

	it('changes the layout only on a page that shows the marker', () => {
		// The marker's own rules style the bar, whose markup only exists with the marker.
		const own = new RegExp(
			'^' + headerPages.source + '\\s*> \\.thematiq-env-marker',
		)
		const rules = [
			...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g),
		]
			.map((match) => match[1].trim())
			.filter((selector) => headerPages.test(selector) && !own.test(selector))
		expect(rules.length).toBeGreaterThanOrEqual(3)
		for (const selector of rules) {
			const pages = selector.match(new RegExp(headerPages.source, 'g')).length
			const gated = selector.match(new RegExp(withMarker.source, 'g'))
			expect(gated?.length, selector).toBe(pages)
		}
	})

	it('gives everything but the header and the modals, and the header menus and search panel, the taller offset', () => {
		const offset = rule(
			new RegExp(
				withMarker.source
					+ '\\s*> :not\\(#header, \\.modal-mask\\),\\s*'
					+ withMarker.source
					+ '\\s*> #header\\s*:is\\(\\s*\\.header-menu__wrapper,\\s*\\.unified-search-modal-root,\\s*\\.thematiq-quick-add__menu\\s*\\)',
			),
		)
		expect(offset).toMatch(
			/--header-height:\s*var\(--thematiq-env-header-height\);/,
		)
		expect(offset).toMatch(/--body-height:\s*var\(--thematiq-env-body-height\);/)
	})

	it('moves the header down by the bar and leaves the body where it is', () => {
		expect(rule(new RegExp(withMarker.source + '\\s*> #header'))).toMatch(
			/top:\s*var\(--thematiq-env-marker-height\);/,
		)
		expect(css).not.toMatch(/transform:/)
	})

	it('draws the marker in the space above the header, with the label inside it', () => {
		const marker = rule(
			new RegExp(headerPages.source + '\\s*> \\.thematiq-env-marker'),
		)
		expect(marker).toMatch(/height:\s*var\(--thematiq-env-marker-height\);/)
		expect(marker).toMatch(/align-items:\s*center;/)
		// The header's layer, so a modal that fills the window covers the bar as it covers the header.
		expect(marker).toMatch(/z-index:\s*2000;/)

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
})
