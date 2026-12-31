/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A set moves the apps menu sideways with one variable; without it the menu
 * opens where Nextcloud places it.
 *
 * @spec openspec/specs/apps-menu-opening/spec.md
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-menu-rules
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) =>
	fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

const rule = (sheet, selector) => {
	const found = [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(
		([, raw]) => raw.trim() === selector,
	)
	expect(found, selector).toBeDefined()
	return found[2]
}

describe('the apps menu shift', () => {
	it('moves the wrapper by the variable, default 0', () => {
		const wrapper = rule(
			read('css/app-menu.css'),
			'body:not(#body-login) .app-menu__popover-base .v-popper__wrapper',
		)
		expect(wrapper).toMatch(
			/translate: var\(--thematiq-app-menu-shift-x, 0\) 0;/,
		)
	})

	it('is set by the kvk, rijkshuisstijl and baarn sets only', () => {
		const kvk = read('css/token-overrides/kvk.css')
		expect(kvk).toMatch(/--thematiq-app-menu-shift-x: -42px;/)
		// Board rijkshuisstijl/AppMenu opens the panel under the brand.
		expect(read('css/token-overrides/rijkshuisstijl.css')).toMatch(
			/--thematiq-app-menu-shift-x: -168px;/,
		)
		// Board AppMenu with ds=baarn opens the panel with its edge at the apps button.
		expect(read('css/token-overrides/baarn.css')).toMatch(
			/--thematiq-app-menu-shift-x: -34px;/,
		)
		for (const set of fs.readdirSync(path.join(ROOT, 'css/token-overrides'))) {
			if (['kvk.css', 'rijkshuisstijl.css', 'baarn.css'].includes(set))
				continue
			expect(read(`css/token-overrides/${set}`), set).not.toMatch(
				/--thematiq-app-menu-shift-x/,
			)
		}
	})

	it('lets the kvk brand block end at its caption', () => {
		const brand = rule(
			read('css/token-overrides/kvk.css'),
			':root body:not(#body-login) #header a.thematiq-brand',
		)
		expect(brand).not.toMatch(/--cn-board-brand-width/)
		expect(brand).toMatch(/padding-inline-end: 0 !important;/)
		expect(read('css/token-overrides/kvk.css')).toMatch(
			/--thematiq-brand-hugs-caption:\s*1;/,
		)
	})
})
