/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The KVK app menu keeps the board's 14px between its blocks (board kvk/AppMenu): the
 * panel is one grid with a 10px row gap, so the title row, the systems heading and the
 * footer add the 4px themselves, and the notes use the board's normal line height. The
 * "Mijn weergaven" caption has no pencil (board kvk/Sidebar).
 *
 * @spec openspec/specs/kvk-token-set/spec.md
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const kvk = fs
	.readFileSync(path.join(ROOT, 'css/token-overrides/kvk.css'), 'utf8')
	.replace(/\/\*[\s\S]*?\*\//g, '')

const body = (selectorPart) => {
	const rule = [...kvk.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(([, sel]) =>
		sel.replace(/\s+/g, ' ').trim().endsWith(selectorPart),
	)
	return rule ? rule[2] : ''
}

describe('kvk app menu rhythm', () => {
	it('adds 4px under the title row', () => {
		expect(body(':root body:not(#body-login) .app-menu__popover-base')).toMatch(
			/--thematiq-app-menu-title-row-end:\s*4px/,
		)
	})

	it('puts 10px above the systems heading rule and 4px under it', () => {
		const panel = body(':root body:not(#body-login) .app-menu__popover-base')
		expect(panel).toMatch(/--thematiq-app-menu-section-fixed:\s*1/)
		expect(panel).toMatch(/--thematiq-app-menu-section-margin-start:\s*10px/)
		expect(panel).toMatch(/--thematiq-app-menu-section-margin-end:\s*4px/)
		expect(panel).toMatch(/--thematiq-app-menu-section-pad:\s*14px/)
		expect(panel).toMatch(/--thematiq-app-menu-section-rule:\s*1px solid/)
	})

	it('puts 4px above the footer rule', () => {
		expect(body(':root body:not(#body-login)')).toMatch(
			/--thematiq-app-menu-footer-gap:\s*4px/,
		)
	})

	it('sets the notes, the count and the settings link at the normal line height', () => {
		const panel = body(':root body:not(#body-login) .app-menu__popover-base')
		expect(panel).toMatch(/--thematiq-app-menu-note-leading:\s*normal/)
		expect(body(':root body:not(#body-login)')).toMatch(
			/--thematiq-app-menu-settings-leading:\s*normal/,
		)
	})
})

describe('kvk sidebar My views caption', () => {
	it('hides the pencil of the saved views caption only', () => {
		const rule = body(
			".app-navigation-caption[data-testid='cn-nav-caption-saved-views-caption'] .app-navigation-caption__actions",
		)
		expect(rule).toMatch(/display:\s*none/)
	})
})
