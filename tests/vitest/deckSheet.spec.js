/**
 * css/workplace-apps/deck.css: Deck drawn as the DkBoards, DkBoard, DkCard and DkPhone boards
 * (screens-src/conduction/DeckApp.buildmap.md in design-system). Asserts the rules the real page
 * needed to match the boards.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-app-sheets/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const whole = postcss.parse(
	fs.readFileSync(path.join(ROOT, 'css/workplace-apps/deck.css'), 'utf8'),
)
// Only the build-map part of the sheet: everything after its opening comment.
const root = postcss.root()
let inMap = false
whole.each((node) => {
	if (node.type === 'comment' && node.text.includes('The Deck build map')) {
		inMap = true
	}
	if (inMap) {
		root.append(node.clone())
	}
})

/** The declarations of the LAST rule whose selector contains the text (the build map is appended last). */
function declarations(selectorPart) {
	let found = null
	root.walkRules((rule) => {
		if (rule.selector.replace(/\s+/g, ' ').includes(selectorPart)) {
			found = Object.fromEntries(
				rule.nodes
					.filter((n) => n.type === 'decl')
					.map((n) => [
						n.prop,
						n.important ? n.value + ' !important' : n.value,
					]),
			)
		}
	})
	return found
}

/** The declarations of the first rule of the build map whose selector ends with the text. */
function ending(selectorEnd) {
	let found = null
	root.walkRules((rule) => {
		if (
			found === null
			&& rule.selector.replace(/\s+/g, ' ').trim().endsWith(selectorEnd)
		) {
			found = Object.fromEntries(
				rule.nodes
					.filter((n) => n.type === 'decl')
					.map((n) => [
						n.prop,
						n.important ? n.value + ' !important' : n.value,
					]),
			)
		}
	})
	return found
}

/** The declarations of the first rule whose selector is exactly the text. */
function exactly(selector) {
	let found = null
	root.walkRules((rule) => {
		if (
			found === null
			&& rule.selector.replace(/\s+/g, ' ').trim() === selector
		) {
			found = Object.fromEntries(
				rule.nodes
					.filter((n) => n.type === 'decl')
					.map((n) => [n.prop, n.value]),
			)
		}
	})
	return found
}

describe('Deck sheet (DeckApp build map)', () => {
	it('draws a stack as a 280px cobalt-50 column with an 8px radius', () => {
		const stack = ending('.app-deck .stack')
		expect(stack.width).toBe('280px')
		expect(stack['border-radius']).toBe('8px')
		expect(stack.background).toBe('var(--dk-stack)')
	})

	it('writes the stack title as mono capitals', () => {
		const title = declarations('h3.stack__title')
		expect(title.font).toBe('500 11px var(--dk-mono) !important')
		expect(title['text-transform']).toBe('uppercase')
	})

	it('draws a card white with a cobalt hairline and an 8px radius', () => {
		const card = ending('.app-deck .card')
		expect(card.border).toBe('1px solid var(--dk-edge)')
		expect(card['border-radius']).toBe('8px')
	})

	it('marks the open card with an inset accent, never a border', () => {
		const open = declarations('.card:is(.card--selected, [aria-current])')
		expect(open['box-shadow']).toBe('inset 3px 0 0 var(--dk-accent)')
		expect(open['border-left']).toBeUndefined()
		const current = declarations('.card.current-card')
		expect(current['box-shadow']).toBe(
			'inset 3px 0 0 var(--dk-accent) !important',
		)
	})

	it('turns the board and label dots into pointy-top hexes', () => {
		expect(exactly(':root')['--dk-hex']).toBe(
			'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)',
		)
		expect(declarations('.board-bullet')['clip-path']).toBe('var(--dk-hex)')
		expect(
			declarations('.app-navigation-entry__icon-bullet > div')['clip-path'],
		).toBe('var(--dk-hex)')
		expect(
			declarations('.card .card-labels .labels li::before')['clip-path'],
		).toBe('var(--dk-hex)')
	})

	it('no longer prints what the earlier board added and the Dk boards do not show', () => {
		const printed = []
		whole.walkRules((rule) => {
			if (
				/\[data-thematiq-(number|open|project|mail|priority)\][^,]*::(after|before)/.test(
					rule.selector,
				)
			) {
				printed.push(rule.selector.replace(/\s+/g, ' ').trim())
			}
		})
		expect(printed).toEqual([])
	})

	it('gives the card dialog tabs 64px with the icon over the label', () => {
		const tab = ending('.modal-mask .app-sidebar-tabs__tab')
		expect(tab['flex-direction']).toBe('column')
		expect(tab['min-height']).toBe('64px')
	})

	it('wraps the due-date row in the teleported dialog so the done button is never clipped', () => {
		const row = ending('#tab-details .selector-wrapper--content')
		expect(row['flex-wrap']).toBe('wrap')
		expect(ending('#tab-details .native-datetime-picker__input').height).toBe(
			'40px',
		)
		// The phone rule (the last one) gives the field the whole row.
		expect(
			declarations('#tab-details .native-datetime-picker__input').width,
		).toBe('100%')
		expect(declarations('.completed-button, .modal-mask').height).toBe('44px')
		expect(ending('#tab-details .completed-button')['margin-left']).toBe('auto')
	})

	it("draws the description heading at the map's 16px over a hairline in the dialog", () => {
		const h5 = ending("[data-test='description'] h5")
		expect(h5['font-size']).toBe('16px !important')
		expect(h5['border-bottom']).toBe('1px solid var(--dk-edge)')
	})

	it("draws a label's hex in the label's own colour, falling back to the accent", () => {
		const hex = ending('.labels li::before')
		expect(hex.background).toBe('var(--label-color, var(--dk-accent))')
		const tag = ending('.vs__selected .tag::before')
		expect(tag.background).toBe('var(--label-color, var(--dk-accent))')
		expect(tag['clip-path']).toBe('var(--dk-hex)')
	})

	it('hands the inline label colour to the stylesheet as --label-color', () => {
		const js = fs.readFileSync(path.join(ROOT, 'js/workplace-apps.js'), 'utf8')
		expect(js).toContain("chip.style.setProperty('--label-color', colour)")
		expect(js).toContain('.modal-mask .vs__selected .tag')
	})

	it('flips every local colour for both dark routes', () => {
		const names = (selector) =>
			Object.keys(exactly(selector)).filter((p) => p.startsWith('--dk-'))
		const light = names(':root').filter(
			(p) => p !== '--dk-hex' && p !== '--dk-mono',
		)
		const media = names(
			':root:not(:has(> body:is([data-theme-light], [data-theme-light-highcontrast])))',
		)
		const forced = names(
			':root:has(> body[data-theme-dark], > body[data-theme-dark-highcontrast])',
		)
		expect(media.sort()).toEqual(forced.sort())
		for (const name of media) {
			expect(light).toContain(name)
		}
	})

	it('uses no colour literal in the build-map block outside the local names', () => {
		const literal = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i
		const strays = []
		let inBuildMap = false
		root.each((node) => {
			if (
				node.type === 'comment'
				&& node.text.includes('The Deck build map')
			) {
				inBuildMap = true
			}
			if (inBuildMap) {
				node.walkDecls?.((decl) => {
					if (!decl.prop.startsWith('--') && literal.test(decl.value)) {
						strays.push(decl.parent.selector + ' { ' + decl.prop + ' }')
					}
				})
			}
		})
		expect(strays).toEqual([])
	})
})
