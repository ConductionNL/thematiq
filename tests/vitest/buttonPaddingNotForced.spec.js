/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The nldesign layer does not force a button's padding with `!important`, so
 * an app rule more specific than the theme's still decides it. The one
 * deliberate exception is the app navigation toggle, a fixed-size icon
 * control of the shell.
 *
 * @spec openspec/specs/primary-buttons-not-forced/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const DIR = path.resolve(__dirname, '../../css/systems/nldesign')
const SHELL_CONTROL = '.app-navigation-toggle'

/**
 * Padding declarations marked `!important` on a rule that targets a button.
 *
 * @return {Array<{file: string, selector: string, prop: string}>} The declarations.
 */
function forcedButtonPadding() {
	const found = []
	for (const file of fs.readdirSync(DIR).filter((name) => name.endsWith('.css'))) {
		postcss.parse(fs.readFileSync(path.join(DIR, file), 'utf8')).walkRules((rule) => {
			if (!/button|btn/i.test(rule.selector)) {
				return
			}
			rule.walkDecls(/^padding/, (decl) => {
				if (decl.important === true) {
					found.push({
						file,
						selector: rule.selector.replace(/\s+/g, ' '),
						prop: decl.prop,
					})
				}
			})
		})
	}
	return found
}

describe('a button keeps the padding an app gives it', () => {
	it('forces no button padding with !important, except the shell navigation toggle', () => {
		const forced = forcedButtonPadding().filter(
			(entry) => !entry.selector.split(',').every((part) => part.includes(SHELL_CONTROL)),
		)

		expect(forced).toEqual([])
	})

	it('reads the toggle exception from real rules, so the filter above is not hiding an empty scan', () => {
		const all = forcedButtonPadding()

		expect(all.length).toBeGreaterThan(0)
		expect(all.every((entry) => entry.selector.includes(SHELL_CONTROL))).toBe(true)
	})
})
