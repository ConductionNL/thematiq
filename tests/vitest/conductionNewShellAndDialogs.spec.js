/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Conduction 2026 set draws the full-bleed shell, the app navigation's
 * 44px primary button and the dialog chrome of the design-system boards
 * Shell, Sidebar and Dialog (design-system PR #1511).
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

// conduction-new's own overrides plus the shared full-bleed shell it opts
// into ("shell": "full-bleed" in token-sets.json), which loads before them.
const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../' + file), 'utf8')
const css =
	read('css/shell-full-bleed.css')
	+ '\n'
	+ read('css/token-overrides/conduction-new.css')
const tokenSets = JSON.parse(read('token-sets.json'))
const sets = Array.isArray(tokenSets) ? tokenSets : Object.values(tokenSets)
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
	it('opts into the shared full-bleed shell, as officeeu does', () => {
		const shell = (id) => sets.find((set) => set && set.id === id)?.shell
		expect(shell('conduction-new')).toBe('full-bleed')
		expect(shell('officeeu')).toBe('full-bleed')
	})

	it('is full bleed: no body container margin or radius', () => {
		const d = declsFor((s) => s === 'body:not(#body-login)')
		expect(d['--body-container-margin']).toBe('0px')
		expect(d['--body-container-radius']).toBe('0px')
	})

	it('squares the navigation and the content', () => {
		expect(
			declsFor((s) => s.includes('#app-navigation-vue.app-navigation'))[
				'border-radius'
			],
		).toBe('0')
		expect(
			declsFor((s) => s.includes('#app-content-vue'))['border-radius'],
		).toBe('0')
	})

	it('draws the navigation column edge on the outer box when the id sits on the inner nav', () => {
		// Nextcloud 33+: div.app-navigation > nav#app-navigation-vue.app-navigation__content.
		const d = declsFor((s) =>
			s.includes('.app-navigation:has(> #app-navigation-vue)'),
		)
		expect(d['border-inline-end']).toMatch(
			/var\(--thematiq-shell-nav-border-color, var\(--color-border\)\)/,
		)
		expect(
			declsFor((s) => s === ':root')['--thematiq-shell-nav-border-color'],
		).toBe('var(--conduction-new-board-hairline)')
	})

	it('draws the navigation captions as the Sidebar board eyebrow', () => {
		const d = declsFor((s) => s === ':root')
		expect(d['--thematiq-nav-caption-fixed']).toBe('1')
		expect(d['--thematiq-nav-caption-eyebrow']).toBe('1')
		expect(d['--thematiq-nav-caption-size']).toBe('11px')
		expect(d['--thematiq-nav-caption-weight']).toBe('500')
		expect(d['--thematiq-nav-caption-tracking']).toBe('0.08em')
		expect(d['--thematiq-nav-caption-color']).toBe('var(--c-cobalt-400)')
		expect(d['--thematiq-nav-caption-inset']).toBe('12px')
		expect(d['--thematiq-nav-caption-family']).toBe(
			'var(--conduction-typography-font-family-code)',
		)
		const scopes = postcss.parse(read('css/component-scopes.css'))
		let eyebrow = null
		scopes.walkAtRules('container', (at) => {
			if (at.params.includes('--thematiq-nav-caption-eyebrow: 1')) {
				eyebrow = at.toString()
			}
		})
		expect(eyebrow).toMatch(
			/padding-inline: var\(--thematiq-nav-caption-inset, 0\)/,
		)
		expect(eyebrow).toMatch(
			/font-family: var\(--thematiq-nav-caption-family, inherit\)/,
		)
	})

	it('sets the board-look page title at 30px with -0.02em tracking', () => {
		const d = declsFor((s) =>
			s.includes('.cn-look-board .cn-page-header .cn-page-header__title'),
		)
		expect(d['font-size']).toBe('30px')
		expect(d['letter-spacing']).toBe('-0.02em')
		const detail = declsFor((s) =>
			s.includes('.cn-look-board .cn-detail-page__title'),
		)
		expect(detail['font-size']).toBe('30px')
	})

	it('sets no max-width on the content', () => {
		expect(
			declsFor((s) => s.includes('#app-content-vue'))['max-width'],
		).toBeUndefined()
	})

	it('insets the primary button 12px and makes it 44px tall', () => {
		const wrap = (s) =>
			s.endsWith('.app-navigation-new, .cn-app-nav__primary-action)')
		expect(declsFor(wrap)['margin']).toBe('16px 12px 24px')
		// Height and radius come from the shared rule behind the flag
		// (tests/vitest/navNewSized.spec.js); the set sets the tokens.
		const tokens = declsFor((s) => s === ':root')
		expect(tokens['--thematiq-nav-new-sized']).toBe('1')
		expect(tokens['--thematiq-nav-new-height']).toBe('44px')
		expect(tokens['--thematiq-nav-new-radius']).toBe('6px')
	})

	it('draws navigation entries with a 6px corner and 12px in, through the shared row rule', () => {
		const root = declsFor((s) => s === ':root')
		expect(root['--thematiq-nav-radius']).toBe('6px')
		expect(root['--thematiq-nav-active-radius']).toBe('0 6px 6px 0')
		// The inset and the row lock are shared rules in workplace-layout.css
		// (tests/vitest/navListInsetAndRowLock.spec.js); the set sets tokens.
		expect(root['--thematiq-nav-locked']).toBe('1')
		expect(root['--thematiq-nav-list-inset']).toBe('12px')
		const list = declsFor((s) =>
			s.endsWith('.app-navigation__list, .app-navigation-list)'),
		)
		expect(list['padding-inline']).toBeUndefined()
	})

	it('draws the backdrop as a cobalt-900 layer at 0.6 opacity, not an rgba fill', () => {
		// The mask is cleared through the shared dialog token (theme.css).
		expect(declsFor((s) => s === ':root')['--thematiq-dialog-backdrop']).toBe(
			'transparent',
		)
		const d = declsFor((s) => s === '.modal-mask::before')
		expect(d['opacity']).toBe('0.6')
		expect(d['background']).toBe('var(--conduction-color-text-strong)')
	})

	const both = (suffix) => (s) =>
		s.includes(`.modal-container .modal-container__close${suffix},`)
		&& s.includes(`.cn-dialog-header .cn-dialog-header__close${suffix}`)

	it('draws the close button as a plain 44px X, in NcModal and the CnDialog header', () => {
		const d = declsFor(
			(s) =>
				s
				=== ':root .modal-container .modal-container__close,\n:root .cn-dialog-header .cn-dialog-header__close',
		)
		expect(d['width']).toBe('44px')
		expect(d['height']).toBe('44px')
		expect(d['background']).toBe('transparent')
		expect(d['border']).toBe('0')
	})

	it('has no hex on the close button: no clip-path and no pseudo-element ring', () => {
		const rules = []
		root.walkRules((rule) => {
			if (/__close/.test(rule.selector)) rules.push(rule)
		})
		expect(rules.length).toBeGreaterThan(0)
		for (const rule of rules) {
			expect(rule.selector).not.toMatch(/::(before|after)/)
			rule.walkDecls((decl) => {
				expect(decl.prop).not.toBe('clip-path')
			})
		}
	})

	it('gives the close button one ring, on :focus-visible only', () => {
		const ring = declsFor(both(':focus-visible'))
		expect(ring['outline']).toBe('2px solid currentcolor')
		expect(ring['box-shadow']).toBe('none')
		const plain = declsFor(both(':focus'))
		expect(plain['outline']).toBe('none')
		expect(plain['box-shadow']).toBe('none')
	})
})
