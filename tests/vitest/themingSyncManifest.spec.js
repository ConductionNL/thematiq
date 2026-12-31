/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The theming metadata of every set in token-sets.json: colours are hex strings,
 * logo and background paths stay inside their image directories and point at
 * files that ship with the app.
 *
 * @spec openspec/specs/theming-sync/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const sets = JSON.parse(fs.readFileSync(path.join(ROOT, 'token-sets.json'), 'utf8'))
const themed = sets.filter((set) => set.theming)
const HEX = /^#[0-9A-Fa-f]{6}$/

describe('Requirement: Theming metadata in the manifest', () => {
	it('Scenario: Token set with full theming metadata, rijkshuisstijl carries both colours and a logo', () => {
		const { theming } = sets.find((set) => set.id === 'rijkshuisstijl')

		expect(theming.primary_color).toBe('#154273')
		expect(theming.background_color).toBe('#F5F6F7')
		expect(theming.logo).toBe('img/logos/rijkshuisstijl.svg')
	})

	it('Scenario: Token set with logo and background theming, the paths stay in img/logos/ and img/backgrounds/ and the files exist', () => {
		const withImage = themed.filter((set) => set.theming.logo || set.theming.background)

		expect(withImage.length).toBeGreaterThan(0)
		for (const { id, theming } of withImage) {
			if (theming.logo) {
				expect(theming.logo, id).toMatch(/^img\/logos\/[^/]+$/)
				expect(fs.existsSync(path.join(ROOT, theming.logo)), `${id} logo`).toBe(true)
			}
			if (theming.background) {
				expect(theming.background, id).toMatch(/^img\/backgrounds\/[^/]+$/)
				expect(fs.existsSync(path.join(ROOT, theming.background)), `${id} background`).toBe(true)
			}
		}
	})

	it('Scenario: Dark logo path validated like the light logo, logo_dark has no traversal, stays in img/logos/ and exists', () => {
		const withDark = themed.filter((set) => set.theming.logo_dark)

		expect(withDark.length).toBeGreaterThan(0)
		for (const { id, theming } of withDark) {
			expect(theming.logo_dark, id).not.toContain('..')
			expect(theming.logo_dark, id).toMatch(/^img\/logos\/[^/]+$/)
			expect(fs.existsSync(path.join(ROOT, theming.logo_dark)), id).toBe(true)
		}
	})

	it('Scenario: Partial theming metadata accepted, a set may carry any subset of the fields and every colour it has is a hex string', () => {
		for (const { id, theming } of themed) {
			for (const key of ['primary_color', 'background_color']) {
				if (key in theming) {
					expect(theming[key], `${id}.${key}`).toMatch(HEX)
				}
			}
		}
		expect(themed.some((set) => !('background_color' in set.theming))).toBe(true)
	})
})
