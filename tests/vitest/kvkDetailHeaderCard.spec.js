/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The kvk set draws a record's header as the boards do (kvk/DqCaseSoleProprietorship,
 * kvk/DqCaseAnnualAccounts, kvk/DqCompany): a square white card with a 4px orange
 * line on top and the name in the heading face. Only the kvk overrides carry it,
 * every colour a token, and the Zuiddrecht overrides are untouched by it.
 *
 * @spec openspec/specs/kvk-detail-header-card/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const HEADER = '.cn-detail-page__header--board'

const declsFor = (css, test) => {
	const out = {}
	postcss.parse(css).walkRules((rule) => {
		const selector = rule.selector.replace(/\s+/g, ' ')
		if (test(selector)) {
			rule.walkDecls((d) => {
				out[d.prop] = d.value
			})
		}
	})
	return out
}

describe('kvk detail header card', () => {
	const kvk = read('css/token-overrides/kvk.css')
	const card = declsFor(kvk, (s) => s.trim().endsWith(HEADER))

	it('draws a square card with a 4px highlight line on top', () => {
		// Square corners and the main background come from the shared
		// --thematiq-detail-header-card rule (detailHeaderCard.spec.js).
		expect(kvk).toMatch(/--thematiq-detail-header-card:\s*1;/)
		expect(card['border-top']).toBe(
			'4px solid var(--kvk-basis-color-highlight-border-default)',
		)
		expect(card.padding).toBe('22px 24px')
	})

	it('pads a record page 24px 32px 48px as the record boards do', () => {
		const page = declsFor(kvk, (s) =>
			s.trim().endsWith('.cn-look-board .cn-detail-page'),
		)
		expect(page['--cn-board-content-padding']).toBe('24px 32px 48px')
		const zuiddrecht = read('css/token-overrides/zuiddrecht.css')
		expect(zuiddrecht).not.toContain('--cn-board-content-padding')
	})

	it('puts the pills and the step line above the name', () => {
		const row2 = declsFor(kvk, (s) =>
			s.endsWith(`${HEADER} > .cn-detail-page__header-row2`),
		)
		expect(row2.order).toBe('-1')
	})

	it('sets the name in the heading face and colour at 30px', () => {
		const title = declsFor(kvk, (s) =>
			s.endsWith(`${HEADER} .cn-detail-page__title`),
		)
		expect(title['font-family']).toBe('var(--kvk-basis-heading-font-family)')
		// The shared --thematiq-detail-title-colored rule paints the token.
		expect(title['--thematiq-detail-title-color']).toBe(
			'var(--kvk-basis-heading-color)',
		)
		expect(title['font-size']).toBe('30px')
	})

	it('draws the orange line on the header card only, not on the cards under it', () => {
		const cards = declsFor(kvk, (s) =>
			/\.cn-detail-page \.cn-widget-wrapper:not\(/.test(s),
		)
		expect(cards['border-top'].replace(/\s+/g, ' ')).toBe(
			'var(--cn-widget-accent-width, 1px) solid var(--cn-widget-accent-color, var(--color-border))',
		)
	})

	it('outranks the NL Design heading colour, which is !important', () => {
		// kvk raises the flag; the shared rule it turns on is !important.
		expect(kvk).toMatch(/--thematiq-detail-title-colored:\s*1;/)
		let important = false
		postcss
			.parse(read('scripts/mapping/component-scopes-tail.css'))
			.walkRules((rule) => {
				if (
					rule.selector
						.replace(/\s+/g, ' ')
						.endsWith(`${HEADER} .cn-detail-page__title`)
				) {
					rule.walkDecls('color', (d) => {
						important = d.important === true
					})
				}
			})
		expect(important).toBe(true)
	})

	it('names no colour literal in the header rules', () => {
		postcss.parse(kvk).walkRules((rule) => {
			if (rule.selector.includes('.cn-detail-page__')) {
				rule.walkDecls((d) =>
					expect(d.value).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i),
				)
			}
		})
	})

	it('leaves the zuiddrecht overrides without a header card', () => {
		const zd = declsFor(read('css/token-overrides/zuiddrecht.css'), (s) =>
			s.includes(HEADER),
		)
		expect(zd['border-top']).toBeUndefined()
	})
})
describe('kvk detail header: late case and company tile', () => {
	const kvk = read('css/token-overrides/kvk.css')

	it('draws a late case header top line in the negative token', () => {
		const late = declsFor(kvk, (s) =>
			s.trim().endsWith(`${HEADER}.cn-detail-page__header--state-late`),
		)
		expect(late['border-top-color']).toBe(
			'var(--kvk-basis-color-negative-border-default)',
		)
	})

	it('colours the company tile with set tokens', () => {
		const look = declsFor(kvk, (s) => s.trim() === 'body .cn-look-board')
		expect(look['--cn-detail-header-tile-background']).toBe(
			'var(--kvk-basis-color-accent-1-bg-subtle)',
		)
		expect(look['--cn-detail-header-tile-color']).toBe(
			'var(--kvk-basis-color-highlight-border-default)',
		)
	})

	it('puts the pills and the actions on the first row, the name under them', () => {
		const card = declsFor(kvk, (s) => s.trim().endsWith(HEADER))
		expect(card.display).toBe('grid')
		expect(card['grid-template-areas'].replace(/\s+/g, ' ')).toBe(
			"'pills actions' 'main main'",
		)
		const row2 = declsFor(kvk, (s) =>
			s.endsWith(`${HEADER} > .cn-detail-page__header-row2`),
		)
		expect(row2['grid-area']).toBe('pills')
		const actions = declsFor(kvk, (s) =>
			s.endsWith(`${HEADER} > .cn-detail-page__header-actions`),
		)
		expect(actions['grid-area']).toBe('actions')
	})

	it('stands the tile beside both rows when the header has one', () => {
		const tiled = declsFor(kvk, (s) =>
			s.trim().endsWith(`${HEADER}.cn-detail-page__header--with-tile`),
		)
		expect(tiled['grid-template-areas'].replace(/\s+/g, ' ')).toBe(
			"'tile pills actions' 'tile main main'",
		)
		expect(tiled['grid-template-columns']).toBe('64px minmax(0, 1fr) auto')
		const tile = declsFor(
			kvk,
			(s) =>
				s.includes('cn-detail-page__header--with-tile')
				&& s.trim().endsWith('.cn-detail-page__header-tile'),
		)
		expect(tile['grid-area']).toBe('tile')
	})

	it('ends the company card with its tab strip across the card', () => {
		const tabbed = declsFor(kvk, (s) =>
			s.trim().endsWith(`${HEADER}.cn-detail-page__header--with-tabs`),
		)
		expect(tabbed['padding-bottom']).toBe('0')
		expect(tabbed['--cn-detail-header-tabs-inset']).toBe('24px')
		expect(tabbed['--cn-detail-header-tab-line']).toBe(
			'var(--kvk-basis-color-action-1-bg-default)',
		)
		expect(tabbed['--cn-detail-header-tab-active-color']).toBe(
			'var(--kvk-basis-color-accent-1-color-default)',
		)
		expect(tabbed['--cn-detail-header-tabs-rule']).toBe(
			'var(--kvk-basis-color-default-border-subtle)',
		)
	})

	it('puts the actions on a row of their own under the name when the header asks', () => {
		const below = declsFor(kvk, (s) =>
			s.trim().endsWith(`${HEADER}.cn-detail-page__header--actions-below`),
		)
		expect(below['grid-template-columns']).toBe('minmax(0, 1fr)')
		expect(below['grid-template-areas'].replace(/\s+/g, ' ')).toBe(
			"'pills' 'main' 'actions'",
		)
		const tiled = declsFor(kvk, (s) =>
			s
				.trim()
				.endsWith(
					`${HEADER}.cn-detail-page__header--actions-below.cn-detail-page__header--with-tile`,
				),
		)
		expect(tiled['grid-template-areas'].replace(/\s+/g, ' ')).toBe(
			"'tile pills' 'tile main' '. actions'",
		)
		const actions = declsFor(kvk, (s) =>
			s.endsWith(
				`${HEADER}.cn-detail-page__header--actions-below > .cn-detail-page__header-actions`,
			),
		)
		expect(actions['justify-content']).toBe('flex-start')
	})
})

describe("kvk detail header: the boards' rhythm", () => {
	const kvk = read('css/token-overrides/kvk.css')

	it('sets a 13px breadcrumb with the card 19px under its 16px row', () => {
		const crumbs = declsFor(kvk, (s) =>
			s.endsWith('.cn-look-board .cn-detail-page__breadcrumbs--above'),
		)
		expect(crumbs['margin-bottom']).toBe('19px')
		expect(crumbs['font-size']).toBe('13px')
	})

	it('draws the meta line as one 15px line, 10px under the pills', () => {
		const row2 = declsFor(kvk, (s) =>
			s.endsWith(`${HEADER} > .cn-detail-page__header-row2`),
		)
		expect(row2['row-gap']).toBe('10px')
		const chip = declsFor(kvk, (s) =>
			s.endsWith('.cn-detail-page__header-row2 .cn-detail-header-chips__chip'),
		)
		expect(chip['line-height']).toBe('normal')
		const meta = declsFor(kvk, (s) =>
			s.endsWith('.cn-detail-page__header-row2 .cn-detail-page__header-meta'),
		)
		expect(meta['font-size']).toBe('13px')
		expect(meta['line-height']).toBe('normal')
	})

	it("stands the name 8px under the pills row, whatever the card's row gap", () => {
		const lifts = []
		postcss.parse(kvk).walkRules((rule) => {
			const selector = rule.selector.replace(/\s+/g, ' ')
			if (
				/__header-(left|text)\b/.test(selector)
				&& selector.includes(HEADER)
			) {
				rule.walkDecls('margin-top', (d) => lifts.push([selector, d.value]))
			}
		})
		// The card's 16px row gap less 8px; the company card with tabs keeps 18px.
		expect(
			lifts.filter(([s]) => !s.includes('--with-tabs')).map(([, v]) => v),
		).toEqual(['-8px'])
		expect(
			lifts.filter(([s]) => s.includes('--with-tabs')).map(([, v]) => v),
		).toEqual(['-10px'])
		const tabs = declsFor(kvk, (s) =>
			s.trim().endsWith(`${HEADER}.cn-detail-page__header--with-tabs`),
		)
		expect(tabs['row-gap']).toBe('18px')
	})

	it('hides the navigation fold button on a wide screen only, through the shared token rule', () => {
		expect(kvk).toMatch(/--thematiq-nav-toggle-hidden:\s*1;/)
		expect(kvk).not.toContain('app-navigation-toggle')
		const shared = read('css/systems/nldesign/element-overrides.css')
		let inWide = false
		let outside = false
		postcss.parse(shared).walkAtRules('container', (at) => {
			if (!at.params.includes('--thematiq-nav-toggle-hidden: 1')) {
				return
			}
			at.walkRules((rule) => {
				if (!rule.selector.includes('app-navigation-toggle')) {
					return
				}
				if (
					rule.parent.type === 'atrule'
					&& rule.parent.params.includes('min-width: 1024px')
				) {
					inWide = true
				} else {
					outside = true
				}
			})
		})
		expect(inWide).toBe(true)
		expect(outside).toBe(false)
	})
	it("draws the header actions as the boards' kvk buttons: 15px 500, an outline action in the action colour", () => {
		const actions = `${HEADER} > .cn-detail-page__header-actions .button-vue`
		const font = declsFor(
			kvk,
			(s) =>
				s.includes(`${actions} .button-vue__text`)
				&& s.includes(`${actions},`),
		)
		expect(font['font-size']).toBe('15px')
		expect(font['font-weight']).toBe('500')
		const outline = declsFor(kvk, (s) =>
			s.includes(`${actions}.cn-button--outline`),
		)
		expect(outline['border-color']).toBe(
			'var(--kvk-basis-color-action-1-border-default)',
		)
		expect(outline.color).toBe('var(--kvk-basis-color-action-1-color-default)')
		const zuiddrecht = read('css/token-overrides/zuiddrecht.css')
		expect(zuiddrecht).not.toContain(
			'.cn-detail-page__header-actions .button-vue.cn-button--outline',
		)
	})
})
