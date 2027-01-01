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
	// Prettier may wrap a long var() over lines; compare it on one.
	return sheet
		.slice(at, sheet.indexOf('}', at))
		.replace(/\(\s+/g, '(')
		.replace(/\s+\)/g, ')')
}

const BODY = ':root body:not(#body-login)'

describe('the KVK apps menu', () => {
	it('is a 760px panel with 8px corners and a grey edge', () => {
		// Token values only, on the body so the dark scheme applies:
		// css/app-menu.css draws the panel from them.
		const panel = block(kvk, BODY)
		expect(panel).toMatch(/--thematiq-app-menu-width: 760px;/)
		expect(panel).toMatch(/--thematiq-app-menu-padding: 20px;/)
		expect(panel).toMatch(/--thematiq-app-menu-radius: 8px;/)
		expect(panel).toMatch(
			/--thematiq-app-menu-border-color: var\(--kvk-basis-color-default-border-subtle\);/,
		)
	})

	it('draws an app as a bordered card, icon over name over purpose', () => {
		// Shape and card as tokens: css/app-menu.css draws the stacked tile
		// from them (appMenuCardFixed.spec.js).
		const tile = block(kvk, BODY)
		expect(tile).toMatch(/--thematiq-app-menu-tile-display: flex;/)
		expect(tile).toMatch(/--thematiq-app-menu-tile-direction: column;/)
		expect(tile).toMatch(/--thematiq-app-menu-tile-align: center;/)
		expect(tile).toMatch(/--thematiq-app-menu-card-fixed: 1;/)
		expect(tile).toMatch(
			/--thematiq-app-menu-card-line: var\(--kvk-basis-color-default-border-subtle\);/,
		)
		expect(tile).toMatch(/--thematiq-app-menu-tile-radius: 8px;/)
		expect(tile).toMatch(
			/--thematiq-app-menu-entry-ink: var\(--kvk-basis-color-highlight-bg-default\);/,
		)
		// The 15px name and 12px purpose line come from the shared entry flag.
		expect(kvk).toMatch(/--thematiq-app-menu-entry-fixed:\s*1;/)
	})

	it('keeps folded cards folded', () => {
		// The set no longer names the display, so the shared folded rule wins.
		expect(kvk).not.toMatch(/a\.app-item \{[^}]*(^|\s)display:/)
		expect(read('css/app-menu.css')).toMatch(
			/> a\.app-item\[data-thematiq-folded\] \{\n\tdisplay: none !important;/,
		)
	})

	it('marks the open app with the light tint and a petrol edge', () => {
		const open = block(kvk, BODY)
		expect(open).toMatch(
			/--thematiq-app-menu-card-active-line: var\(--kvk-basis-color-accent-1-bg-default\);/,
		)
		expect(open).toMatch(
			/--thematiq-app-menu-card-active-ground: var\(--kvk-basis-color-accent-1-bg-subtle\);/,
		)
	})

	it('draws an external system icon in petrol', () => {
		expect(block(kvk, BODY)).toMatch(
			/--thematiq-app-menu-entry-external-ink: var\(--kvk-basis-color-accent-1-bg-default\);/,
		)
	})

	it('leaves the shared menu sheet alone', () => {
		const shared = read('css/app-menu.css')
		expect(shared).toMatch(/width: var\(--thematiq-app-menu-width, 720px\);/)
		expect(shared).not.toMatch(/--kvk-/)
	})
})
