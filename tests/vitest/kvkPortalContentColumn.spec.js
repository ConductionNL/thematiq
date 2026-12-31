/**
 * The kvk set's portal starts its logo, title and task tiles at x 114 on a
 * 1440px screen: a 1212px content column, from the page's 1260px with 24px
 * gutters and from the header's 1212px with none.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-sets/spec.md#scenario-the-portal-s-content-column
 */

import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const kvk = fs.readFileSync(path.join(ROOT, 'css/tokens/kvk.css'), 'utf8')

/** The px number a website token is set to in the kvk set's file. */
function px(token) {
	const found = kvk.match(new RegExp('--nldesign-website-' + token + ':\\s*(\\d+)px;'))
	expect(found, token).not.toBeNull()
	return Number(found[1])
}

/** Where a centred box of `width` starts on a screen `screen` wide. */
const startsAt = (screen, width) => (screen - width) / 2

describe('kvk: the portal content column', () => {
	it('starts the page content at x 114 on a 1440px screen', () => {
		const page = px('page-max-width')
		const gutter = px('page-gutter')

		expect(page - 2 * gutter).toBe(1212)
		expect(startsAt(1440, page) + gutter).toBe(114)
	})

	it('starts the header at the same x, with no gutter of its own', () => {
		expect(px('header-max-width')).toBe(1212)
		expect(px('header-gutter')).toBe(0)
		expect(startsAt(1440, px('header-max-width'))).toBe(114)
	})

	it('draws the hero band as wide as the page, so its content shares the column', () => {
		expect(px('band-max-width')).toBe(px('page-max-width'))
	})
})
