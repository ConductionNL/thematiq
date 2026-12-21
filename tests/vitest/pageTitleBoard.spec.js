/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The page title of a nextcloud-vue page in the board look (boards
 * conduction/Shell and PqCustomer) is a shared rule in
 * css/systems/nldesign/element-overrides.css behind
 * `--thematiq-page-title-board: 1`, driven by tokens, so every nldesign set
 * can opt in. conduction-new is the first set that does and keeps the flag
 * only: the defaults are its values.
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../' + file), 'utf8')
const norm = (s) => s.replace(/\s+/g, ' ').trim()

const shared = postcss.parse(read('css/systems/nldesign/element-overrides.css'))
const conduction = postcss.parse(read('css/token-overrides/conduction-new.css'))

const flagged = []
shared.walkAtRules('container', (at) => {
	if (/--thematiq-page-title-board:\s*1/.test(at.params)) {
		flagged.push(at)
	}
})

describe('board-look page title behind --thematiq-page-title-board', () => {
	it('sits behind exactly one flag block', () => {
		expect(flagged).toHaveLength(1)
	})

	it('targets the list and the detail page title of a board-look page', () => {
		const selectors = []
		flagged[0].walkRules((rule) => {
			selectors.push(...rule.selectors.map(norm))
		})
		expect(selectors).toEqual([
			':is(#content, #content-vue) .cn-look-board .cn-page-header .cn-page-header__title',
			':is(#content, #content-vue) .cn-look-board .cn-detail-page__title',
		])
	})

	it('drives size and tracking from tokens with the board values as defaults', () => {
		const d = {}
		flagged[0].walkDecls((decl) => {
			d[decl.prop] = norm(decl.value)
		})
		expect(d).toEqual({
			'font-size': 'var(--thematiq-page-title-font-size, 30px)',
			'letter-spacing': 'var(--thematiq-page-title-letter-spacing, -0.02em)',
		})
	})

	it('uses no !important', () => {
		flagged[0].walkDecls((d) => {
			expect(d.important).not.toBe(true)
		})
	})

	it('conduction-new sets the flag and no longer carries the rule', () => {
		const tokens = {}
		conduction.walkDecls(/^--thematiq-page-title-/, (d) => {
			tokens[d.prop] = norm(d.value)
		})
		expect(tokens).toEqual({ '--thematiq-page-title-board': '1' })
		const selectors = []
		conduction.walkRules((rule) => selectors.push(norm(rule.selector)))
		expect(
			selectors.filter((s) =>
				/cn-page-header__title|cn-detail-page__title/.test(s),
			),
		).toEqual([])
	})
})
