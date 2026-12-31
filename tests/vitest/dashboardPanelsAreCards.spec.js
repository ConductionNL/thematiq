/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The dashboard's panels in css/workplace-layout.css are cards: the container radius, a 1px
 * border, the card shadow colour, and the card title size on the panel title.
 *
 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-dashboard-s-panels-are-cards
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const sheet = postcss.parse(
	fs.readFileSync(path.join(ROOT, 'css/workplace-layout.css'), 'utf8'),
)

/**
 * The declarations of the top-level rule whose selector, with whitespace folded, ends with the text.
 *
 * @param {string} selectorEnd The end of the selector.
 * @return {Record<string, string>|null} Property to value, or null when no rule matches.
 */
function declarationsOfRuleEndingWith(selectorEnd) {
	let found = null
	sheet.walkRules((rule) => {
		const selector = rule.selector.replace(/\s+/g, ' ').trim()
		if (
			found === null
			&& rule.parent?.type === 'root'
			&& selector.endsWith(selectorEnd)
		) {
			found = {}
			rule.walkDecls((d) => {
				found[d.prop] =
					d.value.replace(/\s+/g, ' ') + (d.important ? ' !important' : '')
			})
		}
	})
	return found
}

describe('the dashboard panels are cards', () => {
	const panel = declarationsOfRuleEndingWith('#content.app-dashboard .panel')

	it('carries the container radius', () => {
		expect(panel['border-radius']).toBe(
			'var(--border-radius-container-large) !important',
		)
	})

	it('carries a 1px border', () => {
		expect(panel.border).toBe('1px solid var(--color-border) !important')
	})

	it('carries the card shadow colour', () => {
		expect(panel['box-shadow']).toContain(
			'var(--nldesign-component-content-card-shadow-color',
		)
	})

	it('gives the panel title the card title size', () => {
		let title = null
		sheet.walkRules((rule) => {
			const selector = rule.selector.replace(/\s+/g, ' ')
			if (
				title === null
				&& selector.includes(
					'#content.app-dashboard .panel > .panel--header > h2',
				)
			) {
				rule.walkDecls('font-size', (d) => {
					title = d.value
				})
			}
		})
		expect(title).toBe('var(--nldesign-component-heading-3-font-size)')
	})
})
