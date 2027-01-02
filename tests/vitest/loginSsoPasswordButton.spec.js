/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * When the login card has `data-thematiq-sso`, the password form's button is
 * a primary button like the SSO button above it, without the arrow. The
 * stylesheet only hides its icon; it does not draw it outlined.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const css = fs.readFileSync(
	path.resolve(__dirname, '../../css/workplace-login.css'),
	'utf8',
)

/** The rules that style the password form's submit button under the SSO card. */
const passwordButtonRules = () => {
	const found = []
	postcss.parse(css).walkRules((rule) => {
		for (const raw of rule.selectors) {
			const selector = raw.replace(/\s+/g, ' ').trim()
			if (
				selector.includes('[data-thematiq-sso]')
				&& selector.includes('.login-form')
				&& selector.includes("button[type='submit']")
			) {
				found.push({ selector, rule })
			}
		}
	})
	return found
}

describe('the password button under single sign-on', () => {
	it('hides only the arrow of the button', () => {
		const rules = passwordButtonRules()
		expect(rules.length).toBeGreaterThan(0)
		for (const { selector, rule } of rules) {
			expect(selector.endsWith('.button-vue__icon')).toBe(true)
			const props = []
			rule.walkDecls((d) => props.push(`${d.prop}:${d.value}`))
			expect(props).toEqual(['display:none'])
		}
	})

	it('never draws the button outlined', () => {
		for (const { rule } of passwordButtonRules()) {
			rule.walkDecls((d) => {
				expect([
					'border',
					'border-color',
					'background',
					'background-color',
				]).not.toContain(d.prop)
			})
		}
	})
})
