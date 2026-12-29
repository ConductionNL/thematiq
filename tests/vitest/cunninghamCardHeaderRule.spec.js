/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Under a design system built on Cunningham, a nextcloud-vue widget card on a
 * dashboard page draws no rule under its title, while the Nextcloud dashboard
 * chrome and chromeless cards are left alone.
 *
 * @spec openspec/specs/cunningham-dashboard-card-header-rule/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const FILE = path.resolve(__dirname, '../../css/systems/lasuite/element-overrides.css')
const root = postcss.parse(fs.readFileSync(FILE, 'utf8'))

/**
 * The rules that style a dashboard card's header.
 *
 * @return {Array<{selector: string, bottom: string|null}>} Selector and its border-bottom value.
 */
function cardHeaderRules() {
	const found = []
	root.walkRules((rule) => {
		const selector = rule.selector.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')')
		if (!selector.includes('.cn-dashboard-page') || !selector.endsWith('> .cn-widget-wrapper__header')) {
			return
		}
		let bottom = null
		rule.walkDecls('border-bottom', (decl) => {
			bottom = decl.value
		})
		found.push({ selector, bottom })
	})
	return found
}

describe('the Cunningham layer draws no rule under a dashboard card title', () => {
	it('removes the header border of a widget card on a dashboard page', () => {
		const rules = cardHeaderRules().filter((r) => r.bottom !== null)

		expect(rules).toHaveLength(1)
		expect(rules[0].bottom).toBe('none')
	})

	it('leaves the Nextcloud dashboard chrome and a chromeless card alone', () => {
		const [rule] = cardHeaderRules().filter((r) => r.bottom !== null)

		expect(rule.selector).toContain(':not(.cn-widget-wrapper--nc-dashboard)')
		expect(rule.selector).toContain(':not(.cn-widget-wrapper--chromeless)')
	})
})
