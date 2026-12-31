/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A board record page's title colour is one shared rule in the component
 * scopes (source: scripts/mapping/component-scopes-tail.css), behind the flag
 * --thematiq-detail-title-colored and read from --thematiq-detail-title-color.
 * A set sets the two tokens, never its own colour declaration on the title.
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (f) => fs.readFileSync(path.resolve(__dirname, '../../', f), 'utf8')
const TITLE = '.cn-detail-page__header--board .cn-detail-page__title'
const SETS = ['frankendesk', 'kvk', 'rijkshuisstijl']

/** Every declaration of `prop` on the board title, with the at-rule it sits in. */
const titleDecls = (file, prop) => {
	const out = []
	postcss.parse(read(file)).walkDecls(prop, (d) => {
		if (
			d.parent.type === 'rule'
			&& d.parent.selector.replace(/\s+/g, ' ').includes(TITLE)
		) {
			out.push({
				at: d.parent.parent.type === 'atrule' ? d.parent.parent.params : '',
				value: d.value,
				important: d.important,
			})
		}
	})
	return out
}

/** The custom properties a set declares on a top-level :root block. */
const rootTokens = (file) => {
	const out = {}
	postcss.parse(read(file)).walkRules((rule) => {
		if (rule.selector === ':root' && rule.parent.type === 'root') {
			rule.walkDecls((d) => {
				out[d.prop] = d.value
			})
		}
	})
	return out
}

describe('board record page title colour', () => {
	it('is one shared rule behind the flag, in the source and the generated scopes', () => {
		const rule = [
			{
				at: 'style(--thematiq-detail-title-colored: 1)',
				value: 'var(--thematiq-detail-title-color)',
				important: true,
			},
		]
		expect(
			titleDecls('scripts/mapping/component-scopes-tail.css', 'color'),
		).toEqual(rule)
		expect(titleDecls('css/component-scopes.css', 'color')).toEqual(rule)
	})

	it.each(SETS)(
		'%s sets the flag and the colour token on the title, not its own colour',
		(set) => {
			const file = `css/token-overrides/${set}.css`
			expect(titleDecls(file, 'color')).toEqual([])
			expect(rootTokens(file)['--thematiq-detail-title-colored']).toBe('1')
			expect(titleDecls(file, '--thematiq-detail-title-color')).toHaveLength(1)
		},
	)
})
