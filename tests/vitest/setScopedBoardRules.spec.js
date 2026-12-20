/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A set's board rules stay in its own files. La Frankendesk and the KVK set
 * draw their brand bar, tables, launchpad and sign-in page from
 * css/token-overrides/<set>.css, which only that set loads (TokenSetLayers
 * adds a set's own override file and no other). So every other set keeps
 * what it had as long as no shared stylesheet reads one of their tokens.
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 * @spec openspec/specs/kvk-token-set/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')

/**
 * Every stylesheet under css/, as paths relative to the repository root.
 *
 * @param {string} dir The directory to walk, relative to the root.
 * @return {string[]} The .css files.
 */
function sheets(dir) {
	return fs
		.readdirSync(path.join(ROOT, dir), { withFileTypes: true })
		.flatMap((entry) => {
			const rel = path.join(dir, entry.name)
			if (entry.isDirectory()) {
				return sheets(rel)
			}
			return entry.name.endsWith('.css') ? [rel] : []
		})
}

/**
 * The files outside a set's own that read one of its custom properties.
 *
 * @param {string} set The set id.
 * @return {string[]} The offending files.
 */
function readersOutside(set) {
	const own = [
		`css/tokens/${set}.css`,
		`css/tokens/dark/${set}.css`,
		`css/token-overrides/${set}.css`,
	]
	const token = new RegExp(`var\\(\\s*--${set}-`)
	return sheets('css').filter(
		(file) =>
			!own.includes(file)
			&& token.test(fs.readFileSync(path.join(ROOT, file), 'utf8')),
	)
}

describe('board rules stay in their own set', () => {
	it.each([['frankendesk'], ['kvk']])(
		'no shared stylesheet reads a --%s- token, so every other set keeps its look',
		(set) => {
			expect(
				fs.existsSync(path.join(ROOT, `css/token-overrides/${set}.css`)),
			).toBe(true)
			expect(readersOutside(set)).toEqual([])
		},
	)
})
