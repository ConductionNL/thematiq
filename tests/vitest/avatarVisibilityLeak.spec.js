/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * No stylesheet forces `visibility: visible` on what sits inside an avatar.
 *
 * A visible child overrides a hidden parent, so such a rule shows the avatar
 * picture of every closed menu and hidden avatar plate on the page, floating
 * where its hidden container would be.
 */
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const ROOT = join(__dirname, '..', '..', 'css')

/**
 * Every stylesheet under css/, the admin playground excepted.
 *
 * @param {string} dir Directory to walk.
 * @return {string[]} Paths.
 */
function sheets(dir) {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name)
		if (statSync(path).isDirectory()) {
			return sheets(path)
		}
		return name.endsWith('.css') && name !== 'playground.css' ? [path] : []
	})
}

describe('avatar visibility', () => {
	it('no rule makes the inside of an avatar visible', () => {
		const offenders = []
		for (const file of sheets(ROOT)) {
			postcss.parse(readFileSync(file, 'utf8')).walkRules((rule) => {
				if (
					!/avatar[^,{]*\s+\*|avatar[^,{]*\s*>\s*\*|avatar[^,{]*\s+img/i.test(
						rule.selector,
					)
				) {
					return
				}
				rule.walkDecls('visibility', (decl) => {
					if (/visible/.test(decl.value)) {
						offenders.push(
							`${file.slice(ROOT.length + 1)}: ${rule.selector.replace(/\s+/g, ' ').slice(0, 80)}`,
						)
					}
				})
			})
		}
		expect(offenders).toEqual([])
	})
})
