/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Baarn set's manifest entry and radius tokens, read from the shipped files.
 *
 * @spec openspec/specs/baarn-token-set/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const ENTRY = JSON.parse(read('token-sets.json')).find((e) => e.id === 'baarn')

/**
 * Custom properties of the one top-level `:root` rule.
 *
 * @param {string} css The stylesheet.
 * @return {Record<string, string>} Property to raw value.
 */
function rootTokens(css) {
	const tokens = {}
	postcss.parse(css).walkRules((rule) => {
		if (rule.parent.type === 'root' && rule.selector.trim() === ':root') {
			rule.walkDecls(/^--/, (d) => {
				tokens[d.prop] = d.value.trim()
			})
		}
	})
	return tokens
}

const LIGHT = rootTokens(read('css/tokens/baarn.css'))

describe('baarn: the manifest entry and the file agree', () => {
	// Scenario: The manifest matches the file
	it('names the primary colour the file declares as --nldesign-color-primary', () => {
		expect(ENTRY.theming.primary_color.toLowerCase()).toBe(LIGHT['--nldesign-color-primary'].toLowerCase())
	})

	it('names the workspace colour the file declares as the content surface token', () => {
		expect(ENTRY.theming.background_color.toLowerCase())
			.toBe(LIGHT['--nldesign-component-content-surface-background-color'].toLowerCase())
	})

	it('sits on the nldesign design system with the name Gemeente Baarn and ships no logo', () => {
		expect(ENTRY.name).toBe('Gemeente Baarn')
		expect(ENTRY.design_system).toBe('nldesign')
		expect(Object.keys(ENTRY).filter((k) => /logo/i.test(k))).toEqual([])
	})
})

describe('baarn: every corner is square except the pill', () => {
	// Scenario: Controls, cards and containers are square
	it.each([
		'--nldesign-border-radius',
		'--nldesign-border-radius-small',
		'--nldesign-border-radius-large',
		'--nldesign-border-radius-rounded',
		'--nldesign-website-border-radius',
		'--nldesign-website-border-radius-large',
	])('declares %s as 0px', (prop) => {
		expect(LIGHT[prop]).toBe('0px')
	})

	it('keeps the pill radius at 100px', () => {
		expect(LIGHT['--nldesign-border-radius-pill']).toBe('100px')
	})

	it('redeclares no radius token in the generated dark file', () => {
		const dark = read('css/tokens/dark/baarn.css')
		const radii = []
		postcss.parse(dark).walkDecls(/^--nldesign-(website-)?border-radius/, (d) => radii.push(d.prop))
		expect(radii).toEqual([])
	})
})

describe('baarn: the declared layout', () => {
	// Scenario: Baarn resolves its layout (the entry the resolver starts from)
	it('declares the light workplace with stripe, soft entry, 264px navigation, workplace header and wordmark logo', () => {
		expect(ENTRY.layout).toMatchObject({
			workplace_layout: 'light',
			brand_stripe: true,
			navigation_active_style: 'soft',
			navigation_width: 264,
			header_style: 'workplace',
			workplace_bar_logo: 'wordmark',
		})
	})
})

describe('baarn: the licence', () => {
	// Scenario: The licence gate lists Baarn (the entry the gate lists from)
	it('is restricted and held by Gemeente Baarn', () => {
		expect(ENTRY.licence.restricted).toBe(true)
		expect(ENTRY.licence.holder).toBe('Gemeente Baarn')
	})
})
