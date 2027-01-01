/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The app navigation is a panel, not a floating card: the NL Design sheets
 * paint #app-navigation, .app-navigation and #app-navigation-vue in the main
 * background (through the navigation row token, unset by default), and set
 * no margin and no corner on them, so the navigation and the content sit flush
 * inside the one container #content clips. The old 30px right margin opened a
 * strip of page background between the two.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const parse = (rel) => postcss.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'))
const NAV = ['#app-navigation', '.app-navigation', '#app-navigation-vue']
const SHEETS = [
	'css/systems/nldesign/element-overrides.css',
	'css/systems/nldesign/theme.css',
	'css/systems/nldesign/overrides.css',
]

/**
 * Every rule of a sheet that names one of the navigation panels bare.
 *
 * @param {string} rel The sheet.
 * @return {Array<{selectors: string[], decls: Record<string, string>}>} The rules.
 */
function panelRules(rel) {
	const out = []
	parse(rel).walkRules((rule) => {
		const selectors = rule.selectors.map((s) => s.trim())
		if (selectors.some((s) => NAV.includes(s))) {
			const decls = {}
			rule.each((node) => {
				if (node.type === 'decl') {
					decls[node.prop] = node.value.replace(/\s+/g, ' ')
				}
			})
			out.push({ selectors, decls })
		}
	})
	return out
}

describe('the app navigation is a flush panel', () => {
	// @spec openspec/specs/css-architecture/spec.md#scenario-app-navigation-styled-as-card
	it('paints the three navigation panels in the main background, through the unset row token', () => {
		const [panel] = panelRules(
			'css/systems/nldesign/element-overrides.css',
		).filter((rule) => NAV.every((s) => rule.selectors.includes(s)))
		expect(panel).toBeDefined()
		for (const prop of ['background', 'background-color']) {
			expect(panel.decls[prop]).toMatch(
				/^var\( ?--nldesign-component-navigation-background-color, var\(--color-main-background\) ?\)$/,
			)
		}
	})

	it('sets no margin and no corner on them in any NL Design sheet', () => {
		const offenders = []
		for (const sheet of SHEETS.filter((rel) =>
			fs.existsSync(path.join(ROOT, rel)),
		)) {
			for (const rule of panelRules(sheet)) {
				for (const prop of Object.keys(rule.decls)) {
					if (/^margin|^border-radius/.test(prop)) {
						offenders.push(
							sheet + ' ' + rule.selectors.join(',') + ' ' + prop,
						)
					}
				}
			}
		}
		expect(offenders).toEqual([])
	})
})
