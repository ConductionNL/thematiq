/**
 * The button size contract of the nldesign design system
 * (css/systems/nldesign/theme.css): a button follows its own size prop, an
 * icon-only button is a square, and a touch screen keeps a 44px hit area.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const raw = readFileSync(
	resolve(__dirname, '../../css/systems/nldesign/theme.css'),
	'utf8',
)
const css = raw
	.replace(/\/\*[\s\S]*?\*\//g, '')
	.replace(/\s+/g, ' ')
	.replace(/\( /g, '(')
	.replace(/ \)/g, ')')

/** The declaration block of the first rule whose selector list starts with this text. */
function block(selectorStart) {
	const at = css.indexOf(selectorStart)
	expect(at, selectorStart).toBeGreaterThan(-1)
	return css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at))
}

describe('button size contract', () => {
	it('pads buttons inline only, so the height is the size prop (34px normal, 48px large)', () => {
		const rule = block('.button-vue:not(.action-button):not(.cn-look-board *),')
		expect(rule).toContain('padding-block: 0')
		expect(rule).toContain(
			'padding-inline: var(--thematiq-button-padding-inline, 16px)',
		)
		expect(rule).not.toMatch(/padding:\s*8px 16px/)
		expect(rule).toContain('min-width: max-content')
		expect(rule).toContain('white-space: nowrap')
	})

	it('keeps an icon-only button a square of its size, with or without the class', () => {
		const rule = block('.button-vue--icon-only:not(.cn-look-board *),')
		expect(rule).toContain('padding: 0')
		expect(rule).toContain('min-width: var(--button-size')
		expect(css).toContain(
			'.button-vue:not(:has(.button-vue__text:not(:empty))):not(.action-button):not(.cn-look-board *)',
		)
	})

	it('keeps a 44px hit area on a touch screen for every size but large', () => {
		const at = css.indexOf('@media (pointer: coarse)')
		expect(at).toBeGreaterThan(-1)
		const media = css.slice(at, css.indexOf('\n}\n', at))
		expect(media).toContain('min-height: 44px')
		expect(media).toContain('min-width: 44px')
		expect(media).toContain(':not(.button-vue--size-large)')
	})

	it('stays out of a nextcloud-vue page drawn in the board look', () => {
		expect(raw).toContain(':not(.cn-look-board *)')
	})
})
