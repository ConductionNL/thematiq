/**
 * SPDX-FileCopyrightText: 2027 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The drawn icon of an apps menu tile is one token the base reads
 * (`--thematiq-app-menu-glyph-size`, 22px by default), so a set sets the token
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

const GLYPH = /\.app-item__circle::before\s*$/
const PANEL = /:root body:not\(#body-login\)$/
const SIZES = {
	'frankendesk.css': '26px',
	'kvk.css': '28px',
	'rijkshuisstijl.css': '28px',
}

describe('the icon size of the apps menu tiles', () => {
	it('is read from --thematiq-app-menu-glyph-size by the base, 22px by default', () => {
		const body = bodies(read('app-menu.css'), GLYPH).join('')
		expect(body).toContain('width: var(--thematiq-app-menu-glyph-size, 22px);')
		expect(body).toContain('height: var(--thematiq-app-menu-glyph-size, 22px);')
	})

	it('is set as the token by frankendesk, kvk and rijkshuisstijl', () => {
		for (const [file, size] of Object.entries(SIZES)) {
			expect(
				bodies(read(join('token-overrides', file)), PANEL).join(''),
				file,
			).toContain(`--thematiq-app-menu-glyph-size: ${size};`)
		}
	})

	it('is not also sized by a rule of the set on the drawn icon', () => {
		for (const file of Object.keys(SIZES)) {
			expect(bodies(read(join('token-overrides', file)), GLYPH), file).toEqual(
				[],
			)
		}
	})
})
