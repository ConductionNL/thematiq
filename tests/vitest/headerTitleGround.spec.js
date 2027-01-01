// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>

/**
 * kvk and zuiddrecht each sized the greeting on the page ground in their own
 * token-overrides file, with the same selector. That is one shared rule now,
 * behind `--thematiq-header-title-ground: 1` (size from
 * `--thematiq-header-title-size`, 32px by default) and
 * `--thematiq-header-title-tight: 1` in css/component-scopes.css. A set that
 * does not turn a flag on gets nothing from it.
 */
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(__dirname, '..', '..')
const overrides = join(root, 'css', 'token-overrides')
const sets = readdirSync(overrides).filter((file) => file.endsWith('.css'))
const read = (file) => readFileSync(join(overrides, file), 'utf8')
const flagged = (flag) =>
	sets.filter((file) => new RegExp(`${flag}:\\s*1;`).test(read(file)))

describe('the ground greeting size is shared', () => {
	it('only kvk and zuiddrecht turn the size flag on', () => {
		expect(flagged('--thematiq-header-title-ground')).toEqual([
			'kvk.css',
			'zuiddrecht.css',
		])
	})

	it('only zuiddrecht pulls the letters in', () => {
		expect(flagged('--thematiq-header-title-tight')).toEqual(['zuiddrecht.css'])
	})

	it('kvk gives its own size, and zuiddrecht keeps the 32px default', () => {
		expect(read('kvk.css')).toMatch(/--thematiq-header-title-size:\s*40px;/)
		expect(read('zuiddrecht.css')).not.toMatch(/--thematiq-header-title-size:/)
	})
})
