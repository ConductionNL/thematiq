/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Board conduction/PqCustomer draws a person's initials as a pointy-top hex
 * (36 by 41, cobalt-100 with cobalt-600 ink, 12px / 700), not the circle
 * nextcloud-vue's record list draws.
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const root = postcss.parse(
	fs.readFileSync(
		path.resolve(__dirname, '../../css/token-overrides/conduction-new.css'),
		'utf8',
	),
)

const HEX = 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)'

const declsOf = (selectorPart) => {
	const out = {}
	root.walkRules((rule) => {
		if (rule.parent.type !== 'root') return
		const sel = rule.selector.replace(/\s+/g, ' ')
		if (sel !== selectorPart) return
		rule.walkDecls((d) => {
			out[d.prop] = d.value
		})
	})
	return out
}

const varOf = (name, inDark) => {
	let value = null
	root.walkDecls(name, (d) => {
		const inMedia = d.parent.parent && d.parent.parent.type === 'atrule'
		if (!inDark && d.parent.selector === ':root' && !inMedia) value = d.value
		if (inDark && inMedia) value = d.value
	})
	return value
}

describe('conduction-new board initials', () => {
	it('clips a record-list avatar in the board look to the 36 by 41 hex', () => {
		const d = declsOf(
			':root body .cn-look-board .cn-record-list__avatar:not(#x)',
		)
		expect(d['clip-path']).toBe(HEX)
		expect(d.width).toBe('36px')
		expect(d.height).toBe('41px')
		expect(d['border-radius']).toBe('0')
		expect(d['font-size']).toBe('12px')
		expect(d['font-weight']).toBe('700')
	})

	it('draws the small avatar as the 28 by 32 hex', () => {
		const d = declsOf(
			':root body .cn-look-board .cn-record-list__list--avatar-small .cn-record-list__avatar:not(#x)',
		)
		expect(d.width).toBe('28px')
		expect(d.height).toBe('32px')
	})

	it('colours an untoned avatar from the set tokens, light and dark', () => {
		const d = declsOf(
			":root body .cn-look-board .cn-record-list__avatar:not([class*='cn-status-badge--']):not(#x)",
		)
		expect(d.background).toBe('var(--conduction-new-board-initials-ground)')
		expect(d.color).toBe('var(--conduction-new-board-initials-ink)')
		expect(varOf('--conduction-new-board-initials-ground', false)).toBe(
			'var(--c-cobalt-100)',
		)
		expect(varOf('--conduction-new-board-initials-ink', false)).toBe(
			'var(--c-cobalt-600)',
		)
		expect(varOf('--conduction-new-board-initials-ground', true)).toBe(
			'var(--c-cobalt-700)',
		)
		expect(varOf('--conduction-new-board-initials-ink', true)).toBe(
			'var(--c-cobalt-100)',
		)
	})
})
