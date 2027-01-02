// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>

/**
 * kvk and rijkshuisstijl each hid the leading bar Nextcloud draws on the selected
 * navigation entry. That is one shared rule now, behind
 * `--thematiq-nav-active-bar-hidden: 1` in css/component-scopes.css; a set that
 * does not set the token keeps the bar.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const BAR =
	':is(#content, #content-vue) #app-navigation-vue .app-navigation-entry.active::before'

describe('the hidden active navigation bar', () => {
	it('is one shared rule behind the token', () => {
		let found = null
		postcss.parse(read('css/component-scopes.css')).walkAtRules('container', (at) => {
			if (!at.params.includes('--thematiq-nav-active-bar-hidden: 1')) {
				return
			}
			at.walkRules((rule) => {
				if (rule.selectors.map(norm).includes(BAR)) {
					found = rule
				}
			})
		})
		expect(found).not.toBeNull()
		expect(found.nodes.map((d) => `${d.prop}:${norm(d.value)}${d.important ? ' !important' : ''}`)).toEqual([
			'display:none !important',
		])
	})

	it.each(['kvk', 'rijkshuisstijl'])('%s names the token and keeps no rule of its own', (set) => {
		const css = read(`css/token-overrides/${set}.css`)
		expect(css).toMatch(/--thematiq-nav-active-bar-hidden:\s*1;/)
		expect(css).not.toMatch(/\.app-navigation-entry\.active::before/)
	})

	it('leaves a set that does not name the token without the rule', () => {
		expect(read('css/token-overrides/baarn.css')).not.toMatch(
			/--thematiq-nav-active-bar-hidden/,
		)
	})
})
