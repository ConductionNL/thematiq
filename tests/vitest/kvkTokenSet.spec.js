/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * KVK, read from the files a page loads.
 *
 * The set maps KVK's upstream basis colours onto Nextcloud's roles in its
 * local overrides (docs/reference/token-set-notes/kvk.md). The mapping may
 * choose which upstream colour paints a role; it may not invent a colour.
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const set = read('css/tokens/kvk.css')
const overrides = set.slice(set.indexOf('5. Local overrides'))
const upstream = new Set(
	[...set.matchAll(/--kvk-basis-[\w-]+:\s*(#[0-9a-f]{6})\b/gi)].map((m) =>
		m[1].toLowerCase(),
	),
)

describe('the KVK set', () => {
	it('pins only colours KVK publishes upstream', () => {
		const pinned = [...overrides.matchAll(/#[0-9a-f]{6}\b/gi)].map((m) =>
			m[0].toLowerCase(),
		)
		expect(pinned.length).toBeGreaterThan(10)
		expect(pinned.filter((colour) => !upstream.has(colour))).toEqual([])
	})

	it('draws a white top bar with petrol text, petrol as the primary and magenta as the action', () => {
		expect(overrides).toMatch(/--nldesign-color-header-background: #ffffff;/)
		expect(overrides).toMatch(/--nldesign-component-header-color: #00526e;/)
		expect(overrides).toMatch(/--nldesign-color-primary: #00526e;/)
		expect(overrides).toMatch(/--nldesign-color-action: #aa418c;/)
	})

	it('draws the magenta-to-orange band along the top edge of the bar', () => {
		expect(overrides).toMatch(
			/--nldesign-brand-stripe-image: linear-gradient\(90deg, #aa418c, #ff9300\);/,
		)
		const entry = JSON.parse(read('token-sets.json')).find(
			(candidate) => candidate.id === 'kvk',
		)
		expect(entry.layout).toMatchObject({
			brand_stripe: true,
			brand_stripe_edge: 'top',
		})
	})

	it('has notes on its reference page', () => {
		expect(read('docs/reference/token-sets/kvk.md')).toContain(
			"## How KVK's colours map onto Nextcloud",
		)
	})
})

describe('the workplace bar', () => {
	it("draws the app name in the set's header colour when it names one", () => {
		expect(read('css/header-workplace.css')).toMatch(
			/\.app-menu__current-app-name \{[^}]*color: var\(--nldesign-component-header-color, var\(--color-main-text\)\) !important;/,
		)
	})
})
