/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * La Suite's layout: the shell paints the grey canvas and the app content
 * sits on it as one white card with the La Suite radius and no shadow.
 *
 * @spec openspec/specs/lasuite-stack/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const overrides = postcss.parse(read('css/systems/lasuite/element-overrides.css'))
const defaults = postcss.parse(read('css/systems/lasuite/defaults.css'))

/**
 * The declarations of the top-level rule with exactly these selectors.
 *
 * @param {string[]} selectors The rule's selectors, in order.
 * @return {Record<string, string>} Its declarations.
 */
function rule(selectors) {
	const out = {}
	overrides.walkRules((r) => {
		if (r.parent?.type !== 'root') {
			return
		}
		const own = r.selectors.map((s) => s.replace(/\s+/g, ' ').trim())
		if (JSON.stringify(own) !== JSON.stringify(selectors)) {
			return
		}
		r.walkDecls((d) => {
			out[d.prop] =
				d.value.replace(/\s+/g, ' ') + (d.important ? ' !important' : '')
		})
	})
	return out
}

/** The first light value La Suite's defaults give a custom property. */
function lightValue(prop) {
	let value
	defaults.walkDecls(prop, (d) => {
		if (value === undefined && d.parent.selector === ':root') {
			value = d.value
		}
	})
	return value
}

const CARD = ['#app-content', '.app-content', '#app-content-vue']

describe('La Suite: a grey canvas under one white card', () => {
	it('paints the shell with the tertiary surface, gray-025 in light mode', () => {
		const shell = rule(['#content-vue', '#content-vue.content'])
		expect(shell['background-color']).toBe(
			'var( --lasuite--contextuals--background--surface--tertiary, var(--lasuite-color-gray-025) ) !important',
		)
		expect(
			lightValue('--lasuite--contextuals--background--surface--tertiary'),
		).toBe('var(--lasuite--globals--colors--gray-025)')
	})

	it('draws the app content as a white card with the La Suite radius and no shadow', () => {
		const card = rule(CARD)
		expect(card.background).toBe(
			'var( --lasuite--contextuals--background--surface--primary, var(--lasuite-color-gray-000) ) !important',
		)
		expect(card['border-radius']).toBe('var(--lasuite-border-radius) !important')
		expect(
			lightValue('--lasuite--contextuals--background--surface--primary'),
		).toBe('var(--lasuite--globals--colors--gray-000)')
		// No rule in the sheet gives the card itself a shadow.
		const shadows = []
		overrides.walkDecls('box-shadow', (d) => {
			const sels = d.parent.selectors ?? []
			if (
				sels.some((s) => CARD.includes(s.trim()))
				&& !/^none/.test(d.value)
			) {
				shadows.push(d.parent.selector)
			}
		})
		expect(shadows).toEqual([])
	})
})
