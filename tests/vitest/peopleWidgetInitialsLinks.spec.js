/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * css-architecture: CnPeopleWidget's initials badge (`a.cn-people-widget__initials`,
 * the people widget's `layout: 'avatars'`) is a link drawn as a button. The
 * forced link colour and underline rules of the NL Design sheets and high
 * contrast leave it out, so it keeps the colours the widget gives it and is
 * never underlined, in any state.
 *
 * @spec openspec/specs/css-architecture/spec.md#scenario-the-kvk-team-strip-draws-plain-initials
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../' + file), 'utf8')

const SHEETS = [
	'css/systems/nldesign/theme.css',
	'css/systems/nldesign/element-overrides.css',
	'css/systems/high-contrast/theme.css',
]

const norm = (s) => s.replace(/\s+/g, '')

// A selector that reaches every link: a bare `a` carrying :not() exclusions,
// at the start or after a combinator.
const genericLink = (selector) => /(^|[\s>+~)])a:not\(/.test(selector)

/** The link rules of a sheet that set a colour or an underline on every link. */
function forcedLinkSelectors(css) {
	const out = []
	postcss.parse(css).walkRules((rule) => {
		const props = []
		rule.walkDecls((d) => props.push(d.prop))
		if (!props.some((p) => p === 'color' || p === 'text-decoration')) {
			return
		}
		for (const raw of rule.selectors) {
			const selector = raw.replace(/\s+/g, ' ').trim()
			if (genericLink(selector)) {
				out.push(selector)
			}
		}
	})
	return out
}

describe('the people widget initials badge is not a link to the link rules', () => {
	for (const sheet of SHEETS) {
		it(`${sheet}: every forced link colour or underline rule leaves the badge out`, () => {
			const selectors = forcedLinkSelectors(read(sheet))
			expect(selectors.length).toBeGreaterThan(0)
			for (const selector of selectors) {
				expect(norm(selector)).toContain(
					':not(:where(.cn-people-widget__initials))',
				)
			}
		})
	}

	it('keeps the badge out of the link component scope, so it keeps its own colour tokens', () => {
		const scopes = []
		postcss.parse(read('css/component-scopes.css')).walkRules((rule) => {
			if (rule.selectors.includes("[data-thematiq-component='link']")) {
				scopes.push(...rule.selectors.filter((s) => genericLink(s)))
			}
		})
		expect(scopes.length).toBeGreaterThan(0)
		for (const selector of scopes) {
			expect(norm(selector)).toContain('.cn-people-widget__initials')
		}
	})

	it('draws the badge without an underline in its normal, hover, visited and focus state', () => {
		const states = ['', ':hover', ':visited', ':focus']
		const seen = new Set()
		postcss.parse(read('css/systems/nldesign/theme.css')).walkRules((rule) => {
			let none = false
			rule.walkDecls('text-decoration', (d) => {
				if (/^none/.test(d.value)) none = true
			})
			if (!none) return
			for (const raw of rule.selectors) {
				for (const state of states) {
					if (raw.trim() === `a.cn-people-widget__initials${state}`) {
						seen.add(state)
					}
				}
			}
		})
		expect([...seen].sort()).toEqual([...states].sort())
	})
})
