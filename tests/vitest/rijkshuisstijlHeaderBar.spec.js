/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The rijkshuisstijl header bar and its pinned apps, read from the files a page loads.
 *
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-header
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-pinned-apps-run-the-bars-height-on-one-line
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const overrides = read('css/token-overrides/rijkshuisstijl.css')
const appMenu = read('css/app-menu.css')

/** The declarations of the first rule whose selector (whitespace collapsed) ends with this text. */
function rule(css, selector) {
	for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
		const head = m[1].replace(/\s+/g, ' ').trim()
		if (head.endsWith(selector)) {
			return m[2]
		}
	}
	return null
}

describe('The rijkshuisstijl header', () => {
	it("draws the map at the left of the bar at the board's 40 by 48 size", () => {
		const emblem = rule(overrides, '#header .thematiq-brand__emblem')
		expect(emblem).toMatch(/width:\s*40px/)
		expect(emblem).toMatch(/height:\s*48px/)
	})

	it('puts no coloured strip behind the brand or the bar: the brand has no fill and the bar sits on the main background', () => {
		const brand = rule(overrides, '#header a.thematiq-brand')
		expect(brand).not.toMatch(/background/)
		const bar = rule(overrides, ':root body:not(#body-login) #header')
		expect(bar).toContain('var(--color-main-background)')
		expect(bar).not.toMatch(/var\(--nldesign-color-logo-background\)/)
	})

	it("ships the map as the set's own logo file", () => {
		expect(fs.existsSync(path.join(ROOT, 'img/logos/rijkshuisstijl.svg'))).toBe(
			true,
		)
		expect(
			fs.existsSync(path.join(ROOT, 'img/logos/rijkshuisstijl-emblem.svg')),
		).toBe(true)
	})
})

describe('The rijkshuisstijl pinned apps', () => {
	const pins = rule(overrides, '#header .thematiq-app-pins')

	it('runs the row of pins the 72px height of the bar, stretched', () => {
		expect(pins).toMatch(/--thematiq-pin-tab-height:\s*72px/)
		expect(pins).toMatch(/align-self:\s*stretch/)
		expect(pins).toMatch(/align-items:\s*stretch/)
	})

	it('draws each pin as a fixed text tab with its name shown', () => {
		expect(pins).toMatch(/--thematiq-pin-tab-fixed:\s*1/)
		expect(pins).toMatch(/--thematiq-pin-name-display:\s*inline/)
		expect(pins).toMatch(/--thematiq-pin-icon-display:\s*none/)
	})

	it('centres the words in the tab and keeps each on one line', () => {
		const tab = rule(
			appMenu,
			'#header .thematiq-app-pins__pin[data-thematiq-pin]',
		)
		expect(tab).toMatch(/justify-content:\s*center/)
		expect(tab).toMatch(/height:\s*var\(--thematiq-pin-tab-height/)
		expect(tab).toMatch(/white-space:\s*nowrap/)
	})

	it('does not let the bar shrink the pins, so none folds under the bar', () => {
		expect(pins).toMatch(/flex:\s*none/)
	})
})
