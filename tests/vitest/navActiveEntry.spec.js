// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>

/**
 * frankendesk and kvk each filled the selected navigation entry and drew a line
 * at its start. That is one shared rule now, behind
 * `--thematiq-nav-active-entry: 1` in css/component-scopes.css, with the fill
 * and the line as tokens each set declares on `body`; a set that does not set
 * the flag keeps the library's look.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const ENTRY =
	':root :is(#content, #content-vue) #app-navigation-vue .app-navigation-entry:not(.app-navigation-entry--legacy).active'

/** The declarations of the shared rule in a sheet, or null. */
function sharedRule(file) {
	let found = null
	postcss.parse(read(file)).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-nav-active-entry: 1')) {
			return
		}
		at.walkRules((rule) => {
			if (rule.selectors.map(norm).includes(ENTRY)) {
				found = rule.nodes.map(
					(d) =>
						`${d.prop}:${norm(d.value)}${d.important ? ' !important' : ''}`,
				)
			}
		})
	})
	return found
}

/** The value a set gives a custom property in its top-level `body` rule. */
function bodyToken(set, prop) {
	let value = null
	postcss.parse(read(`css/token-overrides/${set}.css`)).each((node) => {
		if (node.type !== 'rule' || !/^(:root )?body$/.test(norm(node.selector))) {
			return
		}
		node.walkDecls(prop, (d) => {
			value = norm(d.value)
		})
	})
	return value
}

describe('the selected navigation entry', () => {
	it.each([
		'css/component-scopes.css',
		'scripts/mapping/component-scopes-tail.css',
	])('is one shared rule behind the flag in %s', (file) => {
		expect(sharedRule(file)).toEqual([
			'background-color:var(--thematiq-nav-active-entry-background) !important',
			'box-shadow:var(--thematiq-nav-active-entry-stripe) !important',
		])
	})

	it.each([
		[
			'frankendesk',
			'var(--frankendesk-workplace-active)',
			'inset 2px 0 0 var(--frankendesk-workplace-link)',
		],
		[
			'kvk',
			'var(--nldesign-color-primary-light)',
			'inset 3px 0 0 var(--nldesign-color-primary)',
		],
	])(
		'%s sets the flag, keeps its own values as tokens and no rule of its own',
		(set, fill, stripe) => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-nav-active-entry:\s*1;/)
			expect(bodyToken(set, '--thematiq-nav-active-entry-background')).toBe(
				fill,
			)
			expect(bodyToken(set, '--thematiq-nav-active-entry-stripe')).toBe(stripe)
			expect(css).not.toMatch(
				/\.app-navigation-entry:not\(\.app-navigation-entry--legacy\)\.active\s*\{/,
			)
		},
	)

	it.each(['baarn', 'rijkshuisstijl', 'zuiddrecht'])(
		'%s does not set the flag',
		(set) => {
			expect(read(`css/token-overrides/${set}.css`)).not.toMatch(
				/--thematiq-nav-active-entry/,
			)
		},
	)
})
