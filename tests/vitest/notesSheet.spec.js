/**
 * css/workplace-apps/notes.css: Notes drawn as the NtEditor, NtSidebar, NtSettings and NtPhone boards
 * (screens-src/conduction/NotesApp.buildmap.md in design-system). Asserts the rules the real page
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
	fs.readFileSync(path.join(ROOT, 'css/workplace-apps/notes.css'), 'utf8'),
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

describe('Notes sheet', () => {
	it('draws the navigation rows at 44px over the shared 34px', () => {
		expect(
			declarations('#app-navigation-vue .app-navigation-entry {')
				?? declarations('#app-navigation-vue .app-navigation-entry'),
		).not.toBeNull()
		expect(
			declarations('#app-navigation-vue .app-navigation-entry')['min-height'],
		).toBe('44px !important')
	})

	it('gives the sidebar tabs 56px with the icon over the label, not clipped', () => {
		const tab = declarations('.app-sidebar-tabs__nav > :is(button')
		expect(tab['flex-direction']).toBe('column')
		expect(tab.height).toBe('56px !important')
		expect(tab['min-height']).toBe('56px !important')
	})

	it('draws the active tab line below the label', () => {
		const selected = declarations("[aria-selected='true'])")
		expect(selected['box-shadow']).toContain('inset 0 -3px 0')
	})

	it('keeps the counters on the scale instead of the highlighted coral', () => {
		expect(declarations('.counter-bubble__counter').background).toBe(
			'var(--nt-counter)',
		)
	})

	it('shows the save status as a hex, never colour alone', () => {
		const hex = declarations('.save-status.saving) button::before')
		expect(hex['clip-path']).toBe('var(--nt-hex)')
	})

	it('keeps the chosen setting readable: its label follows the fill', () => {
		expect(declarations("[class*='_radioGroupButton__label_']").color).toBe(
			'inherit !important',
		)
	})

	it('gives the settings navigation the 232px column of the board', () => {
		expect(
			declarations('.modal-mask.app-settings .app-settings__navigation').width,
		).toBe('232px !important')
	})

	it('flips every colour once for the dark scheme', () => {
		const dark = []
		root.walkRules((rule) => {
			if (rule.selector.includes('data-theme-dark')) {
				dark.push(rule)
			}
		})
		expect(dark.length).toBe(1)
		dark[0].walkDecls((decl) => expect(decl.prop.startsWith('--nt-')).toBe(true))
	})

	it('uses no colour literal outside the token fallbacks', () => {
		const strays = []
		root.walkDecls((decl) => {
			if (decl.prop.startsWith('--')) {
				return
			}
			const bare = decl.value
				.replace(/var\([^()]*\)/g, '')
				.replace(/url\("[^"]*"\)/g, '')
			if (/#[0-9a-f]{3,8}\b|rgba?\(/i.test(bare)) {
				strays.push(decl.parent.selector + ' { ' + decl.prop + ' }')
			}
		})
		expect(strays).toEqual([])
	})
})
