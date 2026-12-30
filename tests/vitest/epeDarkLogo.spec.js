/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The generated dark variant of the Epe set swaps in the light-ink logo, in the
 * system preference scope and in the explicit dark scope, and the manifest names
 * the same file, which ships. The url in the dark sheet is relative to
 * css/tokens/, so the served path is the absolute one CssInjectionService
 * restates (thematiq#1021, tested in CssInjectionServiceTest).
 *
 * @spec openspec/specs/dark-mode/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const sheet = path.join(ROOT, 'css/tokens/dark/epe.css')
const css = fs.readFileSync(sheet, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const epe = JSON.parse(fs.readFileSync(path.join(ROOT, 'token-sets.json'), 'utf8')).find((set) => set.id === 'epe')

describe('Requirement: Dark variants swap the logo', () => {
	it('Scenario: A user in dark mode sees the Epe logo in light ink, both dark scopes set --nldesign-logo-url to epe-dark.svg and the file ships', () => {
		const urls = [...css.matchAll(/--nldesign-logo-url:\s*url\('([^']+)'\)/g)].map((match) => match[1])

		expect(urls).toHaveLength(2)
		for (const url of urls) {
			expect(url).toBe('../../img/logos/epe-dark.svg')
		}
		expect(epe.theming.logo_dark).toBe('img/logos/epe-dark.svg')
		expect(fs.readFileSync(path.join(ROOT, epe.theming.logo_dark), 'utf8')).toContain('<svg')
	})
})
