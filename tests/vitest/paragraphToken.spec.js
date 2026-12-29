/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Outside the nextcloud-vue board look the paragraph token is forced on
 * paragraphs; inside it the token is only a default with no specificity, so a
 * component's own 13px note or 14px subtitle wins.
 *
 * @spec openspec/specs/paragraph-token/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const THEME = path.resolve(__dirname, '../../css/systems/nldesign/theme.css')
const root = postcss.parse(fs.readFileSync(THEME, 'utf8'))
const SIZE = '--nldesign-component-paragraph-font-size'

/**
 * The font-size declaration of the paragraph rule whose selector satisfies a test.
 *
 * @param {(selector: string) => boolean} matches Selector test.
 * @return {{selector: string, value: string, important: boolean}|null} The declaration.
 */
function paragraphSize(matches) {
	let found = null
	root.walkRules((rule) => {
		const selector = rule.selector.replace(/\s+/g, ' ')
		if (!matches(selector)) {
			return
		}
		rule.walkDecls('font-size', (decl) => {
			if (decl.value.includes(SIZE)) {
				found = { selector, value: decl.value, important: decl.important === true }
			}
		})
	})
	return found
}

describe('the paragraph token', () => {
	it('is forced on a paragraph outside the board look', () => {
		const outside = paragraphSize((s) => s === 'p:not(.cn-look-board *)')

		expect(outside).not.toBeNull()
		expect(outside.important).toBe(true)
	})

	it('is a default inside the board look: no specificity and no !important, so a component size wins', () => {
		const inside = paragraphSize((s) => s === ':where(.cn-look-board) :where(p)')

		expect(inside).not.toBeNull()
		expect(inside.important).toBe(false)
	})
})
