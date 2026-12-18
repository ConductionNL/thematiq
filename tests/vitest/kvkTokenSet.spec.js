/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * KVK, read from the files a page loads.
 *
 * The set maps KVK's upstream basis colours onto Nextcloud's roles in its
 * local overrides (docs/reference/token-set-notes/kvk.md). The mapping may
 * choose which upstream colour paints a role; it may not invent a colour.
 * The one exception is the listed board palette (--kvk-board-*): colours
 * board kvk/PtHome draws that the upstream basis does not publish. Boards
 * are canon, so those stay as drawn, under their own names, and nothing
 * else may add one.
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

const BOARD_PALETTE = {
	'--kvk-board-status-waiting-text': '#8a4b00',
	'--kvk-board-status-waiting-surface': '#fff3e0',
	'--kvk-board-status-done-text': '#1e6b34',
	'--kvk-board-status-done-surface': '#e7f4ea',
}
const BOARD_LINE = /^\s*--kvk-board-[\w-]+:\s*#[0-9a-f]{6};\s*$/gim

describe('the KVK set', () => {
	it('lists its board palette, and only the colours board kvk/PtHome draws', () => {
		const board = Object.fromEntries(
			[...overrides.matchAll(/--(kvk-board-[\w-]+):\s*(#[0-9a-f]{6});/gi)].map(
				(m) => ['--' + m[1], m[2].toLowerCase()],
			),
		)
		expect(board).toEqual(BOARD_PALETTE)
	})

	it('pins only colours KVK publishes upstream', () => {
		const pinned = [
			...overrides.replace(BOARD_LINE, '').matchAll(/#[0-9a-f]{6}\b/gi),
		].map((m) => m[0].toLowerCase())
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
