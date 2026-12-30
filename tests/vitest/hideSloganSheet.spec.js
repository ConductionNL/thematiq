/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * What css/hide-slogan.css does once it is loaded: it removes the guest footer
 * that holds the Nextcloud slogan, and nothing else, so it needs no token set.
 *
 * @spec openspec/specs/hide-slogan/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const css = fs.readFileSync(path.resolve(__dirname, '../../css/hide-slogan.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

describe('Requirement: Government Branding Compliance', () => {
	it('Scenario: Rijkshuisstijl login page compliance, the guest footer is hidden on the login page', () => {
		expect(css).toMatch(/#body-login footer\.guest-box/)
		expect(css).toMatch(/display:\s*none\s*!important/)
		expect(css).toMatch(/visibility:\s*hidden\s*!important/)
	})

	it('Scenario: Feature works with all token sets, the sheet names no token and no token set', () => {
		expect(css).not.toMatch(/--nldesign-|--[a-z]+-color/)
		expect(css).not.toMatch(/rijkshuisstijl|amsterdam|utrecht/i)
		expect(css.match(/\{/g)).toHaveLength(1)
	})
})
