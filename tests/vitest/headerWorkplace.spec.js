/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * css/header-workplace.css lays the bar out as the DqHeader board: the search
 * field centred, the bell and the contacts menu as 44px round buttons, a
 * divider before the person.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')

/**
 * The declarations of every rule whose selector list holds `selector`,
 * outside media queries unless `media` names one.
 *
 * @param {string} selector The selector, as written in the sheet.
 * @param {string} [media] The media query params, when the rule sits in one.
 * @param {string} [sheet] The stylesheet, relative to the app.
 * @return {Record<string, string>} The merged declarations.
 */
function declsOf(selector, media = '', sheet = 'css/header-workplace.css') {
	const decls = {}
	const css = fs.readFileSync(path.join(ROOT, sheet), 'utf8')
	postcss.parse(css).walkRules((rule) => {
		const inMedia = rule.parent?.type === 'atrule' ? rule.parent.params : ''
		if (inMedia !== media) {
			return
		}
		const selectors = rule.selectors.map((s) => s.replace(/\s+/g, ' ').trim())
		if (!selectors.includes(selector)) {
			return
		}
		rule.walkDecls((d) => {
			decls[d.prop] =
				d.value.replace(/\s+/g, ' ') + (d.important ? ' !important' : '')
		})
	})
	return decls
}

const BAR = 'body:not(#body-login) #header'

describe('the DqHeader bar', () => {
	it('pads the bar 14px at the start and 20px at the end, without gaps between its parts', () => {
		expect(declsOf(BAR)).toMatchObject({
			gap: '0',
			'padding-inline': 'var(--thematiq-bar-inset-start, 14px) 20px',
		})
	})

	it('ends the brand divider on the navigation edge, from one width token', () => {
		// A set may still size the brand block itself (officeeu: auto, ending
		// at the app name); every other set ends it on the navigation edge.
		expect(declsOf(BAR + ' a.thematiq-brand').width).toMatch(
			/^var\(\s*--thematiq-brand-width,\s*calc\(\s*var\(--thematiq-app-navigation-width, 264px\) - var\(--thematiq-bar-inset-start, 14px\) - 13px\s*\)\s*\)$/,
		)
		expect(declsOf(BAR + ' .thematiq-brand-host')).toMatchObject({ gap: '12px' })
		expect(declsOf(BAR + ' .thematiq-brand__divider')).toMatchObject({
			width: '1px',
		})
	})

	it('centres a 560px search field in the bar, and lets it follow the grid on a narrow screen', () => {
		expect(declsOf(`${BAR} .unified-search-menu`)).toMatchObject({
			position: 'absolute',
			'inset-inline-start': 'calc(50% - 283px)',
			width: '560px',
		})
		expect(
			declsOf(`${BAR} .unified-search-menu`, '(max-width: 1240px)'),
		).toMatchObject({
			position: 'static',
			'max-width': '560px',
		})
	})

	it('keeps the bar on one row', () => {
		expect(declsOf(BAR)['flex-wrap']).toBe('nowrap')
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-the-field-leaves-the-absolute-centre
	it('puts the create button directly right of the search, the pair in the flow of the bar', () => {
		expect(
			declsOf(`${BAR} .unified-search-menu:has(+ .thematiq-quick-add)`),
		).toMatchObject({
			position: 'static',
			'margin-inline': 'auto 8px',
		})
		expect(
			declsOf(`${BAR} :where(.unified-search-menu) + .thematiq-quick-add`),
		).toMatchObject({ 'margin-inline-end': 'auto' })
		expect(
			declsOf(
				`:root ${BAR}:not(#x) .thematiq-quick-add`,
				'',
				'css/header-hairline.css',
			),
		).toEqual({ 'margin-inline': '0' })
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-the-pair-is-centred-on-nextcloud-35-too
	it('gives the Nextcloud 35 centre column the room between the start and the bell when it holds the pair', () => {
		// The end column keeps `flex: 1 1 auto`; 1000 to 1 leaves it its content.
		expect(declsOf(`${BAR} .header-center:has(> .thematiq-quick-add)`)).toEqual({
			flex: '1e3 1 auto',
		})
		expect(declsOf(`${BAR} .header-end`).flex).toBe('1 1 auto')
	})

	it('shows the contacts menu and draws the bell and the contacts as 44px round buttons', () => {
		expect(declsOf(`${BAR} .header-end > #contactsmenu`).display).toBe('flex')
		const button = declsOf(`${BAR} #contactsmenu .header-menu__trigger`)
		expect(button).toMatchObject({
			width: '44px !important',
			height: '44px !important',
			'border-radius': 'var(--thematiq-icon-radius, 22px) !important',
		})
		const bell = declsOf(`${BAR} #notifications .header-menu__trigger`)
		bell['border-radius'] = bell['border-radius'].replace(/\( | \)/g, (m) =>
			m.trim(),
		)
		expect(bell).toEqual({
			...button,
			'border-radius':
				'var(--thematiq-bell-radius, var(--thematiq-icon-radius, 22px)) !important',
		})
	})

	// @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-shape-applies-to-every-icon-of-the-apps-menu-and-the-top-bar-req-tqms-001
	it('gives the bell and the contacts menu the hover, focus, active and open background of the bar', () => {
		;['#notifications', '#contactsmenu'].forEach((id) => {
			;[
				`${BAR} ${id} .header-menu__trigger:hover`,
				`${BAR} ${id} .header-menu__trigger:focus-visible`,
				`${BAR} ${id} .header-menu__trigger:active`,
				`${BAR} ${id} .header-menu--opened .header-menu__trigger`,
				`${BAR} ${id}.header-menu--opened .header-menu__trigger`,
			].forEach((selector) => {
				expect(declsOf(selector)['background-color'], selector).toBe(
					'var( --thematiq-bar-raised, var(--color-background-hover) ) !important',
				)
			})
			expect(
				declsOf(`${BAR} ${id} .header-menu__trigger:focus-visible`).outline,
			).toMatch(/^2px solid var\(--nldesign-color-primary/)
		})
		;[
			`${BAR} .thematiq-quick-add__button:hover`,
			`${BAR} .thematiq-quick-add__button:focus-visible`,
			`${BAR} .thematiq-quick-add__button:active`,
		].forEach((selector) => {
			expect(declsOf(selector).background, selector).toBe(
				'var(--color-background-hover)',
			)
		})
	})

	it('draws the divider before the person, after whichever control comes last', () => {
		expect(
			declsOf(`${BAR} .header-end > :has(+ #user-menu)::after`),
		).toMatchObject({
			width: '1px',
			height: '28px',
			'margin-inline': '12px 6px',
			'background-color': 'var(--color-border)',
		})
	})

	it('keeps the words of the person in a 150px column, the name and the role each ending in an ellipsis', () => {
		// Board zuidwaard/Header: with six titled pins and a written create
		// button, a long role must not push the field under 160px or fold a pin.
		expect(declsOf('#header .thematiq-user-chip__text')).toMatchObject({
			'max-width': '150px',
			'min-width': '0',
		})
		for (const line of ['name', 'role']) {
			expect(declsOf(`#header .thematiq-user-chip__${line}`)).toMatchObject({
				'max-width': '100%',
				overflow: 'hidden',
				'text-overflow': 'ellipsis',
				'white-space': 'nowrap',
			})
		}
	})

	it("reads the brand block in the bar in the light bar's muted text and border colours", () => {
		// Important: the nldesign theme forces the header colour on `#header *`.
		expect(declsOf(`${BAR} .cn-brand-bar__caption`).color).toBe(
			'var(--color-text-maxcontrast) !important',
		)
		expect(declsOf(`${BAR} .cn-brand-bar__divider`).background).toBe(
			'var(--color-border)',
		)
	})

	// @spec openspec/specs/workplace-header-brand/spec.md#scenario-files-before-the-script-runs
	it('draws the logo and the bold app name before the apps grid until the brand script ran', () => {
		// @spec openspec/specs/workplace-header-brand/spec.md
		const FALLBACK = `${BAR}:not([data-thematiq-brand]):not(:has(> .cn-brand-bar-host))`
		expect(declsOf(`${FALLBACK} #nextcloud`).display).toBe('flex !important')
		const current = declsOf(`${FALLBACK} .app-menu__current-app`)
		expect(current.display).toBe('inline-flex !important')
		expect(current.order).toBe('-1')
		expect(
			declsOf(`${FALLBACK} .app-menu__current-app-name`)['font-weight'],
		).toBe('700 !important')
	})

	// @spec openspec/specs/workplace-header-brand/spec.md#scenario-dossiq-keeps-one-brand
	it("keeps Nextcloud's logo and app name hidden when the bar holds nextcloud-vue's brand", () => {
		// @spec openspec/specs/workplace-header-brand/spec.md
		expect(declsOf(`${BAR} #nextcloud`).display).toBe('none !important')
		expect(declsOf(`${BAR} .app-menu__current-app`).display).toBe(
			'none !important',
		)
		// Every rule that shows them again steps back for a bar brand.
		const css = fs.readFileSync(
			path.join(ROOT, 'css/header-workplace.css'),
			'utf8',
		)
		const reshow = []
		postcss.parse(css).walkRules((rule) => {
			rule.selectors.forEach((selector) => {
				if (
					/#nextcloud|\.app-menu__current-app\b/.test(selector)
					&& rule.some((d) => d.prop === 'display' && d.value !== 'none')
					&& !selector.includes(':not(:has(> .cn-brand-bar-host))')
				) {
					reshow.push(selector.replace(/\s+/g, ' '))
				}
			})
		})
		expect(reshow).toEqual([])
	})

	it("keeps Nextcloud's fallback brand while only the app navigation carries a brand", () => {
		// @spec openspec/specs/workplace-header-brand/spec.md#requirement-every-page-falls-back-to-nextclouds-logo-and-name-req-tqwh-005
		const css = fs.readFileSync(
			path.join(ROOT, 'css/header-workplace.css'),
			'utf8',
		)
		expect(css).not.toContain(':has(.cn-app-nav__brand)')
		expect(
			declsOf(
				`${BAR}:not([data-thematiq-brand]):not(:has(> .cn-brand-bar-host)) .app-menu__current-app-name`,
			)['font-weight'],
		).toBe('700 !important')
	})

	it('keeps the bar inside a phone screen (LpMobile)', () => {
		expect(
			declsOf(
				'body:not(#body-login) #header a.thematiq-brand',
				'(max-width: 512px)',
			).width,
		).toBe('auto')
		expect(
			declsOf(
				'body:not(#body-login) #header .thematiq-brand__caption',
				'(max-width: 512px)',
			).display,
		).toBe('none')
		expect(
			declsOf(
				'body:not(#body-login) #header .header-end > #user-menu',
				'(max-width: 512px)',
			).flex,
		).toBe('none')
		expect(
			declsOf(
				'body:not(#body-login) #header .thematiq-brand__text',
				'(max-width: 420px)',
			),
		).toMatchObject({ position: 'absolute', 'clip-path': 'inset(50%)' })
		// Clipped, not display:none: the words name the link (axe link-name).
		expect(
			declsOf(
				'body:not(#body-login) #header .thematiq-brand__text',
				'(max-width: 420px)',
			).display,
		).toBeUndefined()
		expect(
			declsOf(
				'body:not(#body-login) #header .thematiq-brand__divider',
				'(max-width: 420px)',
			).display,
		).toBe('none')
	})
})

// @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-lays-the-bar-out-as-dqheader
describe("an app's own search in the bar (REVIEW-THEMATIQ 18)", () => {
	it('hides the global field while the local search bar is open', () => {
		expect(
			declsOf(
				`${BAR} .unified-search-menu:has(.local-unified-search--open) .unified-search-input`,
			).display,
		).toBe('none !important')
	})

	it("lets the open local search bar take the field's width", () => {
		expect(declsOf(`${BAR} .local-unified-search--open`)).toMatchObject({
			'--local-search-width': '100%',
			flex: '1 1 auto',
			'min-width': '0',
		})
	})
})

// @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-shape-applies-to-every-icon-of-the-apps-menu-and-the-top-bar-req-tqms-001
describe('the menu shape on every icon of the bar and the menu', () => {
	const MENU = 'css/app-menu.css'
	const SQUARE = ":root[data-thematiq-shape='square']"
	const POPOVER = 'body:not(#body-login) .app-menu__popover-base'

	it("sets the radius variable under the square root only, to the menu icons' radius", () => {
		expect(declsOf(SQUARE, '', MENU)).toEqual({
			'--thematiq-icon-radius': 'var(--border-radius-element, 8px)',
		})
		const css = fs.readFileSync(path.join(ROOT, MENU), 'utf8')
		const setters = []
		postcss.parse(css).walkDecls('--thematiq-icon-radius', (d) => {
			setters.push(d.parent.selector)
		})
		expect(setters).toEqual([SQUARE])
	})

	it('gives the app icons in the menu the square under the square root', () => {
		expect(declsOf(`${SQUARE} ${POPOVER} .app-item__circle`, '', MENU)).toEqual({
			'border-radius': 'var(--thematiq-icon-radius)',
		})
	})

	it('keeps every other icon round without the variable', () => {
		const round = [
			[MENU, `${POPOVER} .thematiq-app-menu__create-icon`, '50%'],
			[
				MENU,
				`${POPOVER} .thematiq-app-menu__external .app-item__circle`,
				'50%',
			],
			[
				MENU,
				'body:not(#body-login) .thematiq-app-pins__ghost > .thematiq-app-pins__icon',
				'50%',
			],
			[
				undefined,
				`${BAR} #notifications .header-menu__trigger`,
				'22px !important',
			],
			[
				undefined,
				`${BAR} #contactsmenu .header-menu__trigger`,
				'22px !important',
			],
			[undefined, `${BAR} .thematiq-quick-add__button`, '22px'],
			[undefined, `${BAR} .thematiq-quick-add__mark`, '50%'],
			[
				undefined,
				`${BAR}[data-thematiq-user-chip] #user-menu > .header-menu__trigger`,
				'24px !important',
			],
		]
		round.forEach(([sheet, selector, radius]) => {
			const value = radius.replace(' !important', '')
			const important = radius.endsWith('!important') ? ' !important' : ''
			const own = `var(--thematiq-icon-radius, ${value})`
			expect(
				declsOf(selector, '', sheet)['border-radius'].replace(
					/\( | \)/g,
					(m) => m.trim(),
				),
				selector,
			).toBe(
				`${selector.endsWith('#notifications .header-menu__trigger') ? `var(--thematiq-bell-radius, ${own})` : own}${important}`,
			)
		})
	})

	it('squares the other icon buttons at the end of the bar, the search field excepted', () => {
		const decls = declsOf(
			`${SQUARE} ${BAR} .header-end .header-menu__trigger:not(.unified-search-menu *)`,
			'',
			MENU,
		)
		expect(decls).toEqual({
			'border-radius': 'var(--thematiq-icon-radius) !important',
		})
		expect(
			declsOf(
				`${SQUARE} ${BAR} .header-end .button-vue--icon-only:not(.unified-search-menu *)`,
				'',
				MENU,
			),
		).toEqual(decls)
	})
})

/*
 * Nextcloud 35 draws the search as `.unified-search-input__field` with its
 * magnifier and label centred over it and a Ctrl K hint; the workplace bar and
 * every set that boxes the field draw it as the boards do on 34 too.
 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-lays-the-bar-out-as-dqheader
 */
describe('the search field on Nextcloud 35', () => {
	it("starts the magnifier and the label at the field's edge, as on 34, without the shortcut hint", () => {
		expect(declsOf(`${BAR} .unified-search-input__field`)).toMatchObject({
			'--search-icon-pad': '14px',
			'--search-icon-gap': '10px',
			'--search-icon-size': '18px',
			'box-shadow': 'none',
		})
		expect(declsOf(`${BAR} .unified-search-input__resting`)).toMatchObject({
			transform: 'none',
			color: 'var(--thematiq-bar-muted, var(--color-text-maxcontrast))',
		})
		expect(declsOf(`${BAR} .unified-search-input__resting svg`)).toMatchObject({
			width: 'var(--search-icon-size)',
			height: 'var(--search-icon-size)',
		})
		expect(declsOf(`${BAR} .unified-search-input__shortcut`)).toMatchObject({
			display: 'none',
		})
	})

	it("gives the hairline bar's field its box without padding, and leaves the field's own buttons alone", () => {
		const sheet = 'css/header-hairline.css'
		expect(
			declsOf(`${BAR} .unified-search-input__field`, '', sheet),
		).toMatchObject({
			height: '40px !important',
			border: '1px solid var(--color-border-maxcontrast) !important',
			padding: '0 !important',
		})
		expect(
			declsOf(
				`${BAR} .unified-search-menu button:not(.unified-search-input__field *)`,
				'',
				sheet,
			),
		).toMatchObject({ width: '100% !important' })
		expect(declsOf(`${BAR} .unified-search-menu button`, '', sheet)).toEqual({})
	})

	it.each(['baarn', 'frankendesk'])(
		"%s squares Nextcloud 35's field through the shared square-corner token",
		(set) => {
			// frankendesk outranks css/header-hairline.css's field rule with
			// `#header:not(#x)` (openspec/changes/frankendesk-header-search).
			const tokens = declsOf(
				set === 'baarn' ? `:root ${BAR}` : ':root',
				'',
				`css/token-overrides/${set}.css`,
			)
			expect(tokens['--thematiq-search-square']).toBe('1')
			const shared = fs.readFileSync(
				path.join(ROOT, 'css/component-scopes.css'),
				'utf8',
			)
			expect(shared).toMatch(
				/@container style\(--thematiq-search-square: 1\)[^}]*border-radius:\s*0 !important/,
			)
		},
	)

	it.each(['kvk', 'rijkshuisstijl', 'zuidwaard'])(
		'%s boxes the search through the shared token rule',
		(set) => {
			const tokens = declsOf(':root', '', `css/token-overrides/${set}.css`)
			expect(tokens['--thematiq-search-fixed']).toBe('1')
			expect(tokens['--thematiq-search-radius']).toBeDefined()
			const shared = declsOf(
				`:root ${BAR}:not(#x) :is(.unified-search-input__button, .unified-search-input__field)`,
				'style(--thematiq-search-fixed: 1)',
				'css/header-workplace.css',
			)
			expect(shared['border-radius']).toContain('--thematiq-search-radius')
		},
	)

	it("places rijkshuisstijl's magnifier 12px in (1px edge + 11px) on both majors, through padding on 34 and the variables on 35", () => {
		const sheet = 'css/token-overrides/rijkshuisstijl.css'
		expect(
			declsOf(`:root ${BAR} .unified-search-input__button`, '', sheet),
		).toEqual({
			'padding-inline': '11px 12px !important',
			gap: '8px !important',
		})
		expect(
			declsOf(`:root ${BAR} .unified-search-input__field`, '', sheet),
		).toEqual({
			'--search-icon-pad': '11px',
			'--search-icon-gap': '8px',
			'--search-icon-size': '20px',
		})
	})
})
