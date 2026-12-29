/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The nldesign solid-ground rule does not paint an element with a `cn-` class
 * through its `[class*='panel']` catch-all, so a nextcloud-vue page with a side
 * panel keeps the workspace ground around its cards.
 *
 * @spec openspec/specs/panel-background-narrow/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const FILE = path.resolve(__dirname, '../../css/systems/nldesign/element-overrides.css')

/**
 * The selectors of the rule that gives Nextcloud's own panels a solid ground.
 *
 * @return {string[]} Its selectors.
 */
function solidGroundSelectors() {
	const found = []
	postcss.parse(fs.readFileSync(FILE, 'utf8')).walkRules((rule) => {
		const paintsMainBackground = rule.nodes.some(
			(node) => node.type === 'decl' && node.prop === 'background' && node.value === 'var(--color-main-background)',
		)
		if (paintsMainBackground && rule.selectors.some((selector) => selector.trim().startsWith('.panel'))) {
			found.push(...rule.selectors.map((selector) => selector.replace(/\s+/g, ' ').trim()))
		}
	})
	return found
}

describe('the solid-ground rule leaves nextcloud-vue panels alone', () => {
	const selectors = solidGroundSelectors()

	it('finds the rule that paints panels with the main background', () => {
		expect(selectors).toContain('.panel:not(#header *)')
	})

	it("lets the [class*='panel'] catch-all reach only elements without a cn- class", () => {
		const catchAll = selectors.filter((selector) => selector.includes("[class*='panel']"))

		expect(catchAll).toHaveLength(1)
		expect(catchAll[0]).toContain(":not([class*='cn-'])")
	})
})
