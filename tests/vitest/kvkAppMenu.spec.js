/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The KVK set draws the apps menu as the kvk/AppMenu board: bordered cards
 * with the icon over the name over the purpose line, the open app in petrol.
 *
 * @spec openspec/changes/kvk-app-menu/specs/token-sets/spec.md
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const kvk = read('css/token-overrides/kvk.css')

const block = (sheet, selector) => {
	const at = sheet.indexOf(`\n${selector} {`)
	expect(at, `rule ${selector}`).toBeGreaterThan(-1)
	return sheet.slice(at, sheet.indexOf('}', at))
}

const MENU = ':root body:not(#body-login) .app-menu__popover-base'
const TILE = `${MENU} .app-menu__grid[data-thematiq-app-menu] > a.app-item`

describe('the KVK apps menu', () => {
	it('is a 760px panel with 8px corners and a grey edge', () => {
		// Token values only: css/app-menu.css draws the panel from them.
		const panel = block(kvk, MENU)
		expect(panel).toMatch(/--thematiq-app-menu-width: 760px;/)
		expect(panel).toMatch(/--thematiq-app-menu-padding: 20px;/)
		expect(panel).toMatch(/--thematiq-app-menu-radius: 8px;/)
		expect(panel).toMatch(
			/--thematiq-app-menu-border-color: var\(--kvk-basis-color-default-border-subtle\);/,
		)
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-cards-from-set-tokens
	it('draws an app as a bordered card, icon over name over purpose', () => {
		// Shape as tokens: css/app-menu.css draws the stacked tile from them.
		const tile = block(kvk, TILE)
		expect(tile).toMatch(/--thematiq-app-menu-tile-display: flex;/)
		expect(tile).toMatch(/--thematiq-app-menu-tile-direction: column;/)
		expect(tile).toMatch(/--thematiq-app-menu-tile-align: center;/)
		expect(tile).toMatch(
			/border: 1px solid var\(--kvk-basis-color-default-border-subtle\);/,
		)
		expect(tile).toMatch(/--thematiq-app-menu-tile-radius: 8px;/)
		expect(block(kvk, `${TILE} .app-item__circle`)).toMatch(
			/color: var\(--kvk-basis-color-highlight-bg-default\);/,
		)
		expect(block(kvk, `${TILE} .app-item__label`)).toMatch(/font-size: 15px;/)
		expect(block(kvk, `${TILE} .thematiq-app-menu__description`)).toMatch(
			/font-size: 12px;/,
		)
	})

	it('keeps folded cards folded', () => {
		// The set no longer names the display, so the shared folded rule wins.
		expect(block(kvk, TILE)).not.toMatch(/(^|\s)display:/)
		expect(read('css/app-menu.css')).toMatch(
			/> a\.app-item\[data-thematiq-folded\] \{\n\tdisplay: none !important;/,
		)
	})

	it('marks the open app with the light tint and a petrol edge', () => {
		const open = block(kvk, `${TILE}.app-item--active`)
		expect(open).toMatch(
			/border-color: var\(--kvk-basis-color-accent-1-bg-default\);/,
		)
		expect(open).toMatch(
			/background: var\(--kvk-basis-color-accent-1-bg-subtle\);/,
		)
	})

	it('draws an external system icon in petrol', () => {
		expect(
			block(
				kvk,
				`${MENU} .app-menu__grid[data-thematiq-app-menu] > a.thematiq-app-menu__external .app-item__circle`,
			),
		).toMatch(/color: var\(--kvk-basis-color-accent-1-bg-default\);/)
	})

	it('leaves the shared menu sheet alone', () => {
		const shared = read('css/app-menu.css')
		expect(shared).toMatch(/width: var\(--thematiq-app-menu-width, 720px\);/)
		expect(shared).not.toMatch(/--kvk-/)
	})
})
