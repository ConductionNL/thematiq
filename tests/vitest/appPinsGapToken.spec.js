/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The space between pinned apps is one token the base reads
 * (`--thematiq-pin-gap`, 8px by default), so a set or a header layer sets the
 * token and a change to the base rule reaches every set (thematiq#3742).
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(__dirname, '..', '..', 'css')
const read = (file) => readFileSync(join(root, file), 'utf8')

/**
 * The declarations of every rule whose selector ends on the pins bar itself.
 *
 * @param {string} css The stylesheet.
 * @return {Array<string>} The rule bodies.
 */
function pinsBarBodies(css) {
	const bodies = []
	const rule = /([^{}]*?)\{([^{}]*)\}/g
	let match
	while ((match = rule.exec(css)) !== null) {
		if (/\.thematiq-app-pins\s*$/.test(match[1].trim())) {
			bodies.push(match[2])
		}
	}
	return bodies
}

describe('the gap between pinned apps', () => {
	it('is read from --thematiq-pin-gap by the base, 8px by default', () => {
		expect(read('app-menu.css')).toContain('gap: var(--thematiq-pin-gap, 8px);')
	})

	it('is set as the token by the hairline header and by kvk and zuidwaard', () => {
		expect(pinsBarBodies(read('header-hairline.css')).join('')).toContain(
			'--thematiq-pin-gap: 4px;',
		)
		expect(pinsBarBodies(read('token-overrides/kvk.css')).join('')).toContain(
			'--thematiq-pin-gap: 6px;',
		)
		expect(
			pinsBarBodies(read('token-overrides/zuidwaard.css')).join(''),
		).toContain('--thematiq-pin-gap: 6px;')
	})

	it('is set as the token by conduction-new, officeeu and rijkshuisstijl', () => {
		const sets = {
			'conduction-new.css': '2px',
			'officeeu.css': '8px',
			'rijkshuisstijl.css': '2px',
		}
		for (const [file, gap] of Object.entries(sets)) {
			expect(
				pinsBarBodies(read(join('token-overrides', file))).join(''),
				file,
			).toContain(`--thematiq-pin-gap: ${gap};`)
		}
	})

	it('is not also declared as a bare gap by the sets that use the token', () => {
		// rijkshuisstijl keeps a bare gap in its 7e rule, which outranks the workplace header's row-gap.
		const files = [
			'kvk.css',
			'zuidwaard.css',
			'conduction-new.css',
			'officeeu.css',
		]
		for (const file of files) {
			for (const body of pinsBarBodies(read(join('token-overrides', file)))) {
				expect(body, file).not.toMatch(/(^|[;\s])gap\s*:/)
			}
		}
	})
})
