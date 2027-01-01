// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * The shared list-card body rule (css/component-scopes.css, behind
 * `--thematiq-widget-list-ruled: 1`) as one token set draws it: each
 * `var(--thematiq-widget-list-*, fallback)` resolved against the set's own
 * token-overrides sheet. Null when the set does not turn the flag on.
 */
import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../..', file), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()

/**
 * The declarations of the shared rule inside the flag's container query.
 *
 * @param {string} css A stylesheet.
 * @return {{selector: string, decls: Record<string, string>}|null} The rule.
 */
export function sharedListRule(css) {
	let found = null
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-widget-list-ruled: 1')) {
			return
		}
		at.walkRules((rule) => {
			const decls = {}
			rule.walkDecls((decl) => {
				decls[decl.prop] = norm(decl.value)
			})
			found = {
				selector: norm(rule.selector)
					.replace(/\( /g, '(')
					.replace(/ \)/g, ')'),
				decls,
			}
		})
	})
	return found
}

/**
 * The value a set's sheet gives a custom property, or undefined.
 *
 * @param {string} css A stylesheet.
 * @param {string} prop The custom property.
 * @return {string|undefined} Its last declared value.
 */
export function tokenOf(css, prop) {
	let value
	postcss.parse(css).walkDecls(prop, (decl) => {
		value = norm(decl.value)
	})
	return value
}

/**
 * The shared rule resolved for one set.
 *
 * @param {string} set A token set id.
 * @return {{selector: string, decls: Record<string, string>}|null} The rule.
 */
export function sharedListBody(set) {
	const shared = sharedListRule(read('css/component-scopes.css'))
	const css = read(`css/token-overrides/${set}.css`)
	if (shared === null || tokenOf(css, '--thematiq-widget-list-ruled') !== '1') {
		return null
	}
	const decls = {}
	for (const [prop, value] of Object.entries(shared.decls)) {
		decls[prop] = value.replace(
			/var\((--thematiq-widget-list-[\w-]+), ((?:[^()]|\([^()]*\))+)\)/g,
			(_, token, fallback) => tokenOf(css, token) ?? fallback.trim(),
		)
	}
	return { selector: shared.selector, decls }
}
