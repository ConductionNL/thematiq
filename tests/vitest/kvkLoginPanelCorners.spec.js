/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The login panel's corners under the kvk set, read from the files the login
 * page loads: the set gives the panel's cards a radius of 0 and the Werkplek
 * block its own 8px, and the login sheet reads the feature radius first, then
 * the panel radius, then the container radius.
 *
 * @spec openspec/specs/workplace-layout/spec.md#scenario-kvks-panel
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

/** The radius expression of the first rule with this selector, whitespace folded. */
function radiusOf(css, selector) {
	const at = css.indexOf(`${selector} {`)
	expect(at, selector).toBeGreaterThan(-1)
	const block = css.slice(at, css.indexOf('}', at))
	const match = block.match(/border-radius:\s*([^;]+);/)
	expect(match, `${selector} has a border-radius`).not.toBeNull()
	return match[1].replace(/\s+/g, ' ').trim()
}

describe('the kvk login panel corners', () => {
	const overrides = read('css/token-overrides/kvk.css')
	const login = read('css/workplace-login.css')

	it('gives the panel cards a square corner and the Werkplek block its own 8px', () => {
		expect(overrides).toMatch(/--thematiq-login-aside-radius:\s*0;/)
		expect(overrides).toMatch(/--thematiq-login-feature-radius:\s*8px;/)
	})

	it('draws the figure cards from the panel radius, so they are square', () => {
		expect(radiusOf(login, '.thematiq-login-aside__figure')).toBe(
			'var( --thematiq-login-aside-radius, var(--border-radius-container, 8px) )',
		)
	})

	it('draws the Werkplek block from the feature radius first, then the panel radius, then the container radius', () => {
		const expression = radiusOf(login, '.thematiq-login-aside__feature')
		const order = [
			'--thematiq-login-feature-radius',
			'--thematiq-login-aside-radius',
			'--border-radius-container',
		].map((name) => expression.indexOf(name))
		expect(order.every((index) => index > -1)).toBe(true)
		expect([...order].sort((a, b) => a - b)).toEqual(order)
	})
})
