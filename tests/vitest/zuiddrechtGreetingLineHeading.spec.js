/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The set holds the greeting heading on the page ground at 32px (DqDashboard),
 * but a heading with the greeting on a line under it keeps its own 26px
 * (LpToday), and a header on its own band keeps the library's 22px
 * (LpDemoKcc).
 *
 * @spec openspec/specs/zuiddrecht-token-set/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const css = fs.readFileSync(
	path.resolve(__dirname, '../../css/token-overrides/zuiddrecht.css'),
	'utf8',
)

const scopes = fs.readFileSync(
	path.resolve(__dirname, '../../css/component-scopes.css'),
	'utf8',
)
const TITLE =
	'#app-content-vue .cn-header-widget--ground:not(.cn-header-widget--greeting-line) .cn-header-widget__title'

/** The declarations the shared sheet gives the ground title inside a flag's container query. */
function sharedTitle(flag) {
	const decls = {}
	postcss.parse(scopes).walkAtRules('container', (at) => {
		if (!at.params.includes(`${flag}: 1`)) {
			return
		}
		at.walkRules((rule) => {
			if (rule.selector.replace(/\s+/g, ' ') === TITLE) {
				rule.walkDecls((d) => {
					decls[d.prop] =
						d.value.replace(/\s+/g, ' ')
						+ (d.important ? ' !important' : '')
				})
			}
		})
	})
	return decls
}

describe('zuiddrecht greeting heading', () => {
	it('sizes the ground heading at 32px through the shared rule, not in greeting-line mode and not on a band', () => {
		// The shared selector keeps :not(.cn-header-widget--greeting-line) and the --ground
		// class, so a greeting line and a header on its own band keep their own size.
		expect(sharedTitle('--thematiq-header-title-ground')).toEqual({
			'font-size': 'var(--thematiq-header-title-size, 32px) !important',
		})
		expect(sharedTitle('--thematiq-header-title-tight')).toEqual({
			'letter-spacing': '-0.01em',
		})
	})

	it('turns both flags on, leaves the 32px default and no longer carries its own title rule', () => {
		const tokens = {}
		const titleRules = []
		postcss.parse(css).walkRules((rule) => {
			if (rule.selector.includes('.cn-header-widget__title')) {
				titleRules.push(rule.selector.replace(/\s+/g, ' '))
			}
			rule.walkDecls(/^--thematiq-header-title-/, (d) => {
				tokens[d.prop] = d.value
			})
		})
		expect(tokens).toEqual({
			'--thematiq-header-title-ground': '1',
			'--thematiq-header-title-tight': '1',
		})
		expect(titleRules).toEqual([])
	})

	it('the generator tail carries the same shared rules', () => {
		const tail = fs.readFileSync(
			path.resolve(
				__dirname,
				'../../scripts/mapping/component-scopes-tail.css',
			),
			'utf8',
		)
		for (const flag of [
			'--thematiq-header-title-ground',
			'--thematiq-header-title-tight',
		]) {
			expect(tail).toContain(`@container style(${flag}: 1)`)
		}
	})
})
