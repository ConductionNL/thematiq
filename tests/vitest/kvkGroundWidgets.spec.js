/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * With the kvk set active a borderless widget heads itself on the page ground
 * flush with the column: no inline or top padding on its header, 14px below
 * it, and announcement cards close on the set's highlight border colour.
 *
 * @spec openspec/specs/kvk-ground-widgets/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const rulesFor = (css, test) => {
	const found = []
	postcss.parse(css).walkRules((rule) => {
		const selector = rule.selector.replace(/\s+/g, ' ')
		if (test(selector)) {
			const decls = {}
			rule.walkDecls((d) => {
				decls[d.prop] =
					(d.value.replace(/\s+/g, ' ')) + (d.important ? ' !important' : '')
			})
			found.push({ selector, decls })
		}
	})
	return found
}

describe('kvk ground widgets', () => {
	const kvk = read('css/token-overrides/kvk.css')

	const header = rulesFor(
		kvk,
		(s) =>
			s.includes('.cn-widget-wrapper.cn-widget-wrapper--borderless')
			&& s.endsWith('> .cn-widget-wrapper__header'),
	)

	it('starts the title of a borderless widget at the column edge', () => {
		expect(header).toHaveLength(1)
		// no top or inline padding, 14px below the header
		expect(header[0].decls.padding).toBe('0 0 14px !important')
	})

	it('closes each announcement card on the set highlight border colour', () => {
		const accent = rulesFor(kvk, (s) => s === '#launchpad-app')
		expect(accent).toHaveLength(1)
		expect(
			accent[0].decls['--launchpad-announcement-card-accent'].replace(
				/\s+/g,
				'',
			),
		).toBe('var(--kvk-basis-color-highlight-border-default)')
	})

	it('leaves other sets unchanged: the rules are in the kvk overrides only', () => {
		const other = read('css/token-overrides/zuiddrecht.css')
		expect(other).not.toContain('--launchpad-announcement-card-accent')
		expect(
			rulesFor(
				other,
				(s) =>
					s.includes('.cn-widget-wrapper--borderless')
					&& s.endsWith('> .cn-widget-wrapper__header'),
			).filter((r) => r.decls.padding === '0 0 14px !important'),
		).toHaveLength(0)
	})
})
