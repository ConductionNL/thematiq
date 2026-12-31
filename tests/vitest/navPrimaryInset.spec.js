/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * CnAppNav's primary action spans the navigation column as a border box with
 * a set's own inset, from one shared rule in css/component-scopes.css (from scripts/mapping/component-scopes-tail.css) behind
 * `--thematiq-nav-primary-inset: 1` (thematiq#3742, from frankendesk and
 * rijkshuisstijl). A set that opts in sets the flag and the padding token in
 * :root and keeps no copy of the rule.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const parse = (file) => postcss.parse(fs.readFileSync(path.join(root, file), 'utf8'))
const ACTION = /\.cn-app-nav__primary-action$/
const OPTED_IN = {
	frankendesk: '20px 14px 14px',
	rijkshuisstijl: '20px 14px 0',
}

const declsOf = (rule) => {
	const out = {}
	rule.walkDecls((d) => {
		out[d.prop] = d.important ? `${d.value} !important` : d.value
	})
	return out
}

describe('the shared navigation primary action box', () => {
	const sheet = parse('css/component-scopes.css')
	let atRule
	sheet.walkAtRules('container', (a) => {
		if (
			a.params.replace(/\s+/g, ' ')
			=== 'style(--thematiq-nav-primary-inset: 1)'
		) {
			atRule = a
		}
	})

	it('sits behind the flag and reads the padding token', () => {
		expect(atRule).toBeDefined()
		const rules = []
		atRule.walkRules((r) => {
			if (ACTION.test(r.selector.replace(/\s+/g, ' '))) {
				rules.push(r)
			}
		})
		expect(rules).toHaveLength(1)
		expect(declsOf(rules[0])).toEqual({
			'box-sizing': 'border-box',
			width: '100%',
			padding: 'var(--thematiq-nav-primary-pad, 0) !important',
		})
	})
})

describe.each(Object.entries(OPTED_IN))('the %s set', (set, pad) => {
	const sheet = parse(`css/token-overrides/${set}.css`)

	it('opts in with its own inset', () => {
		const tokens = {}
		sheet.walkRules((r) => {
			if (r.selector === ':root' && r.parent.type === 'root') {
				r.walkDecls(/^--thematiq-nav-primary-/, (d) => {
					tokens[d.prop] = d.value.trim()
				})
			}
		})
		expect(tokens).toEqual({
			'--thematiq-nav-primary-inset': '1',
			'--thematiq-nav-primary-pad': pad,
		})
	})

	it('keeps no copy of the box rule', () => {
		const copies = []
		sheet.walkRules((r) => {
			if (!ACTION.test(r.selector.replace(/\s+/g, ' '))) {
				return
			}
			const d = declsOf(r)
			if ('box-sizing' in d || 'width' in d || 'padding' in d) {
				copies.push(r.selector)
			}
		})
		expect(copies).toEqual([])
	})
})
