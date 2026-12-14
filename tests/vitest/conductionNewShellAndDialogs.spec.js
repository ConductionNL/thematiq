/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Conduction 2026 set draws the full-bleed shell, the app navigation's
 * 44px primary button and the dialog chrome of the design-system boards
 * Shell, Sidebar and Dialog (design-system PR #1511).
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const css = fs.readFileSync(path.resolve(__dirname, '../../css/token-overrides/conduction-new.css'), 'utf8')
const root = postcss.parse(css)

const declsFor = (test) => {
	const out = {}
	root.walkRules((rule) => {
		if (!test(rule.selector)) {
			return
		}
		rule.walkDecls((d) => {
			out[d.prop] = d.value
		})
	})
	return out
}

describe('conduction-new shell, navigation button and dialogs', () => {
	it('is full bleed: no body container margin or radius', () => {
		const d = declsFor((s) => s === 'body:not(#body-login)')
		expect(d['--body-container-margin']).toBe('0px')
		expect(d['--body-container-radius']).toBe('0px')
	})

	it('squares the navigation and the content', () => {
		expect(declsFor((s) => s.includes('#app-navigation-vue.app-navigation'))['border-radius']).toBe('0')
		expect(declsFor((s) => s.includes('#app-content-vue'))['border-radius']).toBe('0')
	})

	it('sets no max-width on the content', () => {
		expect(declsFor((s) => s.includes('#app-content-vue'))['max-width']).toBeUndefined()
	})

	it('insets the primary button 12px and makes it 44px tall', () => {
		expect(declsFor((s) => s.endsWith('.app-navigation-new'))['margin']).toBe('16px 12px 24px')
		const b = declsFor((s) => s.endsWith('.app-navigation-new .button-vue'))
		expect(b['height']).toBe('44px')
		expect(b['border-radius']).toBe('6px')
	})

	it('draws the backdrop as a cobalt-900 layer at 0.6 opacity, not an rgba fill', () => {
		expect(declsFor((s) => s === '.modal-mask')['background-color']).toBe('transparent')
		const d = declsFor((s) => s === '.modal-mask::before')
		expect(d['opacity']).toBe('0.6')
		expect(d['background']).toBe('var(--conduction-color-text-strong)')
	})

	it('draws the close button as a 36px square with radius 6', () => {
		const d = declsFor((s) => s === ':root .modal-container .modal-container__close')
		expect(d['width']).toBe('36px')
		expect(d['height']).toBe('36px')
		expect(d['border-radius']).toBe('6px')
	})

	it('gives the close button the kit focus ring', () => {
		const d = declsFor((s) => s.endsWith('.modal-container__close:focus-visible'))
		expect(d['outline']).toBe('2px solid var(--conduction-color-focus-ring)')
		expect(d['box-shadow']).toBe('0 0 0 4px var(--conduction-color-text-strong)')
	})
})
