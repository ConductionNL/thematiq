/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * An icon-only button keeps the clickable area, not the text padding.
 *
 * theme.css pads every .button-vue 8px 16px so text does not overflow. An
 * icon-only NcActions toggle (Notes note header) became 64px wide and was
 * clipped by its pane; the override gives such a button no padding.
 *
 * @spec openspec/specs/css-architecture/spec.md#scenario-app-specific-exclusions
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const css = fs.readFileSync(
	path.join(root, 'css/systems/nldesign/theme.css'),
	'utf8',
)

const rule = () => {
	let found = null
	postcss.parse(css).walkRules((r) => {
		if (r.selector.includes('.action-item__menutoggle')) found = r
	})
	return found
}

describe('icon-only button padding', () => {
	it('targets icon-only buttons and menu toggles without text', () => {
		const r = rule()
		expect(r).not.toBeNull()
		expect(r.selector).toContain('.button-vue--icon-only')
		expect(r.selector).toMatch(
			/:not\(\s*:has\(.button-vue__text:not\(:empty\)\)\s*\)/,
		)
	})

	it('drops the text padding and keeps the clickable area', () => {
		const decls = Object.fromEntries(rule().nodes.map((d) => [d.prop, d.value]))
		expect(decls.padding).toBe('0')
		expect(decls['min-width']).toContain('--default-clickable-area')
	})

	it('also reaches a button whose empty text slot leaves only the icon (Talk emoji button)', () => {
		expect(rule().selector).toContain(
			':has(> .button-vue__wrapper > .button-vue__icon)',
		)
	})
})

describe('sidebar tabs with an icon over a label', () => {
	const layout = fs.readFileSync(
		path.join(root, 'css/rich-text-contrast.css'),
		'utf8',
	)

	it('grow to their content instead of the 36px caption-tab height', () => {
		let found = null
		postcss.parse(layout).walkRules((r) => {
			if (
				r.selector.includes("[class*='sidebarTabsButton__icon']")
				&& r.selector.includes('.app-sidebar-tabs__tab')
			)
				found = r
		})
		expect(found).not.toBeNull()
		const decls = Object.fromEntries(found.nodes.map((d) => [d.prop, d]))
		expect(decls.height.value).toBe('auto')
		expect(decls.height.important).toBe(true)
		expect(decls['min-height'].value).toBe('36px')
	})
})
