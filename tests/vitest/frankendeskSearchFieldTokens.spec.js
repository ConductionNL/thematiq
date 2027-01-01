/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * La Frankendesk's search field (grey fill, 40px, a 2px underline, square)
 * is drawn by the shared `--thematiq-search-fixed` rule in
 * css/header-workplace.css. The set only gives token values; it keeps no
 * height, edge or fill of its own on the field.
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const FIELD = /unified-search-input__(field|button)/

const fieldDecls = (file, inContainer) => {
	const out = []
	postcss.parse(read(file)).walkRules((rule) => {
		if (
			!FIELD.test(rule.selector)
			|| /\s\.unified-search-input__field\s/.test(rule.selector)
		) {
			return
		}
		const parent = rule.parent
		const container =
			parent.type === 'atrule' && parent.name === 'container'
				? parent.params
				: null
		if (inContainer !== undefined && container !== inContainer) {
			return
		}
		rule.walkDecls((d) => out.push(d))
	})
	return out
}

describe('the frankendesk search field', () => {
	it('raises the shared search flag on :root', () => {
		const flags = []
		postcss
			.parse(read('css/token-overrides/frankendesk.css'))
			.walkRules(':root', (rule) => {
				rule.walkDecls('--thematiq-search-fixed', (d) => flags.push(d.value))
			})
		expect(flags).toEqual(['1'])
	})

	it('gives only token values on the field', () => {
		const decls = fieldDecls('css/token-overrides/frankendesk.css')
		const box = decls.filter((d) =>
			/^(height|min-height|border|border-bottom|background-color|box-sizing)$/.test(
				d.prop,
			),
		)
		expect(box).toEqual([])
		const tokens = Object.fromEntries(decls.map((d) => [d.prop, d.value]))
		expect(tokens['--thematiq-search-height']).toBe('40px')
		expect(tokens['--thematiq-search-border']).toBe('0')
		expect(tokens['--thematiq-search-border-bottom'].replace(/\s+/g, ' ')).toBe(
			'2px solid var(--frankendesk-workplace-field-edge)',
		)
		expect(tokens['--thematiq-search-fill']).toBe(
			'var(--frankendesk-workplace-field)',
		)
	})

	it('draws the underline in the shared rule, defaulting to the edge', () => {
		const decls = fieldDecls(
			'css/header-workplace.css',
			'style(--thematiq-search-fixed: 1)',
		)
		const bottom = decls.find((d) => d.prop === 'border-bottom')
		expect(bottom.important).toBe(true)
		expect(bottom.value.replace(/\s+/g, ' ')).toContain(
			'--thematiq-search-border-bottom',
		)
		expect(bottom.value.replace(/\s+/g, ' ')).toContain(
			'var(--thematiq-search-border,',
		)
		// The underline comes after the edge, so it overrides only the bottom side.
		const props = decls.map((d) => d.prop)
		expect(props.indexOf('border-bottom')).toBeGreaterThan(
			props.indexOf('border'),
		)
	})

	it('outranks the hairline header field with an extra id', () => {
		let selector = ''
		postcss
			.parse(read('css/header-workplace.css'))
			.walkAtRules('container', (at) => {
				if (at.params === 'style(--thematiq-search-fixed: 1)') {
					at.walkRules((rule) => {
						selector = rule.selector
					})
				}
			})
		expect(selector).toContain('#header:not(#x)')
	})
})
