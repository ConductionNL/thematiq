/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The KVK set draws its top bar as the kvk/Header board: the divider to the
 * right of the organisation and app label, and the pinned apps as text tabs.
 *
 * @spec openspec/changes/kvk-header/specs/token-sets/spec.md
 */
import fs from 'node:fs'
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

const PIN = ':root body:not(#body-login) #header .thematiq-app-pins__pin'

describe('the KVK top bar', () => {
	it('draws the logo without a divider of its own: the block draws it after the label', () => {
		const logo = block(
			wordmark,
			'body:not(#body-login) #header a.thematiq-brand::before,\nbody:not(#body-login) #header .cn-brand-bar__brand::before',
		)
		expect(logo).toMatch(/background-image: var\(--image-logoheader, var\(--image-logo, none\)\);/)
		expect(logo).not.toMatch(/linear-gradient/)
		expect(logo).toMatch(/background-size: contain;/)
	})

	it('draws a pin as a text tab without the icon tile', () => {
		const pin = block(kvk, `${PIN}[data-thematiq-pin]`)
		expect(pin).toMatch(/width: auto;/)
		expect(pin).toMatch(/height: 40px;/)
		expect(pin).toMatch(/padding: 0 12px;/)
		expect(pin).toMatch(/background: transparent;/)
		expect(pin).toMatch(/font-size: 15px;/)
		expect(block(kvk, `${PIN}[data-thematiq-pin] > .thematiq-app-pins__icon`)).toMatch(
			/display: none;/,
		)
	})

	it('writes the name when the bar has no titles', () => {
		expect(block(kvk, `${PIN}:not([data-thematiq-titled])::after`)).toMatch(
			/content: attr\(data-thematiq-name\);/,
		)
	})

	it('marks the open app in light petrol, petrol text and a magenta foot line', () => {
		const open = block(kvk, `${PIN}[aria-current='page']`)
		expect(open).toMatch(/background: var\(--kvk-basis-color-accent-1-bg-subtle\);/)
		expect(open).toMatch(/color: var\(--kvk-basis-color-accent-1-color-default\);/)
		expect(open).toMatch(
			/box-shadow: inset 0 -3px 0 var\(--kvk-basis-color-action-1-bg-default\);/,
		)
	})

	it('names the tab colours the board draws in the set tokens', () => {
		const tokens = read('css/tokens/kvk.css')
		expect(tokens).toMatch(/--kvk-basis-color-accent-1-bg-subtle: #e6f2f5;/)
		expect(tokens).toMatch(/--kvk-basis-color-accent-1-color-default: #00526e;/)
		expect(tokens).toMatch(/--kvk-basis-color-action-1-bg-default: #aa418c;/)
	})

	it('leaves the shared pin sheets alone: other sets keep their icon pins', () => {
		expect(read('css/app-menu.css')).toMatch(
			/#header \.thematiq-app-pins__pin,\nbody:not\(#body-login\) #header \.thematiq-app-pins__drop \{[\s\S]*?width: 40px;/,
		)
		expect(read('css/app-menu.css')).not.toMatch(/content: attr\(data-thematiq-name\)/)
	})
})
