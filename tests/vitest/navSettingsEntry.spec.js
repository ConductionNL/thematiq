// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * baarn and zuiddrecht each drew the sidebar's settings foldout as one of the
 * footer entries, with the same margin, padding and label. That is one shared
 * rule now, behind `--thematiq-nav-settings-entry: 1` in
 * css/component-scopes.css; both sets set the flag and keep only their own
 * height, corners and icon.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const FOLDOUT =
	":is(#content, #content-vue) #app-navigation-vue [data-testid='cn-nav-settings']"
const BUTTON = `${FOLDOUT} > div > .button-vue`
const LABEL = `${BUTTON} .button-vue__text`

/** Declarations per selector inside the flag's container query. */
function shared(css) {
	const rules = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-nav-settings-entry: 1')) {
			return
		}
		at.walkRules((rule) => {
			const decls = {}
			rule.walkDecls((decl) => {
				decls[decl.prop] = norm(
					`${decl.value}${decl.important ? ' !important' : ''}`,
				)
			})
			rules[norm(rule.selector)] = decls
		})
	})
	return rules
}

describe('the settings foldout entry is shared', () => {
	it('component-scopes.css draws the foldout and its label', () => {
		expect(shared(read('css/component-scopes.css'))).toEqual({
			[FOLDOUT]: { margin: '0 !important', padding: '0 !important' },
			[BUTTON]: { padding: '0 10px !important' },
			[LABEL]: {
				margin: '0',
				padding: '0',
				'font-size': '15px',
				'font-weight': '400 !important',
			},
		})
	})

	it('the generator tail carries the same rules', () => {
		expect(shared(read('scripts/mapping/component-scopes-tail.css'))).toEqual(
			shared(read('css/component-scopes.css')),
		)
	})

	for (const set of ['baarn', 'zuiddrecht']) {
		it(`${set} turns it on and no longer sets the shared declarations`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-nav-settings-entry:\s*1;/)
			postcss.parse(css).walkRules((rule) => {
				const sel = norm(rule.selector)
				if (sel === FOLDOUT || sel === BUTTON || sel === LABEL) {
					throw new Error(`${set} still sets ${sel}`)
				}
			})
		})
	}
})
