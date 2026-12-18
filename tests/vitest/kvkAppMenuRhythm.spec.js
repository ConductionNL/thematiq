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
		expect(
			body('.app-menu__popover-base .thematiq-app-menu__title-row'),
		).toMatch(/margin-block-end:\s*4px/)
	})

	it('puts 10px above the systems heading rule and 4px under it', () => {
		const heading = body('.app-menu__popover-base .thematiq-app-menu__heading')
		expect(heading).toMatch(/margin-block:\s*10px 4px/)
		expect(heading).toMatch(/padding-block-start:\s*14px/)
	})

	it('puts 4px above the footer rule', () => {
		expect(body('.app-menu__popover-base .thematiq-app-menu__footer')).toMatch(
			/margin-block-start:\s*4px/,
		)
	})

	it('sets the notes, the count and the settings link at the normal line height', () => {
		const rule = body(
			':is(.thematiq-app-menu__title-hint, .thematiq-app-menu__note, .thematiq-app-menu__count, .thematiq-app-menu__settings)',
		)
		expect(rule).toMatch(/line-height:\s*normal/)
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
