/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The KVK navigation column scrolls as one (board kvk/Sidebar): the main list takes
 * its own height, so the My views entries are not covered by the footer, and the
 * footer follows them 14px lower. Advanced draws the board's filled cog.
 *
 * @spec openspec/specs/kvk-token-set/spec.md
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const kvk = strip(
	fs.readFileSync(path.join(ROOT, 'css/token-overrides/kvk.css'), 'utf8'),
)
const body = (selector) => {
	const at = kvk.indexOf(selector + ' {')
	expect(at, selector).toBeGreaterThan(-1)
	return kvk.slice(at, kvk.indexOf('}', at))
}

describe('the KVK navigation column', () => {
	it('scrolls as a whole instead of inside the main list', () => {
		expect(
			body(
				':is(#content, #content-vue) #app-navigation-vue.app-navigation__content',
			),
		).toMatch(/overflow-y: auto;/)
		expect(
			body(
				':is(#content, #content-vue) #app-navigation-vue.app-navigation__content > *',
			),
		).toMatch(/flex-shrink: 0 !important;/)
		const list = body(
			':is(#content, #content-vue) #app-navigation-vue .app-navigation__list',
		)
		expect(list).toMatch(/height: auto !important;/)
		expect(list).toMatch(/overflow: visible !important;/)
	})

	it('puts the footer 14px under the last entry (22px column gap less 8px)', () => {
		// The 8px lift is the shared --thematiq-nav-footer-raised rule (8px by default).
		expect(kvk).toMatch(/--thematiq-nav-footer-raised: 1;/)
		expect(kvk).not.toMatch(/--thematiq-nav-footer-raise:/)
		expect(kvk).not.toMatch(/\.cn-app-nav__footer-list \{\s*margin-top/)
	})

	it('draws Advanced with the filled cog from the shared sheet', () => {
		const sets = JSON.parse(
			fs.readFileSync(path.join(ROOT, 'token-sets.json'), 'utf8'),
		)
		expect(
			sets.find((set) => set.id === 'kvk').layout.navigation_settings_icon,
		).toBe('filled')
		expect(kvk).not.toMatch(/M12,15\.5A3\.5/)
		const shared = strip(
			fs.readFileSync(
				path.join(ROOT, 'css/navigation-settings-icon-filled.css'),
				'utf8',
			),
		)
		expect(shared).toMatch(
			/\[data-testid='cn-nav-settings'\]\s*> :first-child\s*\.button-vue__icon\s*svg\s*path \{\s*d: path\(\s*'M12,15\.5A3\.5/,
		)
	})
})
