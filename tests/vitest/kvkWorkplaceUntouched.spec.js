/**
 * The kvk set names the website tokens of its portal boards, and a workplace
 * page does not change: no stylesheet an instance page loads reads a website
 * token, and inside the set's own file a website token only feeds another
 * portal-only token.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-sets/spec.md#the-workplace-is-untouched
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const WEBSITE_READ = /var\(\s*--nldesign-website-/

/** Every stylesheet under css/, relative to the app root. */
function stylesheets(dir = 'css') {
	return fs
		.readdirSync(path.join(ROOT, dir), { withFileTypes: true })
		.flatMap((entry) => {
			const rel = dir + '/' + entry.name
			if (entry.isDirectory()) {
				return stylesheets(rel)
			}
			return rel.endsWith('.css') ? [rel] : []
		})
}

describe('kvk: the workplace is untouched by the website tokens', () => {
	it('names website tokens, so the check below is not vacuous', () => {
		const named = read('css/tokens/kvk.css').match(
			/--nldesign-website-[a-z0-9-]+\s*:/g,
		)
		expect(named.length).toBeGreaterThan(20)
	})

	it('reads none of the website tokens it names in any stylesheet an instance page loads', () => {
		const named = new Set(
			read('css/tokens/kvk.css').match(
				/--nldesign-website-[a-z0-9-]+(?=\s*:)/g,
			),
		)
		const readers = []
		for (const rel of stylesheets()) {
			if (rel.startsWith('css/tokens/') || rel === 'css/public-bridge.css') {
				continue
			}
			for (const [, name] of read(rel).matchAll(
				/var\(\s*(--nldesign-website-[a-z0-9-]+)/g,
			)) {
				if (named.has(name)) {
					readers.push(rel + ' ' + name)
				}
			}
		}
		expect(readers).toEqual([])
		// The control: the portal bridge does read them.
		const bridge = read('css/public-bridge.css')
		expect([...named].some((name) => bridge.includes('var(' + name))).toBe(true)
	})

	it('feeds a website token in its own file only into another portal-only token', () => {
		const feeds = []
		postcss.parse(read('css/tokens/kvk.css')).walkDecls((decl) => {
			if (WEBSITE_READ.test(decl.value)) {
				feeds.push(decl.prop)
			}
		})
		expect(feeds.length).toBeGreaterThan(0)
		for (const prop of feeds) {
			expect(prop, prop + ' reads a website token').toMatch(
				/^--(nldesign-website|conduction)-/,
			)
		}
		// And no instance stylesheet reads the --conduction-* portal roles fed that way.
		const portalRoles = feeds.filter((p) => p.startsWith('--conduction-'))
		for (const role of portalRoles) {
			const readers = stylesheets().filter(
				(rel) =>
					!rel.startsWith('css/tokens/')
					&& rel !== 'css/public-bridge.css'
					&& read(rel).includes('var(' + role),
			)
			expect(readers, role).toEqual([])
		}
	})
})
