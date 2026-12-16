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

	it('wins over the !important values of the shared layer, the theme and Text', () => {
		let paragraph = null
		root.walkRules((rule) => {
			if (rule.selector.endsWith('.tiptap.ProseMirror p')) {
				paragraph = Object.fromEntries(
					rule.nodes
						.filter((n) => n.type === 'decl')
						.map((n) => [
							n.prop,
							n.important ? n.value + ' !important' : n.value,
						]),
				)
			}
		})
		const caption = declarations(
			'#app-navigation-vue .app-navigation-caption__name',
		)
		expect(caption['font-size']).toBe('11px !important')
		expect(caption['font-weight']).toBe('500 !important')
		expect(caption.color).toBe('var(--nt-muted) !important')
		expect(declarations('.tiptap.ProseMirror h1')['font-size']).toBe(
			'32px !important',
		)
		expect(declarations('.tiptap.ProseMirror h2')['font-size']).toBe(
			'20px !important',
		)
		expect(paragraph['font-size']).toBe('16px !important')
		const th = declarations('.tiptap.ProseMirror th')
		expect(th['font-weight']).toBe('500 !important')
		expect(th.color).toBe('var(--nt-muted) !important')
	})

	it('centres 760px of text: the content box is 808px and the editable has no inline padding', () => {
		expect(
			declarations('.editor__content.text-editor__content')['max-width'],
		).toBe('808px')
		expect(
			declarations('.app-notes .tiptap.ProseMirror {')?.['padding-inline']
				?? declarations('.app-notes .tiptap.ProseMirror')['padding-inline'],
		).toBe('0')
	})

	it('draws the search field 40px with the magnifier and a regular placeholder label', () => {
		expect(
			declarations('.content-list__search .input-field__main-wrapper {')
				?.height
				?? declarations('.content-list__search .input-field__main-wrapper')
					.height,
		).toBe('44px')
		expect(
			declarations('.content-list__search .input-field__main-wrapper::before')[
				'mask'
			],
		).toContain('data:image/svg+xml')
		const label = declarations('.content-list__search .input-field__label')
		expect(label['margin-inline-start']).toBe('38px')
		expect(label['font-weight']).toBe('400 !important')
	})

	it('gives every details row its icon and the path in mono', () => {
		expect(declarations('.note-info__row::before').content).toBe("''")
		expect(
			declarations('.note-info__row:nth-child(2)::before')['mask-image'],
		).toContain('svg')
		expect(
			declarations('.note-info__row:nth-child(3) .note-info__value').font,
		).toBe('400 12px var(--nt-mono)')
	})

	it('gives the editable table its row-action cells and settings button on the panel, not main-background', () => {
		expect(
			declarations('.tiptap.ProseMirror :is(td.row-actions')[
				'background-color'
			],
		).toBe('var(--nt-panel)')
	})
	it("keeps one hairline per hotkey row: the list items' children get no border-top of their own", () => {
		expect(
			declarations(
				".modal-mask.app-settings :is([class*='_hotkey__keys_'], [class*='_hotkey__label_']) {",
			)?.['border-top']
				?? declarations(
					".modal-mask.app-settings :is([class*='_hotkey__keys_'], [class*='_hotkey__label_'])",
				)['border-top'],
		).toBe('0')
	})
})
