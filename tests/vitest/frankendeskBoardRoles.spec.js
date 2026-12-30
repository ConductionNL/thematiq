/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * La Frankendesk, the light roles, the brand emblem and the pins, read from
 * css/token-overrides/frankendesk.css.
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const CSS = postcss.parse(
	fs.readFileSync(
		path.join(ROOT, 'css/token-overrides/frankendesk.css'),
		'utf8',
	),
)

/**
 * The declarations of every rule whose selector, whitespace collapsed, ends in or equals the given one.
 *
 * @param {string} selector The selector tail to match.
 * @return {Record<string, string>} Property to value; a later rule wins.
 */
function declsOf(selector) {
	const out = {}
	CSS.walkRules((rule) => {
		const own = rule.selector.replace(/\s+/g, ' ').trim()
		if (own === selector || own.endsWith(` ${selector}`)) {
			rule.walkDecls((decl) => {
				out[decl.prop] = decl.value
			})
		}
	})
	return out
}

describe('the light roles of La Frankendesk follow the boards', () => {
	it('keeps muted and subtle text at #666666 in the light workplace scope', () => {
		const light = {}
		CSS.walkRules(':root', (rule) => {
			rule.walkDecls(/^--frankendesk-workplace-(muted|subtle)$/, (decl) => {
				light[decl.prop] ??= decl.value
			})
		})
		expect(light['--frankendesk-workplace-muted']).toBe('#666666')
		expect(light['--frankendesk-workplace-subtle']).toBe('#666666')
	})

	it('draws a navigation counter as a 22px pill', () => {
		const counter = declsOf(
			'#app-navigation-vue .cn-app-nav__count:not(.cn-app-nav__count--attention)',
		)
		expect(counter.height).toBe('22px')
		expect(counter['min-width']).toBe('22px')
		expect(counter['border-radius']).toBe('9999px')
	})

	it('draws the data grid head 12px bold in the text colour with no fill', () => {
		const head = declsOf('.cn-data-table thead th')
		expect(head['font-size']).toBe('12px')
		expect(head['font-weight']).toBe('700')
		expect(head['background-color']).toBe('transparent')
		expect(head.color).toBe('var(--frankendesk-workplace-text)')
	})

	it('shows the two-step ring and no outline on a focused control', () => {
		const focus = declsOf(
			'body :is(a, button, input, select, textarea, [tabindex]):focus-visible',
		)
		expect(focus.outline).toBe('none')
		expect(focus['box-shadow']).toContain(
			'0 0 0 2px var(--frankendesk-workplace-card)',
		)
		expect(focus['box-shadow']).toContain('0 0 0 4px var(--nldesign-focus-ring-color, #0a76f6)')
	})
})

describe('the brand emblem of La Frankendesk', () => {
	it('is 41px by 36px', () => {
		const emblem = declsOf('#header a.thematiq-brand::before')
		expect(emblem.width).toBe('41px')
		expect(emblem.height).toBe('36px')
	})
})
