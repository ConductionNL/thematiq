/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * La Frankendesk's table card of the start page and the settings foldout as
 * css/token-overrides/frankendesk.css draws them: the rules the scenarios
 * below name, read from the stylesheet.
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const CSS = postcss.parse(
	fs.readFileSync(path.join(ROOT, 'css/token-overrides/frankendesk.css'), 'utf8'),
)

/**
 * The declarations of every rule whose selector contains a fragment, later rules
 * overriding earlier ones.
 *
 * @param {string} fragment Text the selector must contain, whitespace collapsed.
 * @param {string|null} media Text the enclosing at-rule must contain, or null for no media query.
 * @return {Record<string, string>} Property to value.
 */
function declarationsOf(fragment, media = null) {
	const found = {}
	CSS.walkRules((rule) => {
		const selector = rule.selector.replace(/\s+/g, ' ')
		const inMedia = rule.parent.type === 'atrule' ? rule.parent.params : null
		if (!selector.includes(fragment) || (media === null ? inMedia !== null : !(inMedia ?? '').includes(media))) {
			return
		}
		rule.walkDecls((decl) => {
			found[decl.prop] = decl.value.replace(/\s*!important$/, '')
		})
	})
	return found
}

describe('the La Frankendesk start page and navigation foot', () => {
	it('lets a table card with a head run from border to border, with no padding round its content', () => {
		const content = declarationsOf('.cn-widget-wrapper--nc-dashboard > .cn-widget-wrapper__content:has(')
		const head = declarationsOf('.cn-widget-wrapper--nc-dashboard:has(')

		expect(content.padding).toBe('0')
		expect(head['padding-bottom']).toBe('12px')
	})

	it('draws the settings foldout as an entry 14px in from each side, its words 15px regular in the text colour', () => {
		const foldout = declarationsOf("[data-testid='cn-nav-settings']")
		const button = declarationsOf("[data-testid='cn-nav-settings'] > :first-child > .button-vue")

		expect(foldout['margin-inline']).toBe('14px')
		expect(button['font-size']).toBe('15px')
		expect(button['font-weight']).toBe('400')
		expect(button.color).toBe('var(--frankendesk-workplace-text)')
	})
})
