/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * How the nightly sync turns an organisation's upstream JSON tokens into a
 * token CSS file and a manifest entry, and how a shipped set that defines only
 * some tokens leaves the rest to the defaults.
 *
 * @spec openspec/specs/extended-token-sets/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { flattenTokens, generateOrgCSS, mergeManifest } from '../../scripts/generate-tokens.mjs'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

describe('Requirement: Auto-Generated Token CSS Files', () => {
	it('Scenario: Token naming conversion, a primary colour becomes --nldesign-color-primary', () => {
		const json = { groningen: { color: { primary: { value: '#2e7d32' } } } }

		const tokens = flattenTokens(json)
		const css = generateOrgCSS('groningen', 'Gemeente Groningen', tokens, ['groningen'])

		expect(tokens).toEqual([{ path: 'groningen-color-primary', value: '#2e7d32' }])
		expect(css).toContain('--nldesign-color-primary: #2e7d32;')
	})

	it('Scenario: Token generation from JSON, the output is a :root rule of --nldesign-* variables', () => {
		const json = { groningen: { color: { primary: { value: '#2e7d32' }, accent: { $value: '#ff0000' } } } }

		const css = generateOrgCSS('groningen', 'Gemeente Groningen', flattenTokens(json), ['groningen'])

		expect(css).toContain(':root {')
		expect(css).toContain('--nldesign-color-primary: #2e7d32;')
		expect(css).toContain('--nldesign-color-accent: #ff0000;')
	})

	it('Scenario: Token generation from JSON, references, empty values and metadata are left out', () => {
		const json = {
			$schema: 'ignored',
			comment: 'ignored',
			org: {
				color: {
					primary: { value: '#112233' },
					alias: { value: '{org.color.primary}' },
					blank: { value: '  ' },
				},
			},
		}

		expect(flattenTokens(json)).toEqual([{ path: 'org-color-primary', value: '#112233' }])
	})

	it('Scenario: Organization-specific palette preservation, the palette keeps its own prefix beside the --nldesign-* name', () => {
		const json = { haarlem: { color: { oceaan: { 10: { value: '#E8EEF5' } }, primary: { value: '#1457a3' } } } }

		const css = generateOrgCSS('haarlem', 'Gemeente Haarlem', flattenTokens(json), ['haarlem'])

		expect(css).toContain('--haarlem-color-oceaan-10: #E8EEF5;')
		expect(css).toContain('--nldesign-color-oceaan-10: #E8EEF5;')
		expect(css).toContain('--nldesign-color-primary: #1457a3;')
	})

	it('Scenario: Organization-specific palette preservation, the shipped haarlem set carries both forms', () => {
		const css = read('css/tokens/haarlem.css')

		expect(css).toContain('--haarlem-color-oceaan-10: #E8EEF5;')
		expect(css).toMatch(/--nldesign-color-primary:\s*#1457a3;/)
	})
})

describe('Requirement: Token Set Manifest', () => {
	it('Scenario: Manifest is auto-updated, a new organisation is appended with its name and description', () => {
		const existing = [{ id: 'utrecht', name: 'Gemeente Utrecht', description: 'Utrecht' }]
		const regenerated = [
			{ id: 'utrecht', name: 'Utrecht', description: 'Regenerated' },
			{ id: 'leiden', name: 'Gemeente Leiden', description: 'Gemeente Leiden design tokens' },
		]

		const merged = mergeManifest(existing, regenerated)

		expect(merged.map((entry) => entry.id)).toEqual(['utrecht', 'leiden'])
		expect(merged[0].name).toBe('Gemeente Utrecht')
		expect(merged[1]).toEqual({ id: 'leiden', name: 'Gemeente Leiden', description: 'Gemeente Leiden design tokens' })
	})

	it('Scenario: Admin views token set dropdown, every shipped CSS file has a manifest entry with a name and a description', () => {
		const manifest = JSON.parse(read('token-sets.json'))
		const ids = new Map((Array.isArray(manifest) ? manifest : manifest.tokenSets ?? []).map((entry) => [entry.id, entry]))

		for (const set of ['groningen', 'haarlem', 'utrecht']) {
			expect(fs.existsSync(path.join(ROOT, 'css/tokens', `${set}.css`))).toBe(true)
			expect(ids.get(set)?.name, `${set} name`).toBeTruthy()
			expect(ids.get(set)?.description, `${set} description`).toBeTruthy()
		}
	})
})
