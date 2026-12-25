/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Mijn KVK (board kvk/PtHome): the own area's case tiles and task rows that
 * portaliq draws from the `--thematiq-website-account-*` properties. Each
 * property is followed through the public bridge to the kvk set's
 * `--nldesign-website-account-*` value and on to its literal, so a broken
 * link anywhere in the chain fails here.
 *
 * @spec openspec/specs/kvk-token-set/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const declarations = (css) => {
	const out = {}
	for (const m of css.matchAll(/(--[\w-]+):\s*([^;{}]+);/g)) {
		out[m[1]] = m[2].replace(/\s+/g, ' ').trim()
	}
	return out
}

const bridge = declarations(read('css/public-bridge.css'))
const kvk = declarations(read('css/tokens/kvk.css'))

/** Resolve every var() in a value, the bridge first, then the kvk set. */
const resolve = (value, depth = 0) => {
	expect(depth).toBeLessThan(10)
	return value.replace(
		/var\((--[\w-]+)(?:,\s*([^()]*))?\)/g,
		(whole, name, fallback) => {
			const next = kvk[name] ?? bridge[name] ?? fallback
			expect(next, `${name} is not set`).toBeDefined()
			return resolve(next, depth + 1)
		},
	)
}

const account = (part) => {
	const name = `--thematiq-website-account-${part}`
	expect(bridge[name], `${name} is not in the bridge`).toBe(
		`var(--nldesign-website-account-${part})`,
	)
	return resolve(bridge[name])
}

describe('kvk Mijn KVK own area', () => {
	it("stands Fenna's case tiles 20px apart, at least 196px high with padding 20, a done step in #1e6b34 and her turn in #aa418c", () => {
		expect(account('case-tiles-gap')).toBe('20px')
		expect(account('case-tile-min-height')).toBe('196px')
		expect(account('case-tile-padding')).toBe('20px')
		expect(account('case-segment-done-color')).toBe('#1e6b34')
		expect(account('case-segment-turn-color')).toBe('#aa418c')
	})

	it("draws Fenna's first task with a 24px 'Wacht op jou' badge at 13px 500 in #8a4b00 on #fff3e0, and a 44px plain button with a 2px edge", () => {
		// 4px above and below a 16px line: a 24px badge.
		const [block] = account('task-badge-padding').split(' ')
		const height =
			2 * parseFloat(block) + parseFloat(account('task-badge-line-height'))
		expect(height).toBe(24)
		expect(account('task-badge-font-size')).toBe('13px')
		expect(account('task-badge-font-weight')).toBe('500')
		expect(account('task-badge-warning-color')).toBe('#8a4b00')
		expect(account('task-badge-warning-background')).toBe('#fff3e0')

		expect(account('task-button-min-height')).toBe('44px')
		expect(account('button-border-width')).toBe('2px')
		// The plain face is the one without an underline.
		expect(account('button-plain')).toBe('on')
	})
})
