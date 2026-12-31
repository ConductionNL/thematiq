/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * One sidebar for every app (REVIEW-THEMATIQ 10): the width and inner padding
 * in the shared part of workplace-layout.css, none in an app sheet.
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-every-app-s-sidebar-has-one-width
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const SIDEBAR =
	':where(body:not(#body-login)) :is(#content, #content-vue) #app-sidebar-vue'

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

/**
 * The specificity of a selector's id part: ids inside `:where()` count for nothing.
 *
 * @param {string} selector The selector.
 * @return {number} The number of ids that count.
 */
function idCount(selector) {
	return (selector.replace(/:where\([^)]*\)/g, '').match(/#[\w-]+/g) || []).length
}

describe("every app's sidebar has one width", () => {
	const shared = rulesOf('css/workplace-layout.css')

	// @spec openspec/specs/workplace-layout/spec.md#scenario-files-deck-and-a-conduction-index-page-share-the-sidebar
	it('the shared rule sets one width for every app', () => {
		const rule = shared.find((r) => r.selector === SIDEBAR)
		expect(rule?.decls).toEqual({
			'--app-sidebar-width': 'var(--thematiq-sidebar-width, 400px)',
			width: 'var(--thematiq-sidebar-width, 400px) !important',
			'max-width': '100vw',
			'border-inline-start': '1px solid var(--color-border)',
		})
	})

	it.each([
		['.app-sidebar-header__desc', 'padding', '12px 76px 8px 16px !important'],
		['.app-sidebar-header__subname', 'font-size', '13px'],
		['.app-sidebar__tab', 'padding', '12px 16px !important'],
	])('the shared rule sets %s', (part, prop, value) => {
		const rule = shared.find((r) => r.selector === `${SIDEBAR} ${part}`)
		expect(rule?.decls[prop]).toBe(value)
	})

	it("outranks the board look's index sidebar in nextcloud-vue, which has no id", () => {
		expect(idCount(SIDEBAR)).toBeGreaterThan(0)
		expect(idCount('.cn-look-board:has(.cn-index-page) > .app-sidebar')).toBe(0)
	})

	it.each(['mail', 'calendar', 'deck', 'files'])(
		'the %s sheet sets no sidebar width or inner padding',
		(app) => {
			const own = rulesOf(`css/workplace-apps/${app}.css`).filter(
				(r) =>
					/#app-sidebar-vue( \.app-sidebar-header__desc| \.app-sidebar__tab)?$/.test(
						r.selector,
					)
					&& Object.keys(r.decls).some((p) =>
						/^(--app-sidebar-width|width|padding)$/.test(p),
					),
			)
			expect(own).toEqual([])
		},
	)
})
