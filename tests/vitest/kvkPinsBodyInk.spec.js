/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * With the kvk set a pinned app that is not the open app reads in the set's
 * body ink (#343434), also its name span when top bar titles are on; the open
 * app keeps petrol (tests/vitest/kvkHeader.spec.js). The rule lives in the
 * kvk sheet only, so zuiddrecht and every other set draw their pins as before.
 *
 * @spec openspec/specs/kvk-token-set/spec.md#requirement-the-kvk-pinned-apps-read-in-the-body-ink
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const flat = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ')
const kvk = flat(read('css/token-overrides/kvk.css'))
const PIN =
	":root body:not(#x):not(#y) #header .thematiq-app-pins__pin[data-thematiq-pin]:not([aria-current='page'])"
const INK = 'color: var(--kvk-basis-color-default-color-default) !important;'

/**
 * The declarations of the rule whose selector list is exactly `selectors`.
 *
 * @param {string} selectors The selector list, flattened.
 * @return {string} The declarations.
 */
function rule(selectors) {
	const at = kvk.indexOf(selectors + ' {')
	expect(at, selectors).toBeGreaterThan(-1)
	return kvk.slice(at, kvk.indexOf('}', at))
}

describe('the kvk pinned apps read in the body ink', () => {
	it('draws every pin but the open one, and its name span, in the body ink token', () => {
		expect(rule(`${PIN}, ${PIN} > .thematiq-app-pins__name`)).toContain(INK)
	})

	it('the body ink token is #343434', () => {
		expect(read('css/tokens/kvk.css')).toMatch(
			/--kvk-basis-color-default-color-default: #343434;/,
		)
	})

	it('no shared sheet and no other set uses the kvk ink, so zuiddrecht draws its pins as before', () => {
		const users = []
		const walk = (dir) => {
			for (const entry of fs.readdirSync(path.join(ROOT, dir), {
				withFileTypes: true,
			})) {
				const rel = dir + '/' + entry.name
				if (entry.isDirectory()) {
					walk(rel)
				} else if (
					entry.name.endsWith('.css')
					&& read(rel).includes(
						'var(--kvk-basis-color-default-color-default)',
					)
				) {
					users.push(rel)
				}
			}
		}
		walk('css')
		expect(users).toEqual(['css/token-overrides/kvk.css'])
		expect(flat(read('css/token-overrides/zuiddrecht.css'))).not.toContain(
			".thematiq-app-pins__pin[data-thematiq-pin]:not([aria-current='page'])",
		)
	})
})
