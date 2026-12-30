/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The login title's brand colour is one shared rule in css/workplace-login.css,
 * behind the flag --thematiq-login-title-colored and read from
 * --thematiq-login-title-color. A set sets the two tokens, never its own
 * colour declaration on the title.
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (f) => fs.readFileSync(path.resolve(__dirname, '../../', f), 'utf8')
const TITLE = '.thematiq-login-intro__title'
const SETS = ['frankendesk', 'officeeu', 'rijkshuisstijl']

/** Every colour declaration on the title, with the at-rule it sits in. */
const titleColors = (file) => {
	const out = []
	postcss.parse(read(file)).walkDecls('color', (d) => {
		if (d.parent.type === 'rule' && d.parent.selector.includes(TITLE)) {
			out.push({ at: d.parent.parent.type === 'atrule' ? d.parent.parent.params : '', value: d.value, important: d.important })
		}
	})
	return out
}

/** The custom properties a set declares on a top-level :root block. */
const rootTokens = (file) => {
	const out = {}
	postcss.parse(read(file)).walkRules((rule) => {
		if (rule.selector === ':root' && rule.parent.type === 'root') {
			rule.walkDecls((d) => { out[d.prop] = d.value })
		}
	})
	return out
}

describe('login title colour', () => {
	it('is one shared rule behind the flag', () => {
		const shared = titleColors('css/workplace-login.css')
		expect(shared).toEqual([
			{ at: 'style(--thematiq-login-title-colored: 1)', value: 'var(--thematiq-login-title-color)', important: true },
		])
	})

	it.each(SETS)('%s sets the flag and the colour token, not its own rule', (set) => {
		const file = `css/token-overrides/${set}.css`
		expect(titleColors(file)).toEqual([])
		expect(rootTokens(file)['--thematiq-login-title-colored']).toBe('1')
		expect(read(file)).toMatch(/intro__title \{[^}]*--thematiq-login-title-color:/)
	})

	it('officeeu keeps its dark title colour as a token', () => {
		expect(read('css/token-overrides/officeeu.css')).toMatch(/prefers-color-scheme: dark\)[\s\S]*?intro__title \{\s*--thematiq-login-title-color: #cbcdfd/)
	})
})
