/**
 * css/workplace-apps/tables.css: Tables drawn as the TlTable, TlRow, TlSidebar and TlPhone boards
 * (screens-src/conduction/TablesApp.buildmap.md in design-system). Asserts the rules the real page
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
const root = postcss.parse(
	fs.readFileSync(path.join(ROOT, 'css/workplace-apps/tables.css'), 'utf8'),
)

/** The declarations of the first rule whose selector contains the text. */
function declarations(selectorPart) {
	let found = null
	root.walkRules((rule) => {
		if (
			found === null
			&& rule.selector.replace(/\s+/g, ' ').includes(selectorPart)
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

/** The declarations of the first rule whose selector ends with the text. */
function ending(selectorEnd) {
	let found = null
	root.walkRules((rule) => {
		if (
			found === null
			&& rule.selector.replace(/\s+/g, ' ').endsWith(selectorEnd)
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

describe('Tables sheet', () => {
	it('draws a navigation entry actions trigger as a 40px square over the shared 34px', () => {
		const trigger = declarations(
			'.app-navigation-entry__utils .action-item .button-vue',
		)
		expect(trigger.width).toBe('40px !important')
		expect(trigger.height).toBe('40px !important')
		expect(trigger['min-height']).toBe('40px !important')
	})

	it('draws the table entries at 44px over the shared 34px', () => {
		const entry = ending(
			"li[data-cy='navigationContextItem']) > .app-navigation-entry",
		)
		expect(entry['min-height']).toBe('44px !important')
	})

	it('puts the emoji on a pointy-top hex drawn behind it, only where there is no svg icon', () => {
		const hex = declarations('.app-navigation-entry-icon:not(:has(svg))::before')
		expect(hex['clip-path']).toBe('var(--tl-hex)')
		expect(hex.width).toBe('24px')
		expect(hex.height).toBe('28px')
		const vars = declarations(':root')
		expect(vars['--tl-hex']).toBe(
			'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)',
		)
	})

	it('keeps the counter cobalt where the app paints it coral', () => {
		const counter = declarations(
			'.app-navigation-entry__utils .counter-bubble__counter',
		)
		expect(counter.background).toBe('var(--tl-counter) !important')
		expect(counter.color).toBe('var(--tl-counter-ink) !important')
	})

	it('clips the grid without making it a scroller, so the sticky head stays in place', () => {
		const container = ending('.custom-table .container')
		expect(container.overflow).toBe('clip')
		expect(container['border-radius']).toBe('10px')
	})

	it('writes the column heads cobalt-700 on cobalt-100 and drops the cobalt-400 cell border', () => {
		expect(declarations('th .cell .clickable').color).toBe('var(--tl-head-ink)')
		const vars = declarations(':root')
		expect(vars['--tl-head-ink']).toBe('var(--c-cobalt-700, #152d5c)')
		const td = ending('table.tables-list__table td')
		expect(td['border-bottom']).toBe('1px solid var(--tl-edge) !important')
		expect(td['border-right']).toBe('1px solid var(--tl-edge) !important')
	})

	it('marks the selected row with an inset accent, never a border', () => {
		const selected = declarations('tr.selected td.sticky:first-child')
		expect(selected['box-shadow']).toBe('inset 3px 0 0 var(--tl-accent)')
		expect(selected['border-left']).toBeUndefined()
	})

	it('draws the row editor as the 900px dialog with the fields in two columns', () => {
		expect(declarations("[data-cy='editRowModal'] .modal-container").width).toBe(
			'900px !important',
		)
		expect(
			ending("[data-cy='editRowModal'] .modal__content > .row")[
				'grid-template-columns'
			],
		).toBe('1fr 1fr')
	})

	it('gives the sidebar tabs 56px with the icon over the label, not clipped', () => {
		const tab = declarations('.app-sidebar-tabs__nav > :is(button')
		expect(tab['flex-direction']).toBe('column')
		expect(tab['min-height']).toBe('56px !important')
		expect(tab.height).toBe('auto !important')
	})

	it('starts the navigation filter 14px under the header, list-wide, with the magnifier', () => {
		expect(declarations('.app-navigation__search:empty').padding).toBe('0')
		expect(
			declarations('.app-navigation-list > .filter-box')['padding-inline'],
		).toBe('0')
		expect(
			declarations('#app-navigation-vue .filter-box .input-field').padding,
		).toBe('0')
		expect(declarations('.filter-box .input-field__main-wrapper').padding).toBe(
			'0',
		)
		const icon = declarations(
			'.NcTable .searchAndFilter) .input-field__main-wrapper::before',
		)
		expect(icon.background).toBe('var(--tl-muted)')
		expect(icon.width).toBe('16px')
		expect(
			declarations('.NcTable .searchAndFilter) .input-field__input')[
				'padding-inline-start'
			],
		).toBe('38px !important')
	})

	it('flips every local colour for both dark routes', () => {
		const names = (selector) =>
			Object.keys(declarations(selector)).filter((p) => p.startsWith('--tl-'))
		const light = names(':root').filter(
			(p) => p !== '--tl-hex' && p !== '--tl-mono',
		)
		const media = names(':root:not(:has(> body:is([data-theme-light]')
		const forced = names(':root:has(> body[data-theme-dark]')
		expect(media.sort()).toEqual(forced.sort())
		for (const name of media) {
			expect(light).toContain(name)
		}
	})

	it('lines the search field up with the Rij maken button', () => {
		expect(
			declarations('.searchAndFilter .input-field__main-wrapper').height,
		).toBe('40px')
		expect(declarations('.searchAndFilter .input-field')['margin-block']).toBe(
			'0 !important',
		)
	})

	it('keeps the rows-per-page select at the board width so the pagination does not wrap', () => {
		expect(declarations('.pagination-block .page-number .v-select').width).toBe(
			'66px !important',
		)
	})

	it('lines the row editor select and date field up with the text fields (3px top, no wrapper inset)', () => {
		expect(
			ending('.slot :is(.v-select, .native-datetime-picker)')['margin-top'],
		).toBe('3px')
		expect(
			ending(
				'.slot :is(.vs__search, .native-datetime-picker) .input-field__main-wrapper',
			).padding,
		).toBe('0')
	})

	it('keeps the phone navigation toggle on screen: the closed column hides by its own 264px', () => {
		expect(
			ending('.app-tables .app-navigation--closed')['margin-inline-start'],
		).toBe('calc(-1 * var(--thematiq-app-navigation-width, 264px))')
		expect(
			ending('.app-navigation--closed .app-navigation-toggle-wrapper')
				.transform,
		).toBe('translateX(9px)')
	})

	it('uses no colour literal outside the local names', () => {
		const literal = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i
		const strays = []
		root.walkDecls((decl) => {
			if (!decl.prop.startsWith('--') && literal.test(decl.value)) {
				strays.push(decl.parent.selector + ' { ' + decl.prop + ' }')
			}
		})
		expect(strays).toEqual([])
	})
})
