/**
 * SPDX-FileCopyrightText: 2027 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The space between the tiles of the apps menu is one token the base reads
 * (`--thematiq-app-menu-grid-gap`, 8px by default), so a set sets the token
 * and a change to the base rule reaches every set (thematiq#3742).
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(__dirname, '..', '..', 'css')
const read = (file) => readFileSync(join(root, file), 'utf8')

/**
 * The declarations of every rule whose selector ends on the given pattern.
 *
 * @param {string} css The stylesheet.
 * @param {RegExp} end What the selector ends on.
 * @return {Array<string>} The rule bodies.
 */
function bodies(css, end) {
	const found = []
	const rule = /([^{}]*?)\{([^{}]*)\}/g
	let match
	while ((match = rule.exec(css)) !== null) {
		if (end.test(match[1].trim())) {
			found.push(match[2])
		}
	}
	return found
}

const GRID = /\.app-menu__grid\[data-thematiq-app-menu\]\s*$/
const PANEL = /:root body:not\(#body-login\)$/

describe('the gap between the tiles of the apps menu', () => {
	it('is read from --thematiq-app-menu-grid-gap by the base, 8px by default', () => {
		expect(bodies(read('app-menu.css'), GRID).join('')).toContain(
			'gap: var(--thematiq-app-menu-grid-gap, 8px);',
		)
	})

	it('is set as the token by kvk and rijkshuisstijl', () => {
		for (const file of ['kvk.css', 'rijkshuisstijl.css']) {
			expect(
				bodies(read(join('token-overrides', file)), PANEL).join(''),
				file,
			).toContain('--thematiq-app-menu-grid-gap: 10px;')
		}
	})

	it('is not also declared as a bare gap by frankendesk, kvk and rijkshuisstijl', () => {
		for (const file of ['frankendesk.css', 'kvk.css', 'rijkshuisstijl.css']) {
			for (const body of bodies(read(join('token-overrides', file)), GRID)) {
				expect(body, file).not.toMatch(/(^|[;\s])gap\s*:/)
			}
		}
	})
})
