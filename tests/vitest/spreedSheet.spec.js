/**
 * css/workplace-apps/spreed.css: Talk drawn as the TkConversation, TkSidebar and TkSettings boards
 * (screens-src/conduction/TalkApp.buildmap.md in design-system). Asserts the rules the real page
 * needed to stay readable and unclipped.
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
	fs.readFileSync(path.join(ROOT, 'css/workplace-apps/spreed.css'), 'utf8'),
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

describe('Talk sheet', () => {
	it('draws the two navigation menus as 40px squares in the compact top bar', () => {
		const menu = declarations('.new-conversation :is(.filters, .actions) button')
		expect(menu.width).toBe('40px')
		expect(menu.height).toBe('40px')
		expect(menu['min-height']).toBe('40px')
	})

	it('gives the sidebar tabs 44px with icon and label on one line', () => {
		const tab = declarations('.app-sidebar-tabs__nav > button')
		expect(tab['flex-direction']).toBe('row')
		expect(tab.height).toContain('44px')
	})

	it('puts the emoji button inside the composer field, not over it', () => {
		expect(declarations('.new-message-form__emoji-picker').position).toBe(
			'static',
		)
	})

	it('keeps system messages out of the bubble and grid rules', () => {
		expect(declarations('li.wrapper:not(.wrapper--system)')).not.toBeNull()
		expect(
			declarations(
				'li.wrapper:not(.wrapper--system) li.message > .message-body',
			),
		).not.toBeNull()
	})

	it('excludes the status marker from the avatar hex mask', () => {
		expect(declarations('.avatardiv__user-status )')['clip-path']).toBe(
			'var(--tk-hex)',
		)
	})

	it('draws list bullets as hexes on the accent', () => {
		expect(declarations('ul > li::before')['clip-path']).toBe('var(--tk-hex)')
	})

	it('scopes the settings dialog to its own modal', () => {
		let unscoped = 0
		root.walkRules((rule) => {
			if (
				/app-settings__|navigation-list|editable-text-field/.test(
					rule.selector,
				)
				&& !rule.selector.startsWith('.modal-mask.app-settings')
			) {
				unscoped++
			}
		})
		expect(unscoped).toBe(0)
	})
	it('places avatar and content in the message grid (Talk 25 positions the avatar absolutely)', () => {
		const avatar = declarations('.app-spreed .messages__avatar-wrapper')
		expect(avatar.position).toBe('static')
		expect(avatar['grid-column']).toBe('1')
		const content = declarations(
			'li.wrapper:not(.wrapper--system) .messages__content',
		)
		expect(content['grid-column']).toBe('2')
		expect(content['padding-inline']).toBe('0')
	})

	it('keeps a reply quote inside its bubble', () => {
		const quote = declarations('.message-body a.quote')
		expect(quote['max-width']).toBe('100%')
		expect(quote['min-width']).toBe('0')
	})

	it('beats the set paragraph size on the top-bar title', () => {
		const title = declarations('a.conversation-header .title')
		expect(title['font-size']).toBe('17px !important')
	})

	it('draws the Talk 25 reaction trigger as a pill', () => {
		expect(
			declarations('.reactions-wrapper button.reaction-button--trigger')
				.height,
		).toBe('28px')
	})

	it('gives the conversation settings dialog one ground in both modes', () => {
		const grounded = []
		root.walkRules((rule) => {
			const hit = rule.nodes.some(
				(n) =>
					n.type === 'decl'
					&& n.prop === 'background'
					&& n.value === 'var(--tk-panel)'
					&& n.important,
			)
			if (hit) grounded.push(rule.selector)
		})
		const all = grounded.join(',')
		expect(all).toContain('.modal-mask.app-settings .modal-container')
		expect(all).toContain('.modal-mask.app-settings .dialog__actions')
	})

	it('lets the settings title wrap instead of clipping', () => {
		const title = declarations(
			'.modal-mask.app-settings .app-settings__navigation .app-settings__title',
		)
		expect(title['white-space']).toBe('normal')
		expect(title['overflow-wrap']).toBe('break-word')
	})

	it('keeps a wide code block inside its bubble on a phone', () => {
		let scrolls = false
		root.walkAtRules('media', (media) => {
			if (!media.params.includes('max-width: 1023px')) return
			media.walkRules((rule) => {
				if (
					rule.selector.includes('p.rich-text__code-block pre')
					&& rule.nodes.some(
						(n) => n.prop === 'overflow-x' && n.value === 'auto',
					)
				) {
					scrolls = true
				}
			})
		})
		expect(scrolls).toBe(true)
	})
	it('draws one focus ring on the composer, not a second one on the inner input', () => {
		const inner = declarations('.rich-contenteditable__input:focus-visible')
		expect(inner.outline).toMatch(/^0\b/)
		expect(inner['box-shadow']).toMatch(/^none/)
	})

	it('draws the compact list one line a conversation, as Talk does (thematiq#3542)', () => {
		const row = declarations(
			'li.conversation.conversation--compact > .list-item',
		)
		expect(row['min-height']).toBe(
			'calc(var(--clickable-area-small, 24px) + 4px)',
		)
		expect(row['padding-block']).toBe('0')
		expect(
			declarations('li.conversation--compact__read .list-item-content__name')[
				'font-weight'
			],
		).toBe('400')
		// The two-line row keeps the board's 56px.
		expect(declarations('li.conversation > .list-item')['min-height']).toBe(
			'56px',
		)
	})

	it('puts the home and the conversation on one ground in the dark, and leaves the light alone (thematiq#3543)', () => {
		const dark = []
		root.walkRules((rule) => {
			const own = rule.nodes.find(
				(n) =>
					n.type === 'decl'
					&& n.prop === '--thematiq-global-color-main-background',
			)
			if (own) {
				dark.push({
					selector: rule.selector.replace(/\s+/g, ' '),
					media: rule.parent.type === 'atrule' ? rule.parent.params : '',
					value: own.value,
				})
			}
		})
		// The panel takes the stream's ground (cobalt-900 in the dark), once
		// for the system dark scheme and once for Nextcloud's dark theme.
		expect(dark).toHaveLength(2)
		for (const d of dark) {
			expect(d.value).toBe('var(--tk-ground)')
			expect(d.selector).toContain('.app-spreed')
		}
		expect(dark[0].media).toBe('(prefers-color-scheme: dark)')
		expect(dark[0].selector).toContain('[data-theme-light]')
		expect(dark[1].media).toBe('')
		expect(dark[1].selector).toContain('[data-theme-dark]')
		// The stream itself stays on that ground.
		expect(declarations('.scroller.messages-list__scroller').background).toBe(
			'var(--tk-ground)',
		)
	})

	it('sets no ground of the content panel itself (the shared rule paints it)', () => {
		const own = []
		root.walkRules((rule) => {
			if (
				/#app-content-vue\s*$/.test(rule.selector)
				&& rule.nodes.some(
					(n) => n.type === 'decl' && n.prop.startsWith('background'),
				)
			) {
				own.push(rule.selector)
			}
		})
		expect(own).toEqual([])
	})
})
