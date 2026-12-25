/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The top bar's brand block (the organisation and the app's name) is one
 * shared rule per line in css/header-workplace.css, read from
 * --thematiq-brand-* tokens. The hairline bar and every set change the two
 * lines with token values, not with their own declarations, so a fix to the
 * shared rule reaches every set.
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (f) => fs.readFileSync(path.resolve(__dirname, '../../', f), 'utf8')

/** The declarations of every top-level rule whose selector passes. */
const declsFor = (file, test) => {
	const out = {}
	postcss.parse(read(file)).walkRules((rule) => {
		if (rule.parent.type === 'atrule' || !test(rule.selector)) {
			return
		}
		rule.walkDecls((d) => {
			out[d.prop] =
				d.value.replace(/\s+/g, ' ') + (d.important ? ' !important' : '')
		})
	})
	return out
}

const shared = (part) =>
	declsFor(
		'css/header-workplace.css',
		(s) => s === `body:not(#body-login) #header .thematiq-brand__${part}`,
	)

const SETS = [
	'conduction-new',
	'frankendesk',
	'kvk',
	'officeeu',
	'rijkshuisstijl',
	'zuidwaard',
]

describe('the shared brand block rules read tokens', () => {
	it('the organisation', () => {
		const d = shared('caption')
		expect(d.color).toBe(
			'var(--thematiq-brand-caption-color, var(--color-text-maxcontrast)) !important',
		)
		expect(d['font-size']).toBe('var(--thematiq-brand-caption-size, 13px)')
	})

	it("the app's name", () => {
		const d = shared('name')
		expect(d.color).toBe(
			'var(--thematiq-brand-name-color, var(--color-main-text)) !important',
		)
		expect(d['font-size']).toBe('var(--thematiq-brand-name-size, 18px)')
		expect(d['font-weight']).toBe('var(--thematiq-brand-name-weight, 700)')
	})

	it('the hairline bar sets token values only', () => {
		const text = declsFor(
			'css/header-hairline.css',
			(s) => s === 'body:not(#body-login) #header .thematiq-brand__text',
		)
		expect(text['--thematiq-brand-caption-size']).toBe('12px')
		expect(text['--thematiq-brand-name-size']).toBe('17px')
		expect(text['--thematiq-brand-name-weight']).toBe('600')
		const lines = declsFor('css/header-hairline.css', (s) =>
			/\.thematiq-brand__(caption|name)$/.test(s),
		)
		expect(lines).toEqual({})
	})
})

describe.each(SETS)('%s writes the brand lines as token values', (set) => {
	const lines = declsFor(`css/token-overrides/${set}.css`, (s) =>
		/\.thematiq-brand__(caption|name)\s*$/m.test(s),
	)

	it('declares no colour, size or weight of its own', () => {
		expect(lines.color).toBeUndefined()
		expect(lines['font-size']).toBeUndefined()
		expect(lines['font-weight'] === undefined || set === 'rijkshuisstijl').toBe(
			true,
		)
	})

	it('sets at least one --thematiq-brand-* token', () => {
		expect(
			Object.keys(lines).some((p) => p.startsWith('--thematiq-brand-')),
		).toBe(true)
	})
})
