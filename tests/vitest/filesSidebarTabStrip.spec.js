/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Boards officeeu/FilesSharing and FilesDetails: the sidebar's tabs are text
 * tabs 10px wide of their label and 4px apart, the label at 1.2 line height
 * in the set's text ink, the active one 600 in the link blue with a 2px line
 * under it. Nextcloud 35 draws them 20px apart in body ink with a 4px pill.
 *
 * @spec openspec/specs/workplace-app-sheets/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const officeeu = fs.readFileSync(
	path.resolve(__dirname, '../../css/token-overrides/officeeu.css'),
	'utf8',
)

const scope = ':is(#content, #content-vue).app-files #app-sidebar-vue'
const tab = scope + " .app-sidebar-tabs__nav > .app-sidebar-tabs__tab[role='tab']"

function declsOf(selector) {
	const decls = {}
	postcss.parse(officeeu).walkRules((rule) => {
		if (rule.selector.replace(/\s+/g, ' ') === selector) {
			rule.walkDecls((d) => {
				decls[d.prop] = d.value.replace(/\s*!important$/, '')
			})
		}
	})
	return decls
}

describe('officeeu Files sidebar tab strip', () => {
	it('sets the tabs 4px apart on a strip 20px in from the sidebar edges', () => {
		const strip = declsOf(scope + " .app-sidebar-tabs__nav[role='tablist']")
		expect(strip.gap).toBe('4px')
		expect(strip.margin).toBe('0 20px')
		expect(strip.padding).toBe('0')
	})

	it('pads each tab 10px either side of its label, without the shared 16px margin', () => {
		const decls = declsOf(tab)
		expect(decls.padding).toBe('0 10px')
		expect(decls.margin).toBe('0')
		expect(decls['line-height']).toBe('1.2')
	})

	it('writes an inactive tab in the set text ink, not Nextcloud body ink', () => {
		expect(declsOf(tab).color).toBe('var(--officeeu-color-text)')
	})

	it("drops Nextcloud's 4px pill under the tabs", () => {
		expect(declsOf(tab + '::after').content).toBe('none')
	})

	it('draws the active tab in the link blue with a 2px line under it', () => {
		const active = declsOf(tab + "[aria-selected='true']")
		expect(active.color).toBe('var(--officeeu-color-blue-hover)')
		expect(active.background).toContain('bottom / 100% 2px no-repeat')
	})

	const label = " :is(.app-sidebar-tabs__tab-caption, [class*='_sidebarTabsButton__name_'])"

	it('lets the label span, which sets its own ink and weight, take the tab colour at 500', () => {
		const decls = declsOf(tab + label)
		expect(decls.color).toBe('inherit')
		expect(decls['font-weight']).toBe('500')
	})

	it('sets the open tab label to 600', () => {
		expect(declsOf(tab + "[aria-selected='true']" + label)['font-weight']).toBe('600')
	})
})

describe('officeeu Files sidebar width', () => {
	it('gives the Files sidebar the 389px of boards FilesSharing and FilesDetails', () => {
		expect(declsOf(':is(#content, #content-vue).app-files')['--thematiq-sidebar-width']).toBe('389px')
	})
})

describe('officeeu Files sidebar header', () => {
	it('starts the file name 20px in, on the edge of the tabs', () => {
		expect(declsOf(scope + ' .app-sidebar-header__desc')['padding-inline-start']).toBe('20px')
	})

	it('sets the details line 24px under the file name', () => {
		expect(declsOf(scope + ' .app-sidebar-header__subname')['margin-top']).toBe('9px')
	})
})
