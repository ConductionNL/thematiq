/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The KVK set draws its top bar as the kvk/Header board: the divider to the
 * right of the organisation and app label, and the pinned apps as text tabs.
 *
 * @spec openspec/changes/kvk-header/specs/token-sets/spec.md
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const kvk = read('css/token-overrides/kvk.css')
const wordmark = read('css/header-bar-logo-wordmark.css')

/** The declarations of the first rule whose selector is exactly `selector`. */
const block = (sheet, selector) => {
	const at = sheet.indexOf(`\n${selector} {`)
	expect(at, `rule ${selector}`).toBeGreaterThan(-1)
	return sheet.slice(at, sheet.indexOf('}', at))
}

describe('the KVK top bar', () => {
	// @spec openspec/specs/token-sets/spec.md#scenario-one-divider-after-the-label
	it('draws the logo without a divider of its own: the block draws it after the label', () => {
		const logo = block(
			wordmark,
			'body:not(#body-login) #header a.thematiq-brand::before,\nbody:not(#body-login) #header .cn-brand-bar__brand::before',
		)
		expect(logo).toMatch(
			/background-image: var\(--image-logoheader, var\(--image-logo, none\)\);/,
		)
		expect(logo).not.toMatch(/linear-gradient/)
		expect(logo).toMatch(/background-size: contain;/)
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-a-pin-is-a-text-tab
	it('draws a pin as a text tab without the icon tile', () => {
		const pins = block(
			kvk,
			':root body:not(#body-login) #header .thematiq-app-pins',
		)
		expect(pins).toMatch(/--thematiq-pin-tab-fixed: 1;/)
		expect(pins).toMatch(/--thematiq-pin-tab-height: 40px;/)
		expect(pins).toMatch(/--thematiq-pin-tab-pad: 12px;/)
		expect(pins).toMatch(/--thematiq-pin-tab-size: 15px;/)
		expect(read('css/app-menu.css')).toMatch(
			/@container style\(--thematiq-pin-tab-fixed: 1\)[\s\S]*?width: auto;[\s\S]*?background: transparent;/,
		)
		expect(pins).toMatch(/--thematiq-pin-icon-display: none;/)
	})

	it('writes the name when the bar has no titles, through the shared pin rule', () => {
		const pins = block(
			kvk,
			':root body:not(#body-login) #header .thematiq-app-pins',
		)
		expect(pins).toMatch(/--thematiq-pin-name-display: inline;/)
		expect(read('css/app-menu.css')).toMatch(
			/:not\(\[data-thematiq-titled\]\)::after \{\s*content: attr\(data-thematiq-name\);\s*display: var\(--thematiq-pin-name-display, none\);/,
		)
	})

	it('marks the open app in light petrol, petrol text and a magenta foot line', () => {
		const pins = block(
			kvk,
			':root body:not(#body-login) #header .thematiq-app-pins',
		)
		expect(pins).toMatch(/--thematiq-pin-current-rail: 1;/)
		expect(pins).toMatch(
			/--thematiq-pin-current-fill: var\(--kvk-basis-color-accent-1-bg-subtle\);/,
		)
		expect(pins).toMatch(
			/--thematiq-pin-current-ink: var\(--kvk-basis-color-accent-1-color-default\);/,
		)
		expect(pins).toMatch(/--thematiq-pin-current-rail-width: 3px;/)
		expect(pins).toMatch(
			/--thematiq-pin-current-rail-color: var\(--kvk-basis-color-action-1-bg-default\);/,
		)
	})

	it('names the tab colours the board draws in the set tokens', () => {
		const tokens = read('css/tokens/kvk.css')
		expect(tokens).toMatch(/--kvk-basis-color-accent-1-bg-subtle: #e6f2f5;/)
		expect(tokens).toMatch(/--kvk-basis-color-accent-1-color-default: #00526e;/)
		expect(tokens).toMatch(/--kvk-basis-color-action-1-bg-default: #aa418c;/)
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-other-sets-keep-their-icon-pins
	it('leaves the shared pin sheets alone: other sets keep their icon pins', () => {
		expect(read('css/app-menu.css')).toMatch(
			/#header \.thematiq-app-pins__pin,\nbody:not\(#body-login\) #header \.thematiq-app-pins__drop \{[\s\S]*?width: 40px;/,
		)
		expect(read('css/app-menu.css')).toMatch(
			/display: var\(--thematiq-pin-icon-display, flex\);/,
		)
	})
})

describe('the KVK top bar, its end', () => {
	// @spec openspec/specs/token-sets/spec.md#scenario-the-sheet-draws-the-board
	it('is 75px high with the row centred under the 6px band', () => {
		expect(block(kvk, ':root body:not(#body-login)')).toMatch(
			/--header-height: 75px;/,
		)
		expect(block(kvk, ':root body:not(#body-login) #header')).toMatch(
			/--thematiq-bar-inset-top: 6px;/,
		)
	})

	it('draws the create button as a magenta 40px square with 4px corners, no written label', () => {
		expect(kvk).not.toMatch(/--thematiq-quick-add-labelled/)
		expect(kvk).toMatch(
			/\nhtml \{\n\t--thematiq-quick-add-own-only: 1;\n[^}]*\}/,
		)
		const button = block(
			kvk,
			':root body:not(#body-login) #header .thematiq-quick-add .thematiq-quick-add__button',
		)
		expect(button).toMatch(/width: 40px;/)
		expect(button).toMatch(/height: 40px;/)
		expect(button).toMatch(/padding: 0;/)
		expect(button).toMatch(/border-radius: 4px;/)
		expect(button).toMatch(/background: var\(--nldesign-color-action\);/)
		expect(button).toMatch(
			/color: var\(--nldesign-color-action-text\) !important;/,
		)
	})

	it('draws the plus white, the menu entries in the body ink, the menu 3px over the bar', () => {
		const plus = block(
			kvk,
			':root body:not(#x):not(#y) #header .thematiq-quick-add .thematiq-quick-add__button svg *',
		)
		// `#header *` paints the path itself petrol: the rule names the svg and the path.
		expect(kvk).toContain(
			':root body:not(#x):not(#y) #header .thematiq-quick-add .thematiq-quick-add__button svg,\n',
		)
		expect(plus).toMatch(
			/color: var\(--kvk-basis-color-action-1-inverse-bg-default\) !important;/,
		)
		const at = kvk.indexOf(
			':root body:not(#x):not(#y) #header .thematiq-quick-add .thematiq-quick-add__item > span:not(.thematiq-quick-add__mark) {',
		)
		expect(at).toBeGreaterThan(-1)
		expect(kvk.slice(at, kvk.indexOf('}', at))).toMatch(
			/color: var\(--kvk-basis-color-default-color-default\) !important;/,
		)
		const menu = block(
			kvk,
			':root body:not(#body-login) #header .thematiq-quick-add .thematiq-quick-add__menu',
		)
		expect(menu).toMatch(/inset-block-start: calc\(50% \+ 32px\);/)
	})

	it('draws the search field white and square-cornered, at most 420px', () => {
		// Nextcloud 34's button and Nextcloud 35's field take the same box.
		// The shared rule in css/header-workplace.css reads the set's tokens.
		const tokens = block(kvk, ':root')
		expect(tokens).toMatch(/--thematiq-search-fixed: 1;/)
		expect(tokens).toMatch(/--thematiq-search-height: 40px;/)
		expect(tokens).toMatch(/--thematiq-search-radius: 4px;/)
		const menu = block(
			kvk,
			':root body:not(#body-login) #header:has(.thematiq-quick-add) .unified-search-menu',
		)
		expect(menu).toMatch(/position: static;/)
		expect(menu).toMatch(/max-width: 420px;/)
	})

	/*
	 * @spec openspec/specs/kvk-token-set/spec.md#scenario-the-bar-s-end
	 * Asserts the 4px between the end's parts and the 16px between the field and
	 * the create button. Not asserted: "(8px after the create button)"; the set
	 * declares an 8px end margin on the create button, which the 4px gap adds to.
	 */
	it("spaces the bar's end 4px apart and ends the field 16px before the create button", () => {
		const end = block(
			kvk,
			':root body:not(#body-login) #header:has(.thematiq-quick-add) .header-end',
		)
		expect(end).toMatch(/\n\tgap: 4px;/)
		const menu = block(
			kvk,
			':root body:not(#body-login) #header:has(.thematiq-quick-add) .unified-search-menu',
		)
		const [, fieldEnd] = menu.match(/margin-inline: 0 (\d+)px;/) ?? []
		expect(Number(fieldEnd) + 4).toBe(16)
		expect(block(kvk, ':root body:not(#body-login) #header .thematiq-quick-add')).toMatch(
			/margin-inline-end: 8px;/,
		)
	})

	it('lets the search field fill the bar beside titled pins without a create button', () => {
		const menu = block(
			kvk,
			':root body:not(#body-login) #header[data-thematiq-pins-titled] .unified-search-menu',
		)
		expect(menu).toMatch(/flex: 1 1 200px;/)
		expect(menu).toMatch(/max-width: 420px;/)
		expect(menu).toMatch(/margin-inline-start: 0;/)
	})

	it('marks new notifications red and draws a petrol avatar', () => {
		expect(kvk).toMatch(/--thematiq-bell-badge-fixed: 1;/)
		expect(read('css/error-contrast.css')).toMatch(
			/\.header-menu__trigger:has\(\.notification__dot\)::after \{[^}]*background-color: var\(--thematiq-bell-unread\);/,
		)
		const avatar = block(
			kvk,
			'#header .thematiq-user-chip .thematiq-user-chip__avatar',
		)
		expect(avatar).toMatch(/width: 36px;/)
		expect(avatar).toMatch(
			/background-color: var\(--kvk-basis-color-accent-1-bg-default\);/,
		)
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-kvk-top-bar
	it('draws the contacts button as the board card with a solid person', () => {
		const icon = block(
			kvk,
			':root body:not(#body-login) #header .contactsmenu__trigger-icon',
		)
		expect(icon).toMatch(
			/mask: url\("data:image\/svg\+xml,[^"]*M17 16C17 13\.9 13\.69 13 12 13S7 13\.9 7 16V17H17V16Z'/,
		)
		expect(icon).not.toMatch(/M4 0H20V2H4/)
		expect(read('css/header-workplace.css')).toMatch(/M4 0H20V2H4/)
	})

	it('leaves the shared bar alone: other sets keep 68px and the round plus', () => {
		expect(read('css/workplace-layout.css')).toMatch(/--header-height: 68px;/)
		expect(read('css/header-workplace.css')).not.toMatch(
			/--thematiq-quick-add-labelled/,
		)
	})
})
