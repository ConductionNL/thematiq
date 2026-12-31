// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * frankendesk and kvk each drew the app menu's entries the same way in their
 * own token-overrides file: a centred icon box that never shrinks, a 15px
 * medium name and a 12px description on a 1.25 line. That is one shared block
 * now, behind `--thematiq-app-menu-entry-fixed: 1` in css/app-menu.css; both
 * sets set the flag and keep only their sizes and colours.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const ENTRY =
	':root body:not(#body-login) .app-menu__popover-base .app-menu__grid[data-thematiq-app-menu] > a.app-item'

/** Declarations per selector inside the flag's container query. */
function shared(css) {
	const rules = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-app-menu-entry-fixed: 1')) {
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

/** The properties a set still declares on one entry part, outside the flag. */
function ownProps(css, part) {
	const props = []
	postcss.parse(css).walkRules((rule) => {
		if (norm(rule.selector) === `${ENTRY} ${part}`) {
			rule.walkDecls((decl) => props.push(decl.prop))
		}
	})
	return props
}

describe('the app menu entry text is shared', () => {
	it('app-menu.css holds the three rules behind the flag', () => {
		expect(shared(read('css/app-menu.css'))).toEqual({
			[`${ENTRY} .app-item__circle`]: {
				display: 'flex',
				flex: 'none',
				'align-items': 'center',
				'justify-content': 'center',
			},
			[`${ENTRY} .app-item__label`]: {
				'font-size': '15px',
				'font-weight': '500',
				'line-height': '1.25',
			},
			[`${ENTRY} .thematiq-app-menu__description`]: {
				'max-width': '100%',
				'font-size': '12px',
				'line-height': '1.25',
			},
		})
	})

	for (const set of ['frankendesk', 'kvk']) {
		it(`${set} turns it on and keeps no copy`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-app-menu-entry-fixed:\s*1;/)
			for (const [part, moved] of [
				[
					'.app-item__circle',
					['display', 'flex', 'align-items', 'justify-content'],
				],
				['.app-item__label', ['font-size', 'font-weight', 'line-height']],
				[
					'.thematiq-app-menu__description',
					['max-width', 'font-size', 'line-height'],
				],
			]) {
				const own = ownProps(css, part)
				expect(own.length).toBeGreaterThan(0)
				for (const prop of moved) {
					expect(own).not.toContain(prop)
				}
			}
		})
	}
})
