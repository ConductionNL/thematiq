/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The kvk start page column (board kvk/LpStart at 1440): launchpad's grid in
 * a centred column of at most 1280px, its cards 32px in (22px padding plus
 * the 10px item margin) and 20px apart (two 10px margins). The positions are
 * worked out from the sheet's own values, so a changed width, padding or
 * margin moves them and fails here. Another set keeps launchpad's full-width
 * grid with its own margins.
 *
 * @spec openspec/specs/kvk-start-page-column/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const declsFor = (css, selector) => {
	const out = {}
	postcss.parse(css).walkRules((rule) => {
		if (
			rule.parent.type === 'root'
			&& rule.selector.replace(/\s+/g, ' ') === selector
		) {
			rule.walkDecls((d) => {
				out[d.prop] = d.value
			})
		}
	})
	return out
}

const px = (value) => {
	expect(value).toMatch(/^\d+(\.\d+)?px$/)
	return parseFloat(value)
}

// The custom properties a sheet declares on its top-level rules, by name.
const tokensOf = (css) => {
	const out = {}
	postcss.parse(css).walkDecls((d) => {
		if (d.prop.startsWith('--thematiq-launchpad-')) {
			out[d.prop] = d.value
		}
	})
	return out
}

// The declarations of a rule inside component-scopes.css's
// `@container style(<flag>: 1)` block, with every var(--name, fallback)
// resolved against the set's own tokens (or the fallback when unset).
const scopedDecls = (flag, selector, tokens) => {
	const out = {}
	const scopes = read('css/component-scopes.css')
	postcss.parse(scopes).walkAtRules('container', (at) => {
		if (at.params.replace(/\s+/g, '') !== `style(${flag}:1)`) {
			return
		}
		at.walkRules((rule) => {
			if (rule.selector.replace(/\s+/g, ' ') !== selector) {
				return
			}
			rule.walkDecls((d) => {
				out[d.prop] = d.value.replace(
					/var\((--[\w-]+),\s*([^)]+)\)/g,
					(_, name, fallback) => tokens[name] ?? fallback.trim(),
				)
			})
		})
	})
	return out
}

describe('kvk start page column', () => {
	const kvk = read('css/token-overrides/kvk.css')

	it('puts the first card at x 112 and ends the last at x 1328 in a 1440px window, two cards 20px apart, under a 40px heading-coloured greeting', () => {
		const tokens = tokensOf(kvk)
		expect(tokens['--thematiq-launchpad-column-fixed']).toBe('1')
		const flag = '--thematiq-launchpad-column-fixed'
		const column = scopedDecls(
			flag,
			'#launchpad-app .launchpad-container',
			tokens,
		)
		expect(column['box-sizing']).toBe('border-box')
		expect(column['margin-inline']).toBe('auto')
		const grid = scopedDecls(
			flag,
			'#launchpad-app .launchpad-container .grid-stack',
			tokens,
		)
		for (const side of ['top', 'right', 'bottom', 'left']) {
			expect(grid[`--gs-item-margin-${side}`]).toBe('10px')
		}

		const window = 1440
		const width = Math.min(window, px(column['max-width']))
		const columnStart = (window - width) / 2
		const margin = px(grid['--gs-item-margin-left'])
		const firstCard = columnStart + px(column['padding-inline']) + margin
		const lastCardEnd = window - firstCard
		expect(firstCard).toBe(112)
		expect(lastCardEnd).toBe(1328)
		expect(
			px(grid['--gs-item-margin-right']) + px(grid['--gs-item-margin-left']),
		).toBe(20)

		const title = declsFor(
			kvk,
			'#launchpad-app .cn-header-widget .cn-header-widget__title',
		)
		expect(title['font-size']).toBe('40px')
		expect(title.color).toBe('var(--kvk-basis-heading-color)')
	})

	it("leaves the zuiddrecht start page on launchpad's full-width grid with its own margins", () => {
		const zuiddrecht = read('css/token-overrides/zuiddrecht.css')
		postcss.parse(zuiddrecht).walkRules((rule) => {
			if (rule.selector.includes('.launchpad-container')) {
				rule.walkDecls((d) => {
					expect([
						'max-width',
						'padding-inline',
						'margin-inline',
					]).not.toContain(d.prop)
				})
			}
		})
		expect(zuiddrecht).not.toMatch(/--gs-item-margin-/)
		expect(zuiddrecht).not.toMatch(/--thematiq-launchpad-column-fixed/)
	})
})
