/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Conduction 2026 sign-in split holds against the layers around it, and
 * the guest error pages (404, 403, expired share link) do not draw its hero.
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

const decls = (selector) => {
	const out = {}
	root.walkRules((rule) => {
		if (rule.selector.replace(/\s+/g, ' ') !== selector) {
			return
		}
		if (rule.parent.type === 'atrule') {
			return
		}
		rule.walkDecls((d) => {
			out[d.prop] = d.important ? `${d.value} !important` : d.value
		})
	})
	return out
}

describe('conduction-new guest pages', () => {
	it('keeps the form column beside the panel against the nldesign wrapper reset', () => {
		const wrapper = decls(':root body#body-login .wrapper')
		expect(wrapper['margin-inline']).toContain('!important')
		expect(wrapper['max-width']).toBe('none !important')
	})

	it('draws the brand panel solid and full height', () => {
		const panel = decls(':root body#body-login::before')
		expect(panel.opacity).toBe('1')
		expect(panel.height).toBe('auto')
	})

	it('hides the hero on error pages', () => {
		for (const pseudo of ['::before', '::after']) {
			const hero = decls(
				`:root body#body-login:has(.body-login-container)${pseudo}`,
			)
			expect(hero.display).toBeUndefined()
		}
		let hidden = false
		root.walkRules((rule) => {
			if (
				rule.selector.includes(
					':root body#body-login:has(.body-login-container)::before',
				)
			) {
				rule.walkDecls('display', (d) => {
					hidden = d.value === 'none'
				})
			}
		})
		expect(hidden).toBe(true)
	})
})
