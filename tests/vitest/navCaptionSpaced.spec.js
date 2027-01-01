// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * The space above a navigation caption is one shared rule: css/component-scopes.css
 * reads --thematiq-nav-caption-margin-top behind --thematiq-nav-caption-spaced: 1.
 * frankendesk and rijkshuisstijl each declared the 22px themselves; they now set
 * the two tokens, and no set adds the margin back in its own file.
 */
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const CAPTION =
	':root :is(#content, #content-vue) #app-navigation-vue .app-navigation-caption'
const FLAG = '--thematiq-nav-caption-spaced'
const MARGIN = '--thematiq-nav-caption-margin-top'

/**
 * The margin-top the caption rule declares inside the flag's container query.
 *
 * @param {string} path The stylesheet.
 * @return {string|null} The value, or null when there is no such rule.
 */
function sharedMargin(path) {
	let found = null
	postcss.parse(read(path)).walkAtRules('container', (at) => {
		if (at.params.replace(/\s+/g, ' ').trim() !== `style(${FLAG}: 1)`) {
			return
		}
		at.walkRules((rule) => {
			if (rule.selector.replace(/\s+/g, ' ').trim() === CAPTION) {
				rule.walkDecls('margin-top', (decl) => {
					found = decl.value.trim()
				})
			}
		})
	})
	return found
}

/**
 * The caption tokens a set declares on its top-level :root.
 *
 * @param {string} id The set id.
 * @return {object} Token name to value.
 */
function captionTokens(id) {
	const tokens = {}
	postcss.parse(read(`css/token-overrides/${id}.css`)).walkRules((rule) => {
		if (rule.selector.trim() === ':root' && rule.parent.type === 'root') {
			rule.walkDecls((decl) => {
				if (decl.prop === FLAG || decl.prop === MARGIN) {
					tokens[decl.prop] = decl.value.trim()
				}
			})
		}
	})
	return tokens
}

describe('the space above a navigation caption is one shared rule', () => {
	it('component-scopes reads the margin token behind the flag, defaulting to 0', () => {
		expect(sharedMargin('css/component-scopes.css')).toBe(`var(${MARGIN}, 0)`)
	})

	it('the component-scopes tail mapping carries the same rule', () => {
		expect(sharedMargin('scripts/mapping/component-scopes-tail.css')).toBe(
			`var(${MARGIN}, 0)`,
		)
	})

	for (const id of ['frankendesk', 'rijkshuisstijl']) {
		it(`${id} turns the flag on with its 22px`, () => {
			expect(captionTokens(id)).toEqual({ [FLAG]: '1', [MARGIN]: '22px' })
		})
	}

	for (const file of readdirSync(join(root, 'css', 'token-overrides'))
		.filter((name) => name.endsWith('.css'))
		.sort()) {
		it(`${file} declares no caption margin of its own`, () => {
			const margins = []
			postcss.parse(read(`css/token-overrides/${file}`)).walkRules((rule) => {
				if (rule.selector.replace(/\s+/g, ' ').trim() === CAPTION) {
					rule.walkDecls('margin-top', (decl) => {
						margins.push(decl.value)
					})
				}
			})
			expect(margins).toEqual([])
		})
	}
})
