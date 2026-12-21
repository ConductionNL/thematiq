// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * The apps menu panel (width, padding, edge, corners, shadow) is drawn once, in
 * css/app-menu.css, from tokens whose defaults are the AppMenu board's panel. A set
 * draws its own panel by setting the tokens, never by a rule of its own, so a fix to
 * the panel reaches every set.
 */
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (rel) => readFileSync(join(root, rel), 'utf8')

const decls = (css, suffix) => {
	const out = {}
	postcss.parse(css).walkRules((rule) => {
		if (rule.selector.replace(/\s+/g, ' ').trim().endsWith(suffix)) {
			rule.walkDecls((decl) => {
				out[decl.prop] = decl.value.replace(/\s+/g, ' ').trim()
			})
		}
	})
	return out
}

describe('the apps menu panel tokens', () => {
	const shared = read('css/app-menu.css')

	it('draws the panel from tokens with the board panel as default', () => {
		const panel = decls(shared, '.app-menu__popover-base .app-menu__popover')
		expect(panel.width).toBe('var(--thematiq-app-menu-width, 720px)')
		expect(panel.padding).toBe('var(--thematiq-app-menu-padding, 16px 20px)')
		expect(panel.border).toBe(
			'1px solid var(--thematiq-app-menu-border-color, var(--color-border))',
		)
		expect(panel['border-radius']).toBe(
			'var( --thematiq-app-menu-radius, var(--border-radius-container-large, 12px) )',
		)
		expect(panel['box-shadow']).toBe(
			'var(--thematiq-app-menu-shadow, 0 8px 24px rgba(27, 28, 29, 0.12))',
		)
	})

	it('draws the "Apps" title from tokens with the board title as default', () => {
		const title = decls(shared, 'h2.thematiq-app-menu__apps-title')
		expect(title.margin).toBe('var(--thematiq-app-menu-title-margin, 0 0 4px)')
		for (const [prop, token, fallback] of [
			['color', 'color', 'var(--color-main-text)'],
			['font-size', 'size', '16px'],
			['font-weight', 'weight', '700'],
			['line-height', 'line-height', '1.2'],
		]) {
			expect(title[prop]).toBe(
				`var(--thematiq-app-menu-title-${token}, ${fallback})`,
			)
		}
	})

	it('rounds the popper with the same corner token', () => {
		const inner = decls(shared, '.app-menu__popover-base .v-popper__inner')
		expect(inner['border-radius']).toContain('--thematiq-app-menu-radius')
	})

	it('leaves the panel rule to the shared sheet in every set', () => {
		const dir = join(root, 'css', 'token-overrides')
		for (const file of readdirSync(dir).filter((f) => f.endsWith('.css'))) {
			const css = readFileSync(join(dir, file), 'utf8')
			const own = []
			postcss.parse(css).walkRules((rule) => {
				for (const s of rule.selectors) {
					if (
						/\.app-menu__popover-base \.(app-menu__popover|v-popper__inner)$/.test(
							s.replace(/\s+/g, ' ').trim(),
						)
					) {
						own.push(s)
					}
				}
			})
			expect(own, file).toEqual([])
		}
	})
})
