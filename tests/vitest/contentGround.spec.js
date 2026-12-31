/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * One ground for every app's content panel (REVIEW-THEMATIQ 15): the shared
 * rule in workplace-layout.css, no app sheet of its own, dashboard canvases
 * and the settings pages on the page ground.
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-every-app-s-content-panel-has-one-ground
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const SHARED =
	':where(body:not(#body-login)) :is(#content, #content-vue):not(.app-dashboard):not(.app-settings) #app-content-vue:not(.cn-app-root--page-ground *)'

/**
 * The top-level rules of a sheet.
 *
 * @param {string} sheet The stylesheet, relative to the app.
 * @return {Array<{selector: string, decls: Record<string, string>}>} Each rule, its selector folded.
 */
function rulesOf(sheet) {
	const rules = []
	const css = fs.readFileSync(path.join(ROOT, sheet), 'utf8')
	postcss.parse(css).walkRules((rule) => {
		if (rule.parent?.type !== 'root') {
			return
		}
		const decls = {}
		rule.walkDecls((d) => {
			decls[d.prop] =
				d.value.replace(/\s+/g, ' ') + (d.important ? ' !important' : '')
		})
		rules.push({ selector: rule.selector.replace(/\s+/g, ' ').trim(), decls })
	})
	return rules
}

describe("every app's content panel has one ground", () => {
	// @spec openspec/specs/workplace-layout/spec.md#scenario-calendar-deck-and-files-share-the-panel-ground
	it("the shared rule paints the panel with the body's main background", () => {
		const rule = rulesOf('css/workplace-layout.css').find(
			(r) => r.selector === SHARED,
		)
		expect(rule?.decls).toEqual({
			'background-color':
				'var( --thematiq-global-color-main-background, var(--color-main-background) ) !important',
		})
	})

	it('leaves core Dashboard, the settings pages and the nextcloud-vue page ground out', () => {
		expect(SHARED).toContain(':not(.app-dashboard)')
		expect(SHARED).toContain(':not(.app-settings)')
		expect(SHARED).toContain(':not(.cn-app-root--page-ground *)')
	})

	it.each(['mail', 'calendar', 'deck', 'files', 'tables', 'settings'])(
		'the %s sheet sets no ground of the content panel',
		(app) => {
			const own = rulesOf(`css/workplace-apps/${app}.css`).filter(
				(r) =>
					/#app-content-vue$/.test(r.selector)
					&& Object.keys(r.decls).some((p) => p.startsWith('background')),
			)
			expect(own).toEqual([])
		},
	)
})
