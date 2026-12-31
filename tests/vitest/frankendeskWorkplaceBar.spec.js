/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The workplace bar of the frankendesk set: the focus ring, the band, the
 * emblem in both dark scopes, the logo size and the caption, read from its
 * token-overrides sheet.
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const SHEET = path.resolve(__dirname, '../../css/token-overrides/frankendesk.css')
const source = fs.readFileSync(SHEET, 'utf8')
const css = source.replace(/\/\*[\s\S]*?\*\//g, '')
const flat = css.replace(/\s+/g, ' ')

/** The declaration block of the first rule whose selector contains the text. */
const rule = (selector) => {
	const start = flat.indexOf(selector)
	expect(start, selector).toBeGreaterThanOrEqual(0)
	return flat.slice(flat.indexOf('{', start) + 1, flat.indexOf('}', start))
}

describe('Requirement: The frankendesk workplace bar', () => {
	it('Scenario: The ring, focus-visible draws a 2px card ring and a 4px ring in the focus colour', () => {
		const block = rule(':focus-visible {')

		expect(block).toContain('0 0 0 2px var(--frankendesk-workplace-card), 0 0 0 4px var(--nldesign-focus-ring-color, #0a76f6)')
	})

	it('Scenario: The bar opens with the band, the header ::after draws the band from the top edge and the header is 68px', () => {
		const block = rule('#header::after {')

		expect(block).toMatch(/top: 0;/)
		expect(block).toContain('height: var(--frankendesk-workplace-band-height, 4px);')
		expect(block).toContain('background: var(--frankendesk-workplace-band);')
		expect(flat).toContain('--header-height: 68px;')
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-dark-bar-draws-the-white-emblem
	it('Scenario: The dark bar draws the white emblem, both dark scopes name frankendesk-emblem-white.svg', () => {
		const emblems = [...css.matchAll(/--frankendesk-workplace-emblem:\s*url\('([^']+)'\)/g)].map((match) => match[1])

		expect(emblems).toHaveLength(2)
		for (const url of emblems) {
			expect(url).toBe('../../img/logos/frankendesk-emblem-white.svg')
			expect(fs.existsSync(path.resolve(path.dirname(SHEET), url)), url).toBe(true)
		}
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-logo-is-the-emblem-alone
	it('Scenario: The logo is the emblem alone, the brand ::before is 41px by 36px and draws the emblem before the set logo', () => {
		const block = rule('#header a.thematiq-brand::before {')

		expect(block).toContain('width: 41px;')
		expect(block).toContain('height: 36px;')
		expect(block.indexOf('--frankendesk-workplace-emblem')).toBeLessThan(block.indexOf('--nldesign-emblem-url'))
	})

	it('Scenario: The caption is the theming name, the sheet never sets the caption to the slogan', () => {
		expect(css).not.toMatch(/--thematiq-brand-caption:\s*slogan/)
	})
})
