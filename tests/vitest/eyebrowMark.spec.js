/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The page eyebrow mark is a shared rule behind `--thematiq-eyebrow-mark: 1`
 * in css/systems/nldesign/element-overrides.css; conduction-new keeps the
 * flag and the brand fill token only.
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../' + file), 'utf8')
const norm = (s) => s.replace(/\s+/g, ' ').trim()

const shared = postcss.parse(read('css/systems/nldesign/element-overrides.css'))
const conductionSrc = read('css/token-overrides/conduction-new.css')

const flagged = []
shared.walkAtRules('container', (at) => {
	if (/--thematiq-eyebrow-mark:\s*1/.test(at.params)) {
		flagged.push(at)
	}
})

describe('page eyebrow mark behind --thematiq-eyebrow-mark', () => {
	it('sits behind exactly one flag block', () => {
		expect(flagged).toHaveLength(1)
	})

	it('draws a hex before the eyebrow from tokens, without !important', () => {
		const sel = []
		const d = {}
		flagged[0].walkRules((rule) => {
			sel.push(...rule.selectors.map(norm))
			rule.walkDecls((decl) => {
				d[decl.prop] = norm(decl.value)
				expect(decl.important).toBeFalsy()
			})
		})
		expect(sel).toContain(
			':is(#content, #content-vue) .cn-look-board .cn-page-header__eyebrow::before',
		)
		expect(d.background).toBe('var(--thematiq-eyebrow-mark-fill, currentcolor)')
		expect(d.width).toBe('var(--thematiq-eyebrow-mark-width, 10px)')
	})

	it('conduction-new keeps the flag and the brand fill, and no own rule', () => {
		expect(conductionSrc).toMatch(/--thematiq-eyebrow-mark:\s*1;/)
		expect(conductionSrc).toMatch(
			/--thematiq-eyebrow-mark-fill:\s*var\(--c-orange-knvb\)/,
		)
		expect(conductionSrc).not.toContain('cn-page-header__eyebrow::before')
	})
})
