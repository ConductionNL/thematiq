/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Conduction 2026 set draws the notifications panel as the design-system
 * boards conduction/Notifications* do (PR #1510), as far as CSS on the
 * notifications app's markup allows.
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const root = postcss.parse(
	fs.readFileSync(
		path.resolve(__dirname, '../../css/token-overrides/conduction-new.css'),
		'utf8',
	),
)

// The row layout is the shared rules in the nldesign element overrides; the brand stays
// in the set's own file.
const shared = postcss.parse(
	fs.readFileSync(
		path.resolve(__dirname, '../../css/systems/nldesign/element-overrides.css'),
		'utf8',
	),
)

const declsFor = (test, media = null, sheets = [root, shared]) => {
	const out = {}
	sheets.forEach((sheet) => walk(sheet, test, media, out))
	return out
}

const walk = (root, test, media, out) => {
	root.walkRules((rule) => {
		const m =
			rule.parent.type === 'atrule' && rule.parent.name === 'media'
				? rule.parent.params
				: null
		if (m !== media || !test(rule.selector)) {
			return
		}
		rule.walkDecls((d) => {
			out[d.prop] = d.value
		})
	})
}

const ends = (tail) => (s) => s.includes('#notifications') && s.endsWith(tail)

describe('conduction-new notifications panel', () => {
	it('is a 408px panel with a hairline and a 10px radius', () => {
		// The panel's geometry is the shared rule in component-scopes.css reading
		// these tokens; the set only holds their values.
		const tokens = {}
		root.walkDecls(/^--thematiq-notification-panel-/, (d) => {
			tokens[d.prop] = d.value
		})
		expect(tokens['--thematiq-notification-panel-width']).toBe('408px')
		expect(tokens['--thematiq-notification-panel-radius']).toBe('10px')
		expect(tokens['--thematiq-notification-panel-shadow']).toBe('none')
		const scopes = postcss.parse(
			fs.readFileSync(
				path.resolve(__dirname, '../../css/component-scopes.css'),
				'utf8',
			),
		)
		const d = declsFor(ends('.header-menu__wrapper'), null, [scopes])
		expect(d.width).toContain('--thematiq-notification-panel-width')
		// nldesign gives everything under .header-menu the brand radius with
		// !important; the panel's own rule there must read the tokens, or the
		// 10px never renders (it drew 6px on NC 35).
		const nl = declsFor(ends('.header-menu__wrapper'))
		expect(nl['border-radius']).toContain('--thematiq-notification-panel-radius')
		expect(
			declsFor(ends('.header-menu__wrapper'), '(max-width: 719px)')[
				'border-radius'
			],
		).toContain('--thematiq-notification-sheet-radius')
		expect(d.border).toBe('1px solid var(--color-border)')
	})

	it('draws a hex pointer and a pressed bell', () => {
		expect(
			declsFor(ends('.header-menu__wrapper::before'))['clip-path'],
		).toContain('polygon')
		expect(declsFor(ends("[aria-expanded='true']"))['background-color']).toBe(
			'var(--conduction-new-bar-hover) !important'.replace(' !important', ''),
		)
	})

	it('draws the app icon as a 36 by 41 cobalt hex', () => {
		const d = declsFor(ends('.notification-subject > .image'))
		expect(d.width).toBe('36px')
		expect(d.height).toBe('41px')
		expect(d['background-color']).toBe('var(--c-blue-cobalt)')
	})

	it('lays the real markup out as subject and message | time and dismiss', () => {
		// NC 34: li.notification > div.notification-heading (first) > .notification-subject
		expect(
			declsFor((s) => s.endsWith('#notifications .notification')).display,
		).toBe('grid')
		expect(declsFor(ends('.notification-subject'))['grid-column']).toBe('1')
		expect(declsFor(ends('.notification-heading'))['grid-column']).toBe('2')
		expect(declsFor(ends('.notification-full-message'))['grid-column']).toBe('1')
		expect(declsFor(ends('a.notification-subject::after')).inset).toBe('0')
	})

	it('shows the dismiss cross on hover or focus beside the time', () => {
		expect(
			declsFor((s) =>
				s.endsWith('#notifications .notification-dismiss-button'),
			).opacity,
		).toBe('0')
		expect(
			declsFor((s) =>
				s.includes(
					':is(:hover, :focus-within) .notification-dismiss-button',
				),
			).opacity,
		).toBe('1')
	})

	it("sets the time in the app's own font", () => {
		expect(declsFor(ends('.notification-heading'))['font-family']).toBe(
			'inherit',
		)
	})

	it('turns the panel into a sheet on a phone with the cross always there', () => {
		const m = '(max-width: 719px)'
		// The sheet's place, width and hidden pointer are the shared rules in
		// component-scopes.css; the set only holds its corner token.
		const scopes = postcss.parse(
			fs.readFileSync(
				path.resolve(__dirname, '../../css/component-scopes.css'),
				'utf8',
			),
		)
		const tokens = {}
		root.walkDecls('--thematiq-notification-sheet-radius', (d) => {
			tokens[d.prop] = d.value
		})
		expect(tokens['--thematiq-notification-sheet-radius']).toBe('0 0 12px 12px')
		expect(
			declsFor(ends('.header-menu__wrapper'), m, [scopes])['border-radius'],
		).toContain('--thematiq-notification-sheet-radius')
		expect(
			declsFor(ends('.header-menu__wrapper'), m, [scopes])['inset-inline'],
		).toBe('8px')
		expect(
			declsFor(ends('.header-menu__wrapper::before'), m, [scopes]).display,
		).toBe('none')
		expect(
			declsFor((s) => s.endsWith('.notification-dismiss-button'), m).opacity,
		).toBe('1')
	})

	it('enters through the shared motion token, the set only names the motion', () => {
		// The shared rule reads the token and defaults to no motion, so a set
		// without the token keeps the panel as Nextcloud opens it.
		expect(
			declsFor(ends('.header-menu__wrapper'), null, [shared]).animation,
		).toBe('var(--thematiq-notification-panel-enter, none)')
		const keyframes = []
		shared.walkAtRules('keyframes', (a) => keyframes.push(a.params))
		expect(keyframes).toContain('thematiq-menu-enter')
		const tokens = {}
		root.walkDecls('--thematiq-notification-panel-enter', (d) => {
			tokens[d.prop] = d.value.replace(/\s+/g, ' ')
		})
		expect(tokens['--thematiq-notification-panel-enter']).toBe(
			'thematiq-menu-enter var(--conduction-motion-enter) var(--conduction-motion-easing) both',
		)
		// The set itself animates nothing on the panel any more.
		expect(declsFor(ends('.header-menu__wrapper'), null, [root]).animation).toBe(
			undefined,
		)
	})

	it('has no motion under prefers-reduced-motion', () => {
		expect(
			declsFor(
				ends('.header-menu__wrapper'),
				'(prefers-reduced-motion: reduce)',
			).animation,
		).toBe('none')
	})
})
