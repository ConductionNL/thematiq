/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A set that draws a header border leaves `.header-end` one border shorter
 * than the 68px contacts and account triggers, so their hit area spilled past
 * the header. The triggers and their wrappers take the height of the header
 * end instead of a fixed 68px.
 *
 * @spec openspec/specs
 */
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(__dirname, '..', '..')
const css = fs
	.readFileSync(
		path.join(ROOT, 'css/systems/nldesign/element-overrides.css'),
		'utf8',
	)
	.replace(/\/\*[\s\S]*?\*\//g, '')

/** The declaration block of the first rule whose selector list holds `selector`. */
function blockFor(selector) {
	const rule = css
		.split('}')
		.map((chunk) => chunk.split('{'))
		.find(
			([sel, body]) =>
				body !== undefined && sel.includes(selector) && /height/.test(body),
		)
	return rule ? rule[1] : ''
}

describe('the contacts and account triggers in a bordered header', () => {
	it('size their wrappers to the header end', () => {
		expect(blockFor('#header #user-menu,')).toMatch(
			/height:\s*100%\s*!important/,
		)
	})

	it('size the triggers to their wrapper and drop the 68px minimum', () => {
		const body = blockFor('#header #user-menu > .header-menu__trigger')
		expect(body).toMatch(/height:\s*100%\s*!important/)
		expect(body).toMatch(/min-height:\s*0\s*!important/)
	})
})
