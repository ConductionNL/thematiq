/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Conduction 2026 set draws the workplace bar as the conduction Header
 * board does: cobalt, white text, the open app under a straight 3px white
 * line with square ends, a white search field, an orange create button and a
 * white hexagon for the person. The selected row in the app navigation is
 * the Sidebar board's: cobalt-100 with a straight 3px rail. The set also
 * exposes the kit's motion tokens, zero under `prefers-reduced-motion`.
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const css = read('css/token-overrides/conduction-new.css')
const root = postcss.parse(css)

const declsFor = (test, inMedia = null) => {
	const out = {}
	root.walkRules((rule) => {
		const media = rule.parent.type === 'atrule' ? rule.parent.params : null
		if (media !== inMedia || !test(rule.selector)) {
			return
		}
		rule.walkDecls((d) => {
			out[d.prop] = d.important ? `${d.value} !important` : d.value
		})
	})
	return out
}

const tokenValue = (file, name) => {
	const values = []
	postcss.parse(read(file)).walkDecls(name, (d) => values.push(d.value))
	return values
}

const flat = (value) => value.replace(/\s+/g, ' ')
const ends = (suffix) => (s) => s.endsWith(suffix)
const tokens = declsFor((s) => s === ':root')

describe('conduction-new workplace bar', () => {
	it('paints the bar from the header component tokens, cobalt with white text', () => {
		const bar = declsFor(
			(s) => s === ':root body:not(#body-login) #header:not(#x)',
		)
		expect(bar['background-color']).toBe(
			'var(--conduction-new-bar-background) !important',
		)
		expect(bar['border-bottom']).toBe('0 !important')
		expect(bar['--nldesign-header-icon-filter']).toBe('none')
		expect(tokens['--conduction-new-bar-background']).toBe(
			'var(--nldesign-component-header-background-color)',
		)
		expect(tokens['--conduction-new-bar-ink']).toBe(
			'var(--nldesign-component-header-color)',
		)
		const light = 'css/tokens/conduction-new.css'
		expect(
			tokenValue(light, '--nldesign-component-header-background-color'),
		).toEqual(['var(--c-blue-cobalt)'])
		expect(tokenValue(light, '--nldesign-component-header-color')).toEqual([
			'var(--c-white)',
		])
	})

	it('keeps the site header tokens white for the public bridge', () => {
		const light = 'css/tokens/conduction-new.css'
		expect(tokenValue(light, '--nldesign-color-header-background')).toEqual([
			'var(--c-white)',
		])
	})

	it('sinks the bar to cobalt-800 in the dark file, white text, cobalt-700 hover', () => {
		const dark = 'css/tokens/dark/conduction-new.css'
		expect(
			tokenValue(dark, '--nldesign-component-header-background-color'),
		).toEqual(['#102246', '#102246'])
		expect(tokenValue(dark, '--nldesign-component-header-color')).toEqual([
			'#FFFFFF',
			'#FFFFFF',
		])
		expect(
			tokenValue(dark, '--nldesign-component-header-hover-background-color'),
		).toEqual(['#152D5C', '#152D5C'])
	})

	it('hands the menus that open from the bar the page text back through the shared rule', () => {
		const isMenus = (s) =>
			s.includes(':is(.header-menu__wrapper, .thematiq-quick-add__menu)')
		const shared = {}
		postcss
			.parse(read('css/systems/nldesign/element-overrides.css'))
			.walkRules((rule) => {
				if (isMenus(rule.selector)) {
					rule.walkDecls((d) => {
						shared[d.prop] = d.value
					})
				}
			})
		expect(shared['--nldesign-component-header-color']).toBe(
			'var(--color-main-text)',
		)
		expect(shared.color).toBe('var(--color-main-text)')
		// The set keeps no copy of it.
		expect(declsFor(isMenus)).toEqual({})
	})

	it('draws the pinned apps as their names, quiet, on 6px corners', () => {
		const pin = declsFor(ends('.thematiq-app-pins__pin[data-thematiq-pin]'))
		expect(pin.color).toBe('var(--conduction-new-bar-ink)')
		const pins = declsFor(ends('.thematiq-app-pins'))
		expect(pins['--thematiq-pin-icon-display']).toBe('none')
		expect(pins['--thematiq-pin-name-display']).toBe('inline')
		// The tab is the shared token rule in css/app-menu.css (transparent).
		expect(pins['--thematiq-pin-tab-fixed']).toBe('1')
		expect(pins['--thematiq-pin-tab-height']).toBe('40px')
		expect(pins['--thematiq-pin-tab-radius']).toBe('6px')
		expect(pins['--thematiq-pin-tab-size']).toBe('15px')
		expect(pins['--thematiq-pin-tab-weight']).toBe('500')
		let shared = ''
		postcss.parse(read('css/app-menu.css')).walkAtRules('container', (at) => {
			if (at.params.includes('--thematiq-pin-tab-fixed: 1')) {
				at.walkRules((rule) => {
					if (
						ends('.thematiq-app-pins__pin[data-thematiq-pin]')(
							rule.selector,
						)
					) {
						rule.walkDecls('font-weight', (d) => {
							shared = d.value
						})
					}
				})
			}
		})
		expect(shared).toBe('var(--thematiq-pin-tab-weight, 400)')
	})

	it('draws the open app under a straight 3px line with square ends, in the bar ink', () => {
		const pins = declsFor(ends('#header:not(#x) .thematiq-app-pins'))
		expect(pins['--thematiq-pin-current-rail']).toBe('1')
		expect(pins['--thematiq-pin-current-radius']).toBe('6px 6px 0 0')
		expect(pins['--thematiq-pin-current-rail-width']).toBe(
			'var(--conduction-new-header-current-rail-width)',
		)
		expect(pins['--thematiq-pin-current-rail-color']).toBe(
			'var(--conduction-new-header-current-color)',
		)
		expect(pins['--thematiq-pin-current-ink']).toBe(
			'var(--conduction-new-header-current-color)',
		)
		expect(pins['--thematiq-pin-current-fill']).toBe('transparent')
		expect(pins['--thematiq-pin-current-weight']).toBe('700')
		expect(tokens['--conduction-new-header-current-rail-width']).toBe('3px')
		expect(tokens['--conduction-new-header-current-color']).toBe(
			'var(--conduction-new-bar-ink)',
		)
		// The shared rule draws the rail as an inset shadow, never a border.
		expect(flat(read('css/app-menu.css'))).toContain(
			'box-shadow: inset 0 calc(-1 * var(--thematiq-pin-current-rail-width, 3px)) 0 var(--thematiq-pin-current-rail-color, var(--color-primary-element));',
		)
	})

	it('never draws a pin line with a pseudo-element or a border', () => {
		root.walkRules((rule) => {
			if (!rule.selector.includes('thematiq-app-pins__pin')) {
				return
			}
			rule.walkDecls((d) => {
				expect(d.prop).not.toMatch(/^border-(bottom|block-end)/)
				if (/::?(after|before)/.test(rule.selector)) {
					expect(d.prop).toBe('content')
				}
			})
		})
	})

	it('draws a white search field with a cobalt-600 edge and the create button in coral', () => {
		const field = declsFor((s) =>
			s.includes(
				'.unified-search-menu :is(.header-menu__trigger, .unified-search-input__field)',
			),
		)
		expect(field['background-color']).toBe(
			'var(--thematiq-search-fill) !important',
		)
		expect(field['border-radius']).toBe(
			'var(--thematiq-search-radius) !important',
		)
		expect(tokens['--thematiq-search-fixed']).toBe('1')
		expect(tokens['--thematiq-search-height']).toBe('40px')
		expect(tokens['--thematiq-search-radius']).toBe('6px')
		expect(tokens['--thematiq-search-fill']).toBe(
			'var(--conduction-new-bar-field)',
		)
		expect(tokens['--thematiq-search-border']).toBe(
			'1px solid var(--conduction-new-bar-line)',
		)
		expect(tokens['--conduction-new-bar-field']).toBe('var(--c-white)')
		expect(tokens['--conduction-new-bar-line']).toBe('var(--c-cobalt-600)')
		expect(tokens['--thematiq-quick-add-board']).toBe('1')
		expect(tokens['--thematiq-quick-add-fill']).toBe(
			'var(--conduction-new-bar-create)',
		)
		expect(tokens['--conduction-new-bar-create']).toBe('var(--c-coral-600)')
	})

	it('draws the person as a white hexagon with cobalt initials', () => {
		const avatar = declsFor(ends('.thematiq-user-chip__avatar'))
		expect(avatar['clip-path']).toBe(
			'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)',
		)
		expect(avatar['background-color']).toBe('var(--conduction-new-bar-badge)')
		expect(tokens['--conduction-new-bar-badge-ink']).toBe('var(--c-blue-cobalt)')
	})

	it('centres the person hexagon on a whole pixel inside the chip', () => {
		let chipHeight = NaN
		postcss.parse(read('css/header-workplace.css')).walkRules((rule) => {
			if (rule.selector.endsWith('#header .thematiq-user-chip')) {
				rule.walkDecls('height', (d) => {
					chipHeight = parseInt(d.value, 10)
				})
			}
		})
		const avatarHeight = parseInt(
			declsFor(ends('.thematiq-user-chip__avatar')).height,
			10,
		)
		expect((chipHeight - avatarHeight) % 2).toBe(0)
	})

	it('draws the person hexagon on whole pixels and drops its fill under a picture', () => {
		const avatar = declsFor(ends('.thematiq-user-chip__avatar'))
		expect(parseInt(avatar.width, 10) % 2).toBe(0)
		expect(parseInt(avatar.height, 10) % 2).toBe(0)
		const photo = declsFor(ends('.thematiq-user-chip__avatar--photo'))
		expect(photo['background-color']).toBe('transparent')
	})

	it('rings focus on the bar in orange with a cobalt-900 halo', () => {
		const focus = declsFor(
			(s) => s.endsWith(':focus-visible') && s.includes('#header'),
		)
		expect(focus.outline).toBe(
			'2px solid var(--conduction-new-bar-focus) !important',
		)
		expect(tokens['--conduction-new-bar-focus']).toBe('var(--c-orange-knvb)')
		expect(tokens['--conduction-new-bar-focus-halo']).toBe('var(--c-cobalt-900)')
	})

	it('reads only tokens for its colours', () => {
		expect(css.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/#[0-9a-f]{3,8}\b/i)
	})
})

describe('conduction-new selected navigation row', () => {
	it('names the rail style in the set layout', () => {
		const sets = JSON.parse(read('token-sets.json'))
		const set = sets.find((s) => s.id === 'conduction-new')
		expect(set.layout.navigation_active_style).toBe('rail')
	})

	it('sizes the rail to 3px on cobalt-100, the rail side square', () => {
		expect(tokens['--thematiq-navigation-rail-width']).toBe('3px')
		expect(tokens['--thematiq-navigation-rail-radius']).toBe('0')
		expect(tokens['--thematiq-navigation-rail-background']).toBe(
			'var(--nldesign-component-navigation-active-background-color)',
		)
		expect(
			declsFor((s) => s === "[dir='rtl']")[
				'--thematiq-navigation-rail-radius'
			],
		).toBeUndefined()
		const light = 'css/tokens/conduction-new.css'
		expect(
			tokenValue(
				light,
				'--nldesign-component-navigation-active-background-color',
			),
		).toEqual(['var(--c-cobalt-100)'])
		expect(
			tokenValue(light, '--nldesign-component-navigation-active-color'),
		).toEqual(['var(--c-cobalt-900)'])
	})
})

describe('conduction-new navigation labels', () => {
	it('draws every row as the menu in OpenProject: 15px, regular, cobalt-900', () => {
		expect(tokens['--thematiq-nav-font-size']).toBe('15px')
		for (const token of [
			'--thematiq-nav-font-weight',
			'--thematiq-nav-active-weight',
			'--thematiq-navigation-rail-weight',
		]) {
			expect(tokens[token], token).toBe('400')
		}
		expect(
			tokenValue(
				'css/tokens/conduction-new.css',
				'--nldesign-component-navigation-color',
			),
		).toEqual(['var(--c-cobalt-900)'])
	})

	it('gives the rows an app draws itself the same label', () => {
		expect(tokens['--thematiq-nav-label-uniform']).toBe('1')
		const label = {}
		postcss
			.parse(read('css/systems/nldesign/element-overrides.css'))
			.walkAtRules('container', (at) => {
				if (at.params.includes('--thematiq-nav-label-uniform: 1')) {
					at.walkRules((rule) => {
						label.selector = flat(rule.selector)
						rule.walkDecls((d) => {
							label[d.prop] = [d.value, d.important === true]
						})
					})
				}
			})
		for (const row of [
			'.app-navigation-entry__name',
			'.left-sidebar-button__text',
			'.button-vue--tertiary .button-vue__text',
		]) {
			expect(label.selector).toContain(row)
		}
		expect(label['font-size']).toEqual([
			'var(--thematiq-nav-font-size, 14px)',
			false,
		])
		expect(label['font-weight']).toEqual([
			'var(--thematiq-nav-font-weight, 400)',
			true,
		])
		expect(label.color).toEqual(['var(--color-main-text)', true])
	})
})

describe('conduction-new motion tokens', () => {
	const reduced = declsFor(
		(s) => s === ':root',
		'(prefers-reduced-motion: reduce)',
	)

	it('exposes the kit tempos and easing', () => {
		expect(tokens['--conduction-motion-fast']).toBe('160ms')
		expect(tokens['--conduction-motion-enter']).toBe('320ms')
		expect(tokens['--conduction-motion-stagger']).toBe('50ms')
		expect(tokens['--conduction-motion-stagger-row']).toBe('70ms')
		expect(tokens['--conduction-motion-ambient']).toBe('9s')
		expect(tokens['--conduction-motion-easing']).toBe(
			'cubic-bezier(0.2, 0, 0, 1)',
		)
		expect(tokens['--conduction-motion-ambient-easing']).toBe('ease-in-out')
	})

	it('zeroes every duration under reduced motion', () => {
		const durations = Object.keys(tokens).filter(
			(name) =>
				name.startsWith('--conduction-motion-') && !name.endsWith('easing'),
		)
		expect(durations.length).toBe(5)
		for (const name of durations) {
			expect(reduced[name]).toMatch(/^0m?s$/)
		}
	})
})

describe('conduction-new bar details (Header board)', () => {
	const bar = ':root body:not(#body-login) #header:not(#x)'

	it('asks for the written create button with one word, and the number on the bell', () => {
		expect(tokens['--thematiq-quick-add-labelled']).toBe('1')
		expect(tokens['--thematiq-quick-add-generic-label']).toBe('1')
		expect(tokens['--thematiq-bell-count']).toBe('1')
	})

	it('keeps the board 20px before the emblem and 16px after the account', () => {
		expect(declsFor((s) => s === bar)['padding-inline']).toBe(
			'var(--thematiq-bar-inset-start) 16px !important',
		)
		expect(declsFor((s) => s === bar)['--thematiq-bar-inset-start']).toBe('20px')
		expect(declsFor(ends('.thematiq-user-chip')).padding).toBe('0 6px 0 4px')
	})

	it('draws the mesh as a decorative mask in the bar line colour, right-anchored, behind the controls', () => {
		const mesh = declsFor((s) => s === `${bar}::before`)
		expect(mesh.content).toBe("'' !important")
		expect(mesh['background-color']).toBe('var(--conduction-new-bar-line)')
		expect(mesh['pointer-events']).toBe('none')
		expect(mesh['z-index']).toBe('-1')
		expect(mesh.mask).toBe(
			'var(--conduction-new-bar-mesh) right top / 520px 100% no-repeat',
		)
		const svg = decodeURIComponent(mesh['--conduction-new-bar-mesh'])
		expect(svg).toContain("fill='none'")
		expect(svg).not.toMatch(/gradient|rgba/i)
		// Pointy-top: each hexagon starts at its top vertex.
		expect(svg).toContain(
			"points='0,-16 13.86,-8 13.86,8 0,16 -13.86,8 -13.86,-8'",
		)
	})

	it('writes the bell count in a white hexagon with cobalt ink', () => {
		const count = declsFor(
			ends(
				'.header-menu__trigger[data-thematiq-bell-count]:has(.notification__dot)::after',
			),
		)
		expect(count.content).toBe('attr(data-thematiq-bell-count)')
		expect(count.height).toBe('20px')
		expect(count['min-width']).toBe('18px')
		expect(count.color).toBe('var(--conduction-new-bar-badge-ink)')
		const dot = declsFor(
			ends('.header-menu__trigger:has(.notification__dot)::after'),
		)
		expect(dot['background-color']).toBe('var(--conduction-new-bar-badge)')
		expect(dot['clip-path']).toBe(
			'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)',
		)
	})

	it('draws the app grid as the board hex cluster', () => {
		const grid = declsFor(ends('.app-menu__waffle .dots-grid-icon'))
		expect(grid['--tq-icon']).toContain('M12 1.5 15.5 3.5v4L12 9.5 8.5 7.5v-4Z')
		expect(grid.width).toBe('22px')
	})

	it('writes Nieuw on the coral button through the shared written-button rule', () => {
		// The plus-and-word layout and the phone fold live in
		// css/systems/nldesign/element-overrides.css behind
		// --thematiq-quick-add-labelled-board (quickAddLabelledBoard.spec.js);
		// its defaults are this board's, so the set keeps only the flags.
		expect(
			tokenValue(
				'css/token-overrides/conduction-new.css',
				'--thematiq-quick-add-labelled-board',
			),
		).toContain('1')
		expect(
			declsFor(
				ends('.thematiq-quick-add--labelled .thematiq-quick-add__button'),
			),
		).toEqual({})
	})
})

describe('conduction-new account end (Header board, 390px)', () => {
	it('spaces the end of the bar as the board: 4px gaps, the divider 8px clear', () => {
		expect(declsFor(ends('#header:not(#x) .header-end')).gap).toBe('4px')
		expect(
			declsFor(ends('.header-end > :has(+ #user-menu)::after'))[
				'margin-inline'
			],
		).toBe('8px')
	})

	it('hangs the account menu under the account on a phone, on the bar 16px end line', () => {
		const sheet = declsFor(
			ends('#user-menu .header-menu__wrapper'),
			'(max-width: 512px)',
		)
		expect(sheet.top).toBe('var(--header-height) !important')
		expect(sheet['inset-inline']).toBe('auto 16px !important')
		expect(sheet.width).toBe('min(320px, calc(100vw - 32px)) !important')
		expect(
			declsFor(ends('#user-menu .header-menu__carret'), '(max-width: 512px)')
				.display,
		).toBe('none !important')
	})
})

describe('conduction-new launchpad board hairline', () => {
	it('frames a launchpad card in cobalt-200, cobalt-600 in both dark selectors (boards conduction/Lp*)', () => {
		expect(tokens['--conduction-new-board-hairline']).toBe('var(--c-cobalt-200)')
		const dark = []
		root.walkDecls('--conduction-new-board-hairline', (d) => {
			if (d.parent.selector !== ':root') {
				dark.push(d.value)
			}
		})
		expect(dark).toEqual(['var(--c-cobalt-600)', 'var(--c-cobalt-600)'])
		// nextcloud-vue sets the token on .cn-look-board, so the set hands it over there.
		expect(
			declsFor((s) => s === ':root body .cn-look-board')[
				'--cn-board-hairline'
			],
		).toBe('var(--conduction-new-board-hairline)')
	})
})

describe('conduction-new detail side-card heading', () => {
	it('titles a side card 16px / 700 in cobalt-900, cobalt-100 in both dark selectors (board conduction/PqCustomer)', () => {
		expect(tokens['--conduction-new-board-side-heading-ink']).toBe(
			'var(--c-cobalt-900)',
		)
		const dark = []
		root.walkDecls('--conduction-new-board-side-heading-ink', (d) => {
			if (d.parent.selector !== ':root') {
				dark.push(d.value)
			}
		})
		expect(dark).toEqual(['var(--c-cobalt-100)', 'var(--c-cobalt-100)'])
		const board = declsFor((s) => s === ':root body .cn-look-board')
		expect(board['--cn-board-side-heading-size']).toBe('16px')
		expect(board['--cn-board-side-heading-weight']).toBe('700')
		expect(board['--cn-board-side-heading-color']).toBe(
			'var(--conduction-new-board-side-heading-ink)',
		)
	})
})

describe('conduction-new launchpad Today light card label', () => {
	it('sets the label in the mono face, cobalt-400, cobalt-300 in both dark selectors (board conduction/LpToday)', () => {
		expect(tokens['--today-first-mono']).toBe(
			'var(--conduction-typography-font-family-code)',
		)
		expect(tokens['--today-first-label']).toBe('var(--c-cobalt-400)')
		const dark = []
		root.walkDecls('--today-first-label', (d) => {
			if (d.parent.selector !== ':root') {
				dark.push(d.value)
			}
		})
		expect(dark).toEqual(['var(--c-cobalt-300)', 'var(--c-cobalt-300)'])
	})
})

describe('conduction-new launchpad card title mark', () => {
	const title =
		':root body .cn-look-board .launchpad-container .cn-widget-wrapper--nc-dashboard .cn-widget-wrapper__title'
	it('draws a 12 by 14 KNVB-orange hex 10px before the title of a card that needs action', () => {
		const flatSel = (s) => s.replace(/\s+/g, ' ')
		const row = declsFor((s) => flatSel(s) === title)
		expect(row.display).toBe('flex')
		expect(row.gap).toBe('10px')
		// Only on a card that needs the reader's action (Ruben, 20 Dec 2026).
		expect(declsFor((s) => flatSel(s) === `${title}::before`)).toEqual({})
		const gated = [
			':root body .cn-look-board .launchpad-container .cn-widget-wrapper--nc-dashboard.cn-widget-wrapper--needs-action .cn-widget-wrapper__title::before',
			':root body .cn-look-board .launchpad-container .launchpad-widget--needs-action .cn-widget-wrapper--nc-dashboard .cn-widget-wrapper__title::before',
		].join(', ')
		const mark = declsFor((s) => flatSel(s).replace(/,\s*/g, ', ') === gated)
		expect([mark.width, mark.height]).toEqual(['12px', '14px'])
		expect(mark.background).toBe('var(--c-orange-knvb)')
		expect(mark.content).toBe("''")
		expect(mark['clip-path']).toBe(
			'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)',
		)
	})
})
