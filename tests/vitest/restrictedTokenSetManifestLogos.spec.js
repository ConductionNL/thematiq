/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Every logo a restricted brand set names in token-sets.json exists as a
 * self-contained SVG. The primary and background halves of "The manifest
 * matches the file" are checked in each set's own spec; this file checks the
 * third clause for the three sets that share the scenario.
 *
 * @spec openspec/specs/commonground-token-set/spec.md#scenario-the-manifest-matches-the-file
 * @spec openspec/specs/officeeu-token-set/spec.md#scenario-the-manifest-matches-the-file
 * @spec openspec/specs/proxyservices-token-set/spec.md#scenario-the-manifest-matches-the-file
 */

import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const SETS = JSON.parse(fs.readFileSync(path.join(ROOT, 'token-sets.json'), 'utf8'))

describe.each(['commonground', 'officeeu', 'proxyservices'])(
	'%s: the logos the manifest names',
	(id) => {
		const entry = SETS.find((e) => e.id === id)

		it('names a logo, a dark logo and a favicon', () => {
			expect(entry, id).toBeDefined()
			for (const key of ['logo', 'logo_dark', 'favicon']) {
				expect(entry.theming[key], id + ' ' + key).toMatch(
					/^img\/logos\/.+\.svg$/,
				)
			}
		})

		it.each(['logo', 'logo_dark', 'favicon'])(
			'ships its %s as a self-contained SVG',
			(key) => {
				const file = path.join(ROOT, entry.theming[key])
				expect(fs.existsSync(file), entry.theming[key]).toBe(true)
				const svg = fs.readFileSync(file, 'utf8')
				expect(svg.startsWith('<svg'), entry.theming[key]).toBe(true)
				// A logo is loaded as a background image: a <style> block or an
				// external reference does not apply there.
				expect(/<style|href=/.test(svg), entry.theming[key]).toBe(false)
			},
		)
	},
)
