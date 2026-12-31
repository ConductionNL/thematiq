/**
 * The tab strip of the Theming page wraps and holds still (#2522): every tab
 * reserves the width of its label in the open tab's weight, so opening,
 * hovering or focusing a tab never changes a tab's width or position, nor
 * where the strip wraps. The strip keeps one rule under the whole bar.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'
import { compact } from './support/cssText.js'

const CSS = postcss.parse(
	readFileSync(resolve(__dirname, '../../css/admin-page.css'), 'utf8'),
)
const TEMPLATE = readFileSync(
	resolve(__dirname, '../../templates/settings/page-header.php'),
	'utf8',
)

const TAB = '#thematiq-tabs .thematiq-tabs__tab'

/**
 * The declarations of every rule whose selector list holds the selector.
 *
 * @param {(selector: string) => boolean} matches Picks a selector.
 * @return {Array<{selector: string, prop: string, value: string}>} The declarations.
 */
function declarations(matches) {
	const found = []
	CSS.walkRules((rule) => {
		const selectors = rule.selectors.map(compact)
		selectors.filter(matches).forEach((selector) => {
			rule.walkDecls((decl) =>
				found.push({
					selector,
					prop: decl.prop,
					value: compact(decl.value),
				}),
			)
		})
	})
	return found
}

function value(selector, prop) {
	const decl = declarations((s) => s === selector)
		.filter((d) => d.prop === prop)
		.pop()
	return decl === undefined ? undefined : decl.value
}

const OPEN_WEIGHT = 'var(--thematiq-tab-open-weight)'

/**
 * A font weight as a number, the strip's open-tab weight resolved.
 *
 * @param {string} weight The declared weight.
 * @return {number} The weight.
 */
function weight(weight) {
	return Number(
		weight === OPEN_WEIGHT
			? value('.thematiq-tabs', '--thematiq-tab-open-weight')
			: weight,
	)
}

describe('the tab strip holds still', () => {
	it('gives each tab its own label as data-label', () => {
		const button = TEMPLATE.slice(
			TEMPLATE.indexOf('<button type="button" role="tab"'),
			TEMPLATE.indexOf('</button>') + '</button>'.length,
		)
		expect(button).toContain('data-label="<?php p($thematiqTabLabel); ?>"')
		expect(button).toMatch(/><\?php p\(\$thematiqTabLabel\); \?><\/button>$/)
	})

	it('reserves the open weight in a hidden copy of the label under it', () => {
		const after = TAB + '::after'
		expect(value(after, 'content')).toBe('attr(data-label)')
		expect(value(after, 'height')).toBe('0')
		expect(value(after, 'overflow')).toBe('hidden')
		expect(value(after, 'visibility')).toBe('hidden')
		// One weight for the open tab and its reserved copy, heavier than a closed tab.
		const active = '#thematiq-tabs .thematiq-tabs__tab--active'
		expect(value(after, 'font-weight')).toBe(OPEN_WEIGHT)
		expect(value(active, 'font-weight')).toBe(OPEN_WEIGHT)
		expect(value(active, '--nldesign-component-button-font-weight')).toBe(
			OPEN_WEIGHT,
		)
		expect(weight(OPEN_WEIGHT)).toBeGreaterThan(
			weight(value(TAB, 'font-weight')),
		)
		// The closed weight is reserved too: in a variable font the heavier
		// label can be the narrower one, and a tab must not shrink as it opens.
		const before = TAB + '::before'
		expect(value(before, 'content')).toBe('attr(data-label)')
		expect(value(before, 'height')).toBe('0')
		expect(value(before, 'overflow')).toBe('hidden')
		expect(value(before, 'visibility')).toBe('hidden')
		expect(value(before, 'font-weight')).toBe(value(TAB, 'font-weight'))
		// Stacked with the label, so the widest of the three sets the tab's width.
		expect(value(TAB, 'flex-direction')).toBe('column')
		expect(value(TAB, 'align-items')).toBe('center')
	})

	// @spec openspec/specs/admin-settings/spec.md#scenario-the-tab-strip-wraps-and-holds-still
	it('changes nothing that sizes or places a tab when it is open, hovered or focused', () => {
		const states = declarations(
			(s) => s.startsWith(TAB) && /:hover|:focus|:active|--active/.test(s),
		)
		expect(states.length).toBeGreaterThan(0)
		const paintOnly = [
			'--nldesign-component-button-font-weight',
			'background-color',
			'border-bottom-color',
			'color',
			'font-weight',
			'outline',
			'outline-offset',
		]
		expect(states.filter((d) => !paintOnly.includes(d.prop))).toEqual([])
		const reserved = weight(value(TAB + '::after', 'font-weight'))
		states
			.filter((d) => d.prop.endsWith('font-weight'))
			.forEach((d) => expect(weight(d.value)).toBeLessThanOrEqual(reserved))
	})

	it('wraps instead of scrolling, rows flush under one rule', () => {
		expect(value('.thematiq-tabs', 'flex-wrap')).toBe('wrap')
		expect(value('.thematiq-tabs', 'gap')).toBe('0 4px')
		expect(value('.thematiq-tabs', 'border-bottom')).toBe(
			'1px solid var(--color-border)',
		)
		expect(value('.thematiq-tabs', 'overflow-x')).toBeUndefined()
		expect(value('.thematiq-tabs', 'overflow')).toBeUndefined()
	})
})
