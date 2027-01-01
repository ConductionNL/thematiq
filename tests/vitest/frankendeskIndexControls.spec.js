/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The index page controls of La Frankendesk (board DqCases v2): the set only
 * fills the library's variables, so this reads both sides. The library's
 * shipped stylesheet (nextcloud-vue) says which part a variable paints and how
 * wide, the set's overrides say which workplace token it gets, and the
 * workplace tokens give the colour. A broken link on either side fails here.
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8')

const set = postcss.parse(read('css/token-overrides/frankendesk.css'))
const library = postcss.parse(
	read('node_modules/@conduction/nextcloud-vue/dist/nextcloud-vue.base.css'),
)

/** The light value of a workplace token: its first declaration at :root. */
const light = {}
set.walkDecls(/^--frankendesk-workplace-/, (d) => {
	if (light[d.prop] === undefined) {
		light[d.prop] = d.value
	}
})

/** The variables the set gives the board-look index page. */
const page = {}
set.walkRules((rule) => {
	if (
		rule.selector.replace(/\s+/g, ' ')
		=== ':is(.cn-look-board #app-content-vue, #app-content-vue .cn-look-board)'
	) {
		rule.walkDecls((d) => {
			page[d.prop] = d.value
		})
	}
})

/** Resolve a set variable to its light literal. */
const colour = (name) => {
	const value = page[name]
	expect(value, `${name} is not set on the page`).toBeDefined()
	const token = value.match(/^var\((--frankendesk-workplace-[\w-]+)\)$/)
	expect(token, `${name} is not a workplace token`).not.toBeNull()
	return light[token[1]].toLowerCase()
}

/** Every declaration the library makes for a property, by selector part. */
const libraryDecls = (selectorPart, prop) => {
	const out = []
	library.walkRules((rule) => {
		if (rule.selector.includes(selectorPart)) {
			rule.walkDecls(prop, (d) => out.push(d.value))
		}
	})
	return out
}

describe('La Frankendesk index page controls', () => {
	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-segment-switch
	it('draws the segment switch square with a 1px edge in the text colour at 14px, the pressed one filled #000091 with white words', () => {
		expect(page['--cn-segment-radius']).toBe('0')
		expect(libraryDecls('.cn-index-segment-switch__button', 'border')).toContain(
			'1px solid var(--cn-segment-border,var(--color-border-dark))',
		)
		expect(colour('--cn-segment-border')).toBe(
			light['--frankendesk-workplace-text'].toLowerCase(),
		)
		expect(light['--frankendesk-workplace-text']).toBe('#3a3a3a')

		const pressed = []
		library.walkRules((rule) => {
			if (rule.selector.includes('__button[aria-pressed=true]')) {
				rule.walkDecls((d) => pressed.push(`${d.prop}:${d.value}`))
			}
		})
		expect(pressed).toContain(
			'background:var(--cn-segment-active-background,var(--color-primary-element-light))',
		)
		expect(pressed).toContain(
			'color:var(--cn-segment-active-color,var(--color-primary-element-light-text))',
		)
		expect(colour('--cn-segment-active-background')).toBe('#000091')
		expect(colour('--cn-segment-active-color')).toBe('#ffffff')

		let size
		set.walkRules((rule) => {
			if (
				rule.selector.includes(
					'.cn-index-segment-switch .cn-index-segment-switch__button',
				)
			) {
				rule.walkDecls('font-size', (d) => {
					size = d.value.replace(/\s*!important$/, '')
				})
			}
		})
		expect(size).toBe('14px')
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-quick-filters-drawn-as-tabs
	it('draws quick filters as tabs on the hairline, the current one in #000091 over a 2px indicator, its count in a pill', () => {
		const bar = libraryDecls('.cn-quick-filter-bar--tabs', 'border-bottom')
		expect(bar).toContain(
			'1px solid var(--cn-quick-filter-tabs-line,var(--color-border))',
		)
		expect(bar).toContain('2px solid transparent')
		expect(colour('--cn-quick-filter-tabs-line')).toBe(
			light['--frankendesk-workplace-line'].toLowerCase(),
		)

		expect(libraryDecls('__tab--active', 'border-bottom-color')).toContain(
			'var(--cn-quick-filter-tab-indicator,var(--color-primary-element))',
		)
		expect(libraryDecls('__tab--active', 'color')).toContain(
			'var(--cn-quick-filter-tab-active-color,var(--color-primary-element))',
		)
		expect(colour('--cn-quick-filter-tab-indicator')).toBe('#000091')
		expect(colour('--cn-quick-filter-tab-active-color')).toBe('#000091')

		expect(
			libraryDecls('.cn-quick-filter-bar__count', 'border-radius'),
		).toContain('var(--cn-quick-filter-tab-count-radius,9999px)')
		expect(page['--cn-quick-filter-tab-count-radius']).toBeUndefined()
		expect(colour('--cn-quick-filter-tab-count-background')).toBe(
			light['--frankendesk-workplace-chip'].toLowerCase(),
		)
	})
})
