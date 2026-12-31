/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The shipped set `epe` is restricted and ships the licence text of its
 * package, so an administrator cannot apply Gemeente Epe's house style
 * without being told whose it is.
 *
 * @spec openspec/specs/token-set-licences/spec.md#scenario-epe-ships-its-licence-text
 */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '..', '..')
const manifest = JSON.parse(readFileSync(join(ROOT, 'token-sets.json'), 'utf8'))
const sets = Array.isArray(manifest) ? manifest : manifest.sets
const epe = sets.find((s) => s.id === 'epe')

describe('the licence of the shipped set epe', () => {
	it('is restricted, names its package and version, and its holder is Gemeente Epe', () => {
		expect(epe).toBeDefined()
		expect(epe.licence.restricted).toBe(true)
		expect(epe.licence.package).toBe(
			'@nl-design-system-unstable/epe-design-tokens',
		)
		expect(epe.licence.holder).toBe('Gemeente Epe')
		expect(epe.licence.version).toMatch(/^\d+\.\d+\.\d+$/)
	})

	it('records the version the set was converted from, as the sync writes it', () => {
		expect(epe.licence.version).toBe(epe.upstreamVersion)
	})

	it('ships css/tokens/epe.LICENSE.md with the text of that package', () => {
		const text = readFileSync(join(ROOT, 'css/tokens/epe.LICENSE.md'), 'utf8')
		expect(text).toContain('Gemeente Epe')
		expect(text).toMatch(/huisstijl/i)
		expect(text.trim().length).toBeGreaterThan(200)
	})
})
