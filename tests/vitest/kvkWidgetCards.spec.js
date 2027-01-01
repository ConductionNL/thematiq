/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The kvk set draws a widget as the boards do (kvk/LpStart, kvk/LpTeamLead,
 * kvk/Dashboard): square, a 4px orange line on top, flat, a petrol title in
 * the heading face. Only the kvk overrides carry it, every colour a token, and
 * the Zuiddrecht overrides are untouched by it.
 *
 * @spec openspec/changes/kvk-widget-cards/specs/kvk-widget-cards/spec.md
 * @spec openspec/specs/kvk-title-icon-gap/spec.md#scenario-a-launchpad-card-with-a-title-icon-nextcloud-dashboard-chrome
 * @spec openspec/specs/kvk-title-icon-gap/spec.md#scenario-a-card-without-a-title-icon
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const declsFor = (css, needle) => {
	const out = {}
	postcss.parse(css).walkRules((rule) => {
		if (
			needle instanceof RegExp
				? needle.test(rule.selector)
				: rule.selector.includes(needle)
		) {
			rule.walkDecls((d) => {
				out[d.prop] = d.important ? `${d.value} !important` : d.value
			})
		}
	})
	return out
}

describe('kvk widget cards', () => {
	const kvk = read('css/token-overrides/kvk.css')
	// The dashboard card; a record page's cards (`.cn-detail-page ...`) close on
	// the hairline instead and have their own rule (kvkDetailHeaderCard.spec.js).
	const card = declsFor(
		kvk,
		/^(?![\s\S]*\.cn-detail-page)[\s\S]*\.cn-widget-wrapper:not\(\.cn-widget-wrapper--chromeless\)/,
	)

	it('draws a square flat card with a 4px highlight line on top', () => {
		// Square (a placement's --cn-widget-radius still wins) comes from the
		// shared --thematiq-widget-card-square rule (widgetCardSquare.spec.js).
		expect(card['border-radius']).toBeUndefined()
		expect(kvk).toMatch(/--thematiq-widget-card-square:\s*1;/)
		expect(card['border-top'].replace(/\s+/g, ' ')).toBe(
			'var(--cn-widget-accent-width, 4px) solid var(--cn-widget-accent-color, var(--kvk-basis-color-highlight-border-default)) !important',
		)
		// Flat (main background, no shadow) comes from the shared
		// --thematiq-widget-card-flat rule (widgetCardFlat.spec.js).
		expect(kvk).toMatch(/--thematiq-widget-card-flat:\s*1;/)
	})

	it('sets the title in the heading face and colour', () => {
		// The title itself, not the title icon beside it.
		const title = declsFor(kvk, /\.cn-widget-wrapper__title(?![\w-])/)
		expect(title['font-size']).toBe(
			'var(--cn-widget-title-size, 20px) !important',
		)
		expect(title['font-family']).toBe(
			'var(--kvk-basis-heading-font-family) !important',
		)
		expect(title.color).toBe('var(--kvk-basis-heading-color) !important')
	})

	it("draws 18px card titles on a page that greets as its heading, also via launchpad's title widget", () => {
		const scoped = declsFor(
			kvk,
			/:has\([^)]*\.lp-title-widget--greeting-heading[^)]*\):not\(:has\(\.lp-title-widget__figures\)\) \.cn-widget-wrapper$/,
		)
		expect(scoped['--cn-widget-title-size']).toBe('18px')
		const ground = declsFor(
			kvk,
			/:has\([^)]*\.cn-header-widget--ground[^)]*\):not\(:has\(\.lp-title-widget__figures\)\) \.cn-widget-wrapper$/,
		)
		expect(ground['--cn-widget-title-size']).toBe('18px')
	})

	it("sets a left title icon tile 10px before the title, whatever the chrome's header gap", () => {
		const row = declsFor(
			kvk,
			/__header-left:has\(> \.cn-widget-wrapper__title-icon:first-child\)$/,
		)
		expect(row.gap).toBe('10px')
		const tile = declsFor(kvk, /\.cn-widget-wrapper__title-icon:first-child$/)
		expect(tile.width).toBe('32px')
		expect(tile['margin-inline']).toBe('0')
	})

	it('opens the greeting heading 10px lower in its cell, not a band with figures', () => {
		const head = declsFor(
			kvk,
			/\.lp-title-widget--greeting-heading:not\(:has\(\.lp-title-widget__figures\)\)$/,
		)
		expect(head['padding-block-start']).toBe('20px')
	})

	it('rules the first row of a list card in the ground colour, not a chart or a headed table', () => {
		const rule = declsFor(
			kvk,
			/__content:not\(:has\(.*\.cn-chart-widget, thead:not\(\.cn-data-table__hidden-head\) th\)\)$/,
		)
		expect(rule['border-top']).toBe(
			'var(--cn-widget-body-rule-width, 1px) solid var(--kvk-basis-color-default-bg-subtle)',
		)
		expect(rule['margin-inline']).toBe('20px')
		expect(rule['padding-inline']).toBe('0')
	})

	it('leaves a title with figures (the kvk/LpStart band) at 20px card titles', () => {
		expect(
			declsFor(kvk, /^#launchpad-app:has\([^)]*\) \.cn-widget-wrapper$/)[
				'--cn-widget-title-size'
			],
		).toBeUndefined()
	})

	it('closes the header 8px above the body unless a placement sets --cn-widget-header-gap', () => {
		const head = declsFor(
			kvk,
			/^:is\(#content, #content-vue\) \.cn-widget-wrapper > \.cn-widget-wrapper__header$/,
		)
		// The shared flat header (component-scopes.css) pads it 20px 22px 8px
		// and honours both placement variables; kvk only turns it on.
		expect(head.padding).toBeUndefined()
		// The rule under the title row comes off through the shared ruleless flag.
		expect(head['border-bottom']).toBeUndefined()
		expect(kvk).toMatch(/--thematiq-widget-header-ruleless:\s*1;/)
		expect(kvk).toMatch(/--thematiq-widget-header-flat:\s*1;/)
		expect(kvk).not.toMatch(/--thematiq-widget-header-pad-(top|inline|bottom):/)
	})

	it('sits the body of a single-row strip card on the row, with no end padding and no list inset', () => {
		const strip = declsFor(
			kvk,
			/\.cn-widget-wrapper--single-row\s*>\s*\.cn-widget-wrapper__content/,
		)
		expect(strip['margin-inline']).toBe('0')
		expect(strip['padding-block-end']).toBe('0')
		// The doubled content class is what outranks the list rules' :not(:has()) counts.
		expect(kvk).toMatch(
			/\.cn-widget-wrapper--single-row\s*>\s*\.cn-widget-wrapper__content\.cn-widget-wrapper__content\.cn-widget-wrapper__content/,
		)
	})

	it("sets the name cell of a headed widget table at 500, not a list card's", () => {
		const cell = declsFor(
			kvk,
			/thead:not\(\.cn-data-table__hidden-head\) th\) tbody td:first-child,/,
		)
		expect(cell['font-weight']).toBe('500 !important')
	})

	it('names no colour literal in the widget rules', () => {
		postcss.parse(kvk).walkRules((rule) => {
			if (rule.selector.includes('.cn-widget-wrapper')) {
				rule.walkDecls((d) =>
					expect(d.value).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i),
				)
			}
		})
	})

	it('leaves the zuiddrecht overrides without a widget top line', () => {
		const zd = declsFor(
			read('css/token-overrides/zuiddrecht.css'),
			'.cn-widget-wrapper',
		)
		expect(zd['border-top']).toBeUndefined()
	})
})
