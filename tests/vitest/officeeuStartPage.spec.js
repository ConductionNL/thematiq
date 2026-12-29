/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Office EU's start page (board officeeu/LpWorkspace): the set draws
 * launchpad's page and cards through launchpad's own tokens, never with
 * rules on launchpad's selectors. Read from css/token-overrides/officeeu.css.
 *
 * @spec openspec/specs/officeeu-token-set/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const css = fs.readFileSync(
	path.join(ROOT, 'css/token-overrides/officeeu.css'),
	'utf8',
)

/**
 * The custom properties a rule with exactly this selector declares.
 *
 * @param {string} selector The rule's selector.
 * @return {Record<string, string>} Each property and its value.
 */
function declared(selector) {
	const out = {}
	postcss.parse(css).walkRules((rule) => {
		if (rule.selector.replace(/\s+/g, ' ').trim() !== selector) {
			return
		}
		rule.walkDecls((decl) => {
			out[decl.prop] = decl.value.replace(/\s+/g, ' ')
		})
	})
	return out
}

describe('Office EU start page', () => {
	it('sets the page as a centred column 22px in with 10px between cards', () => {
		const root = declared(':root')
		expect(root['--thematiq-launchpad-column-fixed']).toBe('1')
		expect(root['--thematiq-launchpad-column-pad']).toBe('22px')
		expect(root['--thematiq-launchpad-item-margin']).toBe('10px')
	})

	it('draws the cards and the greeting from launchpad tokens', () => {
		const page = declared('body .cn-look-board .launchpad-container')
		expect(page['--cn-board-card-radius']).toBe('16px')
		expect(page['--cn-board-card-head-padding']).toBe('20px 22px 15px')
		expect(page['--cn-board-card-head-rule']).toMatch(/^1px solid /)
		expect(page['--cn-board-card-title-size']).toBe('18px')
		expect(page['--cn-board-card-title-weight']).toBe('600')
		expect(page['--cn-board-card-title-color']).toBe(
			'var(--nldesign-component-heading-color)',
		)
		expect(page['--cn-board-card-content-padding']).toBe('0 22px 8px')
		expect(page['--cn-board-link-row-border-width']).toBe('0 0 1px')
		expect(page['--cn-board-link-row-background']).toBe('transparent')
		expect(page['--lp-title-greeting-weight']).toBe('600')
		expect(page['--lp-title-greeting-color']).toBe(
			'var(--nldesign-component-heading-color)',
		)
	})

	it('lets the start page headings take the heading colour past the !important ink rule', () => {
		const headings = declared(
			'body .cn-look-board .launchpad-container :is(h1, h2, h3, h4, h5, h6)',
		)
		expect(headings).toEqual({
			'--nldesign-color-on-surface': 'var(--nldesign-component-heading-color)',
		})
		const rule = fs.readFileSync(
			path.join(ROOT, 'css/systems/nldesign/element-overrides.css'),
			'utf8',
		)
		expect(rule).toMatch(
			/color: var\(--nldesign-color-on-surface, var\(--nldesign-color-text\)\) !important;/,
		)
	})
})
