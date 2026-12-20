/**
 * css/workplace-apps/tasks.css: Tasks drawn as the TaList, TaTask, TaWeek and TaPhone boards
 * (screens-src/conduction/TasksApp.buildmap.md in design-system). Asserts the rules the build
 * map names and the token discipline of the sheet.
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
const SOURCE = fs.readFileSync(
	path.join(ROOT, 'css/workplace-apps/tasks.css'),
	'utf8',
)
const root = postcss.parse(SOURCE)

/** The declarations of the first rule whose selector ends with the text. */
function declarations(selectorEnd) {
	let found = null
	root.walkRules((rule) => {
		if (
			found === null
			&& rule.selector.replace(/\s+/g, ' ').endsWith(selectorEnd)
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

describe('tasks.css', () => {
	it('names its layer', () => {
		expect(SOURCE).toMatch(/--thematiq-app-layer: tasks;/)
	})

	it('draws the navigation at 264px', () => {
		expect(declarations('#app-navigation-vue')).toMatchObject({
			width: 'var(--thematiq-app-navigation-width, 264px)',
		})
	})

	it('draws the counters as the quiet pill, not the app colour', () => {
		expect(
			declarations('#app-navigation-vue .counter-bubble__counter'),
		).toMatchObject({
			height: '22px',
			'border-radius': '999px',
			background: 'var(--ta-open)',
		})
	})

	it('draws the rows as one bordered card with 49px rows, as the boards measure', () => {
		expect(declarations('.grouped-tasks > ol')).toMatchObject({
			border: '1px solid var(--ta-rule)',
			'border-radius': '10px',
			overflow: 'hidden',
		})
		expect(declarations('.task-item__body')).toMatchObject({
			'min-height': '49px',
			'border-bottom': '1px solid var(--ta-rule)',
		})
	})

	it('draws the header 80px high and the navigation rows 44px apart by 2px', () => {
		expect(declarations('.header')).toMatchObject({ 'min-height': '80px' })
		expect(declarations('#app-navigation-vue')).toMatchObject({
			'--tq-row': '44px',
		})
		expect(
			declarations('#app-navigation-vue .app-navigation-list'),
		).toMatchObject({ gap: '1px' })
	})

	it('lays the sidebar out as TaTask: 380px, the property icon and name as grid columns, 44px head controls', () => {
		expect(SOURCE).toMatch(/--thematiq-sidebar-width: 380px;/)
		expect(declarations('.property__item .item__content')).toMatchObject({
			display: 'contents',
		})
		expect(
			declarations('.app-sidebar-header .app-sidebar__close'),
		).toMatchObject({ width: '44px', height: '44px' })
		expect(
			declarations('.app-sidebar-tabs__nav > .app-sidebar-tabs__tab'),
		).toMatchObject({ 'flex-direction': 'column' })
	})

	it('keeps the checkbox a 44px target', () => {
		expect(declarations('.task-checkbox label')).toMatchObject({
			width: '44px',
			height: '44px',
		})
	})

	it('feeds the shared layout grounds and the label colour through tokens, not !important', () => {
		expect(SOURCE).toMatch(
			/--thematiq-global-color-main-background: var\(--ta-panel\);/,
		)
		expect(SOURCE).toMatch(
			/--nldesign-component-navigation-background-color: var\(--ta-panel\);/,
		)
		expect(declarations('.task-checkbox label')).toMatchObject({
			'--nldesign-component-form-field-label-color': 'var(--ta-box)',
		})
		expect(declarations('.task-checkbox')).toMatchObject({
			'--default-clickable-area': '44px',
		})
	})

	it('fills the list hexes, shows the whole date and sizes the row controls 44px (TaWeek)', () => {
		expect(declarations('.heading__icon-bullet) > div')).toMatchObject({
			'border-radius': '0',
		})
		expect(declarations('.task-body__icons .date__long')).toMatchObject({
			'max-width': 'none',
		})
		expect(declarations('.task-body__icons .calendar__indicator')).toMatchObject(
			{ width: '10px', height: '12px' },
		)
		expect(
			declarations(
				'.task-body__icons :is(.action-item__menutoggle, .button-vue)',
			),
		).toMatchObject({
			'--button-size': '44px',
		})
		expect(
			declarations('#app-navigation-vue .app-navigation-entry-icon'),
		).toMatchObject({ width: '44px' })
	})

	it('centres the header controls and keeps the phone toggle on screen (TaPhone)', () => {
		expect(declarations('.header')).toMatchObject({ 'align-items': 'center' })
		expect(declarations('.app-navigation')).toMatchObject({
			'--app-navigation-max-width':
				'var(--thematiq-app-navigation-width, 264px)',
		})
		expect(declarations('.app-navigation-toggle')).toMatchObject({
			'--button-size': '44px',
		})
		expect(SOURCE).toMatch(
			/@media \(max-width: 1023px\)[\s\S]*\.task-body__icons \.date \{\s*display: none;/,
		)
	})

	it("draws the add field's label or its placeholder, never both in one spot", () => {
		const placeholderShown = []
		const labelHeld = []
		root.walkRules((rule) => {
			for (const sel of rule.selectors) {
				const decls = rule.nodes.filter((n) => n.type === 'decl')
				const opaque = decls.some(
					(d) => d.prop === 'opacity' && Number(d.value) > 0,
				)
				// at rest Nextcloud hides the placeholder; only a focused field may show it
				if (
					sel.includes('::placeholder')
					&& opaque
					&& !/:focus::placeholder/.test(sel)
				)
					placeholderShown.push(sel)
				// a label pinned to the centre line must stop there once Nextcloud floats it
				if (
					/\.input-field__label\s*$/.test(sel)
					&& decls.some((d) => ['top', 'transform'].includes(d.prop))
					&& !/:placeholder-shown:not\(:focus\)\s*\+\s*\.input-field__label/.test(
						sel,
					)
				)
					labelHeld.push(sel)
			}
		})
		expect(placeholderShown).toEqual([])
		expect(labelHeld).toEqual([])
	})

	it('takes every colour from a token with a Nextcloud fallback', () => {
		const raw = []
		root.walkDecls((decl) => {
			if (
				/#[0-9a-f]{3,8}\b/i.test(decl.value)
				&& !decl.value.includes('var(')
			) {
				raw.push(decl.prop + ': ' + decl.value)
			}
		})
		expect(raw).toEqual([])
	})
})
