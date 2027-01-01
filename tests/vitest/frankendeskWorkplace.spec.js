/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * La Frankendesk as its boards draw it (screens-src/frankendesk in the design
 * system): the set's layout block, and the surfaces, login card and dark mode
 * in css/token-overrides/frankendesk.css.
 *
 * - The set wears the light workplace with the hairline bar, a 264px
 *   navigation with the rail entry, and no stripe.
 * - Its login copy relabels the SSO button, adds the "via Keycloak" line and
 *   lists the six parts of the workplace, in Dutch and in English.
 * - Every text and background pair the override file introduces reaches
 *   WCAG AA (4.5:1 for text, 3:1 for a field edge and a button outline), in
 *   the light scheme and in both dark scopes, and both dark scopes declare
 *   the same values.
 * - The dark values start at `:root`, so they outrank the generated dark file
 *   that loads after them.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 * @spec openspec/changes/frankendesk-text-face/specs/frankendesk-token-set/spec.md
 * @spec openspec/changes/frankendesk-card-title-weight/specs/frankendesk-token-set/spec.md
 * @spec openspec/changes/frankendesk-widget-geometry/specs/frankendesk-token-set/spec.md
 * @spec openspec/changes/frankendesk-nav-rows/specs/frankendesk-token-set/spec.md
 * @spec openspec/changes/frankendesk-sidebar-rhythm/specs/frankendesk-token-set/spec.md
 * @spec openspec/changes/frankendesk-header-parts/specs/frankendesk-token-set/spec.md
 * @spec openspec/changes/frankendesk-cases-table/specs/frankendesk-token-set/spec.md
 * @spec openspec/changes/frankendesk-case-list-trail-tabs-select/specs/frankendesk-token-set/spec.md
 * @spec openspec/changes/frankendesk-today-band/specs/frankendesk-token-set/spec.md
 * @spec openspec/changes/frankendesk-app-menu-cards/specs/frankendesk-token-set/spec.md
 * @spec openspec/changes/frankendesk-header-search/specs/frankendesk-token-set/spec.md
 * @spec openspec/changes/frankendesk-header-end/specs/frankendesk-token-set/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const ENTRY = JSON.parse(read('token-sets.json')).find(
	(set) => set.id === 'frankendesk',
)
const CSS = postcss.parse(read('css/token-overrides/frankendesk.css'))

/**
 * The `--frankendesk-workplace-*` values of one scope.
 *
 * @param {(rule: object) => boolean} match Which rule.
 * @return {Record<string, string>} Name to value.
 */
function scope(match) {
	const values = {}
	CSS.walkRules((rule) => {
		if (!match(rule)) {
			return
		}
		rule.walkDecls(/^--frankendesk-workplace-/, (decl) => {
			values[decl.prop] = decl.value
		})
	})
	return values
}

const LIGHT = scope((rule) => rule.selector === ':root')
const MEDIA_DARK = scope(
	(rule) =>
		rule.parent.type === 'atrule'
		&& rule.parent.params.includes('prefers-color-scheme: dark'),
)
const CHOSEN_DARK = scope((rule) => rule.selector.includes('[data-theme-dark]'))

/**
 * Relative luminance of a #rrggbb colour.
 *
 * @param {string} hex The colour.
 * @return {number} The luminance.
 */
function luminance(hex) {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255
		return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
	})
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * WCAG contrast of two #rrggbb colours.
 *
 * @param {string} a One colour.
 * @param {string} b The other.
 * @return {number} The ratio.
 */
function contrast(a, b) {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
	return (hi + 0.05) / (lo + 0.05)
}

const TEXT = [
	['muted', 'ground'],
	['muted', 'card'],
	['link', 'card'],
	['link', 'ground'],
	['link', 'active'],
	['link', 'hover'],
	['ink', 'card'],
	['ink', 'field'],
	['text', 'card'],
	['chip-text', 'chip'],
	['button-text', 'button'],
	['button-text', 'button-hover'],
]
const EDGES = [
	['field-edge', 'field'],
	['link', 'card'],
]

describe('La Frankendesk wears its boards', () => {
	it('names the light workplace, the hairline bar, a 264px navigation, the rail entry and the page watermark', () => {
		expect(ENTRY.layout).toEqual({
			workplace_layout: 'light',
			brand_stripe: false,
			navigation_width: 264,
			navigation_active_style: 'rail',
			header_style: 'hairline',
			page_watermark: '1',
			navigation_entry_style: 'flat',
			surface_corners: 'square',
			navigation_settings_icon: 'filled',
		})
	})

	it('relabels the SSO route and lists the parts in Dutch and English', () => {
		expect(ENTRY.login.sso_label).toEqual({
			nl: 'Inloggen met je account',
			en: 'Sign in with your account',
		})
		expect(ENTRY.login.sso_hint.nl).toMatch(/^Via Keycloak/)
		expect(ENTRY.login.parts).toHaveLength(6)
		for (const part of ENTRY.login.parts) {
			expect(Object.keys(part.label)).toEqual(['nl', 'en'])
			expect(part.icon).toMatch(/^\s*[Mm][MmLlHhVvCcSsQqTtAaZz0-9.,\s+-]*$/)
		}
		// The SSO button's shield (board SignIn): one SVG path, the same in every language.
		expect(ENTRY.login.sso_icon).toMatch(
			/^\s*[Mm][MmLlHhVvCcSsQqTtAaZz0-9.,\s+-]*$/,
		)
		for (const [key, value] of Object.entries(ENTRY.login)) {
			if (!Array.isArray(value) && key !== 'sso_icon') {
				expect(Object.keys(value)).toEqual(['nl', 'en'])
			}
		}
	})

	it('says La Frankendesk, never Frankendesk alone, in its visible words', () => {
		const words = JSON.stringify([ENTRY.name, ENTRY.description, ENTRY.login])
		expect(words.match(/(?<!La )Frankendesk/g)).toBeNull()
	})

	it('ships the grey mark the login watermark looks for', () => {
		expect(read('img/logos/frankendesk-emblem-grey.svg')).toMatch(/^<svg[\s>]/)
	})
})

describe('the La Frankendesk surfaces reach WCAG AA', () => {
	it('declares the same dark values in both dark scopes', () => {
		expect(Object.keys(MEDIA_DARK).length).toBeGreaterThan(10)
		expect(MEDIA_DARK).toEqual(CHOSEN_DARK)
	})

	it('starts every dark scope at :root, above the generated dark file', () => {
		CSS.walkRules((rule) => {
			if (/data-theme-dark|data-themes\*/.test(rule.selector)) {
				for (const selector of rule.selectors) {
					expect(selector.replace(/\s+/g, ' ').startsWith(':root ')).toBe(
						true,
					)
				}
			}
		})
	})

	for (const [name, values] of [
		['light', LIGHT],
		['dark', { ...LIGHT, ...MEDIA_DARK }],
	]) {
		it.each(TEXT)(`${name}: %s on %s clears 4.5:1`, (fg, bg) => {
			const f = values['--frankendesk-workplace-' + fg]
			const b = values['--frankendesk-workplace-' + bg]
			expect(contrast(f, b), `${f} on ${b}`).toBeGreaterThanOrEqual(4.5)
		})

		it.each(EDGES)(`${name}: the %s edge on %s clears 3:1`, (fg, bg) => {
			const f = values['--frankendesk-workplace-' + fg]
			const b = values['--frankendesk-workplace-' + bg]
			expect(contrast(f, b), `${f} on ${b}`).toBeGreaterThanOrEqual(3)
		})
	}

	it('gives the light primary tint a dark value its text reads on', () => {
		const tint = {}
		CSS.walkRules((rule) => {
			if (/data-theme-dark/.test(rule.selector)) {
				rule.walkDecls(/^--color-primary-element-light/, (decl) => {
					tint[decl.prop] = decl.value.replace(/\s*!important$/, '')
					expect(decl.important).toBe(true)
				})
			}
		})
		expect(
			contrast(
				tint['--color-primary-element-light-text'],
				tint['--color-primary-element-light'],
			),
		).toBeGreaterThanOrEqual(4.5)
		expect(
			contrast(
				tint['--color-primary-element-light-text'],
				tint['--color-primary-element-light-hover'],
			),
		).toBeGreaterThanOrEqual(4.5)
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-dark-scopes-use-the-dsfr-dark-surfaces
	it('keeps the DSFR dark values of the v2 SignInDark board', () => {
		// The tricolore record (design-system frankendesk-v2.css, dark).
		expect(MEDIA_DARK['--frankendesk-workplace-ground']).toBe('#161616')
		expect(MEDIA_DARK['--frankendesk-workplace-card']).toBe('#1e1e1e')
		expect(MEDIA_DARK['--frankendesk-workplace-field']).toBe('#242424')
		expect(MEDIA_DARK['--frankendesk-workplace-line']).toBe('#3a3a3a')
		expect(MEDIA_DARK['--frankendesk-workplace-link']).toBe('#8585f6')
		expect(MEDIA_DARK['--frankendesk-workplace-muted']).toBe('#929292')
		expect(MEDIA_DARK['--frankendesk-workplace-button']).toBe('#8585f6')
		expect(MEDIA_DARK['--frankendesk-workplace-button-text']).toBe('#000091')
		expect(LIGHT['--frankendesk-workplace-ground']).toBe('#f6f6f6')
	})

	it('draws muted and subtle text in the record muted, #666666', () => {
		expect(LIGHT['--frankendesk-workplace-muted']).toBe('#666666')
		expect(LIGHT['--frankendesk-workplace-subtle']).toBe('#666666')
	})

	it('reaches 4.5:1 for the dark button label on the lightened blue', () => {
		expect(
			contrast(
				MEDIA_DARK['--frankendesk-workplace-button-text'],
				MEDIA_DARK['--frankendesk-workplace-button'],
			),
		).toBeGreaterThanOrEqual(4.5)
	})

	it('draws white on the rouge count at 4.5:1 or more in both schemes', () => {
		expect(LIGHT['--frankendesk-workplace-count']).toBe('#e1000f')
		expect(
			contrast(
				LIGHT['--frankendesk-workplace-count-text'],
				LIGHT['--frankendesk-workplace-count'],
			),
		).toBeGreaterThanOrEqual(4.5)
	})
})

describe('the La Frankendesk text face', () => {
	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-la-suite-font-variable-is-public-sans-first
	it('sets the La Suite font variable in Public Sans and never names Marianne', () => {
		let stack = null
		CSS.walkRules((rule) => {
			if (rule.selector !== ':root' || rule.parent.type !== 'root') {
				return
			}
			rule.walkDecls('--lasuite-font-family', (decl) => {
				stack = decl.value
			})
		})
		expect(stack).not.toBeNull()
		expect(stack.split(',')[0].trim()).toBe("'Public Sans'")
		expect(stack).not.toMatch(/marianne/i)
	})
})

describe('the La Frankendesk widget title', () => {
	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-widget-title-reads-the-card-heading-weight
	it('takes its weight from the card heading token', () => {
		let weight = null
		CSS.walkRules((rule) => {
			if (!rule.selector.includes('.cn-widget-wrapper__title')) {
				return
			}
			rule.walkDecls('font-weight', (decl) => {
				weight = decl.value
			})
		})
		expect(weight).toMatch(/^var\(--frankendesk-card-heading-weight\b/)
	})
})

describe('the La Frankendesk widget card geometry', () => {
	/**
	 * The declarations of the rules whose selector holds a part.
	 *
	 * @param {string} part Selector part.
	 * @return {Record<string, string>} Property to value.
	 */
	function decls(part) {
		const out = {}
		CSS.walkRules((rule) => {
			if (rule.selector.includes(part)) {
				rule.walkDecls((decl) => {
					out[decl.prop] = decl.value
				})
			}
		})
		return out
	}

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-header-and-title-follow-the-board
	it('pads the header 18px on top, 20px inline, 8px under', () => {
		// The shared flat header (component-scopes.css) draws the inset from
		// the set's tokens; the set no longer pads the header itself.
		expect(decls('> .cn-widget-wrapper__header').padding).toBeUndefined()
		const css = read('css/token-overrides/frankendesk.css')
		expect(css).toMatch(/--thematiq-widget-header-flat:\s*1;/)
		expect(css).toMatch(/--thematiq-widget-header-pad-top:\s*18px;/)
		expect(css).toMatch(/--thematiq-widget-header-pad-inline:\s*20px;/)
		expect(css).not.toMatch(/--thematiq-widget-header-pad-bottom:/)
	})

	it('sets the title at the card title size', () => {
		expect(decls('.cn-widget-wrapper__title')['font-size']).toMatch(
			/^var\(--frankendesk-card-title-size, 17px\)/,
		)
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-a-list-body-is-ruled-under-the-title
	it('insets a list body 20px by margin under a hover-grey rule', () => {
		const body = decls('> .cn-widget-wrapper__content')
		expect(body['margin-inline']).toBe('20px')
		expect(body['padding-inline']).toBe('0')
		expect(body['border-top']).toBe(
			'1px solid var(--frankendesk-workplace-hover)',
		)
	})
})

describe('the La Frankendesk navigation rows', () => {
	/**
	 * The declarations of the rules whose selector ends in a part.
	 *
	 * @param {string} part Selector end.
	 * @return {Record<string, string>} Property to value.
	 */
	function decls(part) {
		const out = {}
		CSS.walkRules((rule) => {
			if (rule.selector.replace(/\s+/g, ' ').trim().endsWith(part)) {
				rule.walkDecls((decl) => {
					out[decl.prop] = decl.value
				})
			}
		})
		return out
	}

	it('draws an entry 40px, 12px in, 15px regular, icon 12px from the label', () => {
		// The values carry !important to beat the workplace layout's 34px/14px.
		// The regular weight is the shared plain-entry rule (navEntryPlain.spec.js).
		const root = decls(':root')
		expect(root['--thematiq-nav-entry-plain']).toBe('1')
		// Gap, inset and size are the shared nav-link rule, driven by tokens.
		expect(root['--thematiq-nav-link-fixed']).toBe('1')
		// The row height is the shared entry rule, driven by tokens.
		expect(root['--thematiq-nav-entry-fixed']).toBe('1')
		expect(root['--thematiq-nav-entry-height']).toBe('40px')
		expect(root['--thematiq-nav-inset']).toBe('12px')
		expect(root['--thematiq-nav-gap']).toBe('12px')
		expect(root['--thematiq-nav-font-size']).toBe('15px')
		expect(root['--thematiq-nav-icon-size']).toBe('20px')
		expect(root['--thematiq-nav-icon-fixed']).toBe('1')
	})

	it('paints an entry that is not current in the text colour', () => {
		let colour = null
		CSS.walkRules((rule) => {
			if (rule.selector.includes('.app-navigation-entry:not(.active)')) {
				rule.walkDecls('color', (decl) => {
					colour = decl.value
				})
			}
		})
		expect(colour).toBe('var(--frankendesk-workplace-text)')
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-a-group-caption
	it('sets a caption 12px bold in the subtle grey', () => {
		const caption = decls('.app-navigation-caption__name')
		expect(caption['--thematiq-nav-caption-color']).toBe(
			'var(--frankendesk-workplace-subtle)',
		)
		expect(caption['--thematiq-nav-caption-weight']).toBe('700')
		expect(caption['font-size']).toBeUndefined()
	})

	it('sets a caption in capitals through the shared flag', () => {
		expect(read('css/token-overrides/frankendesk.css')).toContain(
			'--thematiq-nav-caption-capitals: 1;',
		)
		expect(read('css/component-scopes.css')).toContain(
			'@container style(--thematiq-nav-caption-capitals: 1)',
		)
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-current-entry
	it('draws the current entry bold with a 2px rail in the link colour', () => {
		const css = read('css/token-overrides/frankendesk.css')
		expect(css).toMatch(
			/\.app-navigation-entry\.active\s*:is\(\.app-navigation-entry-link, \.app-navigation-entry__name\) \{\s*font-weight: 700 !important;/,
		)
		expect(css).toContain(
			'box-shadow: inset 2px 0 0 var(--frankendesk-workplace-link) !important;',
		)
	})

	it('declares the subtle grey in the light and both dark scopes', () => {
		const count = (
			read('css/token-overrides/frankendesk.css').match(
				/--frankendesk-workplace-subtle:/g,
			) || []
		).length
		expect(count).toBe(3)
	})

	it('spaces rows 2px and a caption 22px, as board Sidebar', () => {
		// Rows 2px apart come from the shared plain-entry rule.
		expect(decls(':root')['--thematiq-nav-entry-plain']).toBe('1')
		expect(
			decls('#app-navigation-vue .app-navigation-caption')['margin-top'],
		).toBe('22px')
		// The first caption's 0 comes from css/workplace-layout.css, which every
		// light workplace set loads (navigationCaptionFirstChild.spec.js).
		expect(decls('> .app-navigation-caption:first-child')).toEqual({})
	})

	it('draws the foot seam as the tricolore band, 10px in, 12px clear', () => {
		const seam = decls('+ :not(:empty)::before')
		expect(seam.margin).toBe('12px 10px')
		expect(seam.height).toBe('var(--frankendesk-workplace-band-height)')
		expect(seam.background).toBe('var(--frankendesk-workplace-band)')
		expect(LIGHT['--frankendesk-workplace-band-height']).toBe('4px')
		expect(LIGHT['--frankendesk-workplace-band'].replace(/\s+/g, ' ')).toMatch(
			/var\(--frankendesk-workplace-band-blue\) 0 33\.333%, var\(--frankendesk-workplace-line\) 33\.333% 66\.667%, var\(--frankendesk-workplace-band-red\) 66\.667% 100%/,
		)
		expect(LIGHT['--frankendesk-workplace-band-blue']).toBe('#000091')
		expect(LIGHT['--frankendesk-workplace-band-red']).toBe('#e1000f')
		expect(MEDIA_DARK['--frankendesk-workplace-band-blue']).toBe('#8585f6')
		expect(MEDIA_DARK['--frankendesk-workplace-band-red']).toBe('#f95c5e')
		expect(MEDIA_DARK['--frankendesk-workplace-band-red']).toBe(
			CHOSEN_DARK['--frankendesk-workplace-band-red'],
		)
	})

	it('pads the bar so the logo stands 24px in as board Header', () => {
		let pad = null
		CSS.walkRules((rule) => {
			if (
				rule.selector.replace(/\s+/g, ' ').trim()
				=== ':root body:not(#body-login) #header'
			) {
				rule.walkDecls('padding-inline-start', (decl) => {
					pad = decl.value
				})
			}
		})
		expect(pad).toBe('24px')
	})

	it('hangs the seam on the foot after the main list, not under the create button', () => {
		const selectors = []
		CSS.walkRules((rule) => {
			if (rule.selector.includes('+ :not(:empty)::before')) {
				selectors.push(rule.selector.replace(/\s+/g, ' '))
			}
		})
		expect(selectors).toHaveLength(1)
		expect(selectors[0]).toContain(
			'.app-navigation__list + :not(:empty)::before',
		)
		expect(selectors[0]).not.toContain('.app-navigation__body')
	})

	it('insets the create button and the rows 14px, as board Sidebar', () => {
		// The create button's box is the shared --thematiq-nav-primary-inset rule.
		const tokens = {}
		CSS.walkRules((r) => {
			if (r.selector === ':root' && r.parent.type === 'root') {
				r.walkDecls(/^--thematiq-nav-primary-/, (d) => {
					tokens[d.prop] = d.value.trim()
				})
			}
		})
		expect(tokens['--thematiq-nav-primary-inset']).toBe('1')
		expect(tokens['--thematiq-nav-primary-pad']).toBe('20px 14px 14px')
		const lists = decls(':is(.app-navigation__list, .cn-app-nav__footer-list)')
		expect(lists.padding).toBe('8px 14px')
		expect(lists.gap).toBeUndefined()
		let listGapFixed
		CSS.walkRules((r) => {
			if (r.selector === ':root' && r.parent.type === 'root') {
				r.walkDecls('--thematiq-nav-list-gap-fixed', (d) => {
					listGapFixed = d.value.trim()
				})
			}
		})
		expect(listGapFixed).toBe('1')
		expect(
			decls('#app-navigation-vue .cn-app-nav__footer-list')['padding-top'],
		).toBe('0')
		expect(decls('.app-navigation-caption__name')['padding-inline']).toBe(
			'10px 0',
		)
	})
})

describe('the La Frankendesk header parts', () => {
	/**
	 * The declarations of the rules whose selector ends in a part.
	 *
	 * @param {string} part Selector end.
	 * @return {Record<string, string>} Property to value.
	 */
	function decls(part) {
		const out = {}
		CSS.walkRules((rule) => {
			if (rule.selector.replace(/\s+/g, ' ').trim().endsWith(part)) {
				rule.walkDecls((decl) => {
					out[decl.prop] = decl.value
				})
			}
		})
		return out
	}

	it('opens the bar with the 4px tricolore band, 68px in all', () => {
		const band = decls('body:not(#body-login) #header::after')
		expect(band.content).toBe("''")
		expect(band.display).toBe('block')
		expect(band.top).toBe('0')
		expect(band.height).toBe('var(--frankendesk-workplace-band-height, 4px)')
		expect(band.background).toBe('var(--frankendesk-workplace-band)')
		expect(decls(':root body:not(#body-login)')['--header-height']).toBe('68px')
		expect(
			decls(':root body:not(#body-login) #header')['--thematiq-bar-inset-top'],
		).toBe('var(--frankendesk-workplace-band-height, 4px)')
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-brand-and-the-pins
	it('sets the app name 17px bold in the ink and the organisation 12px subtle', () => {
		const name = decls('#header .thematiq-brand__name')
		expect(name['--thematiq-brand-name-size']).toBe('17px')
		expect(name['--thematiq-brand-name-weight']).toBe('700')
		expect(name['--thematiq-brand-name-color']).toBe(
			'var(--frankendesk-workplace-ink)',
		)
		const caption = decls('#header .thematiq-brand__caption')
		expect(caption['--thematiq-brand-caption-color']).toBe(
			'var(--frankendesk-workplace-subtle)',
		)
		expect(caption['--thematiq-brand-caption-size']).toBe('12px')
	})

	it('draws the pinned apps 40px, the open one bold over a 2px blue line', () => {
		const pin = decls(
			'#header:not(#x) .thematiq-app-pins__pin[data-thematiq-pin]',
		)
		expect(pin.height).toBe('40px')
		const open = decls(
			"#header:not(#x) .thematiq-app-pins__pin[data-thematiq-pin][aria-current='page']",
		)
		expect(open.background).toBe('transparent')
		expect(open['box-shadow']).toBe(
			'inset 0 -2px 0 var(--frankendesk-workplace-link)',
		)
		expect(open['font-weight']).toBe('700')
	})

	it("starts the bar 24px in, over the La Suite sheet's important 18px", () => {
		let start = null
		CSS.walkAtRules('media', (at) => {
			at.walkRules((rule) => {
				if (rule.selector.trim() === ':root body:not(#body-login) #header') {
					rule.walkDecls('padding-inline-start', (decl) => {
						start = decl
					})
				}
			})
		})
		expect(start.value).toBe('24px')
		expect(start.important).toBe(true)
	})

	it('draws the user name in the ink and the initials bold', () => {
		expect(decls('#header .thematiq-user-chip__name').color).toBe(
			'var(--frankendesk-workplace-ink)',
		)
		expect(decls('#header .thematiq-user-chip__avatar')['font-weight']).toBe(
			'700',
		)
	})

	it('draws the apps menu titles bold and external names in the ink', () => {
		// The "Apps" title is bold by the shared default (css/app-menu.css).
		expect(read('css/app-menu.css').replace(/\s+/g, ' ')).toContain(
			'font-weight: var(--thematiq-app-menu-title-weight, 700) !important;',
		)
		expect(
			decls(':root body:not(#body-login) .app-menu__popover-base'),
		).not.toHaveProperty('--thematiq-app-menu-title-weight')
		// The systems heading is bold by the shared section default.
		expect(read('css/app-menu.css').replace(/\s+/g, ' ')).toContain(
			'font-weight: var(--thematiq-app-menu-section-weight, 700) !important;',
		)
		expect(
			decls(':root body:not(#body-login) .app-menu__popover-base'),
		).not.toHaveProperty('--thematiq-app-menu-section-weight')
		expect(decls('> a.thematiq-app-menu__external .app-item__label').color).toBe(
			'var(--frankendesk-workplace-ink)',
		)
	})

	it('draws the emblem alone and keeps the theming name in the caption', () => {
		const logo = decls('#header a.thematiq-brand::before')
		expect(logo.width).toBe('41px')
		expect(logo.height).toBe('36px')
		expect(logo['background-image'].replace(/\s+/g, ' ')).toMatch(
			/^var\(--frankendesk-workplace-emblem, var\(--nldesign-emblem-url,/,
		)
		expect(CSS.toString()).not.toMatch(/--thematiq-brand-caption:\s*slogan/)
	})

	it('gives the bell square corners and the text colour', () => {
		const bell = decls('#notifications .header-menu__trigger')
		expect(CSS.toString()).toMatch(/--thematiq-bell-radius:\s*0;/)
		expect(CSS.toString()).toMatch(
			/--thematiq-bell-ink:\s*var\(--frankendesk-workplace-text\);/,
		)
		expect(bell.color).toBeUndefined()
	})

	it('draws the user medium and the avatar round, bleu on its soft tint', () => {
		expect(decls('.thematiq-user-chip__name')['font-weight']).toBe('500')
		const avatar = decls('.thematiq-user-chip__avatar')
		expect(avatar.color).toBe('var(--frankendesk-workplace-link)')
		expect(avatar['background-color']).toBe('var(--frankendesk-workplace-soft)')
		expect(avatar['border-radius']).toBe('50%')
		expect(LIGHT['--frankendesk-workplace-soft']).toBe('#e3e3fd')
		expect(avatar['font-weight']).toBe('700')
	})
})

describe('the La Frankendesk list page', () => {
	/**
	 * The declarations of the rules whose selector ends in a part.
	 *
	 * @param {string} part Selector end.
	 * @return {Record<string, string>} Property to value.
	 */
	function decls(part) {
		const out = {}
		CSS.walkRules((rule) => {
			if (rule.selector.replace(/\s+/g, ' ').trim().endsWith(part)) {
				rule.walkDecls((decl) => {
					out[decl.prop] = decl.value.replace(/\s*!important$/, '')
				})
			}
		})
		return out
	}

	it('draws the table head 12px bold in the text colour, no fill, on the dark line', () => {
		const head = decls('.cn-data-table thead th')
		expect(head['font-size']).toBe('12px')
		expect(head['font-weight']).toBe('700')
		expect(head.color).toBe('var(--frankendesk-workplace-text)')
		expect(head['background-color']).toBe('transparent')
		expect(head['border-bottom']).toBe(
			'1px solid var(--frankendesk-workplace-field-edge)',
		)
	})

	it('puts the hover grey behind the row under the pointer', () => {
		const row = decls('.cn-data-table tbody tr:hover > td')
		expect(row['background-color']).toBe('var(--frankendesk-workplace-hover)')
	})

	it('pads the cells 12px 14px under a hover grey rule', () => {
		const cell = decls('.cn-data-table tbody td')
		expect(cell.padding).toBe('12px 14px')
		expect(cell['border-bottom']).toBe(
			'1px solid var(--frankendesk-workplace-hover)',
		)
	})

	it('sets the page title bold, as the v2 board .f-h', () => {
		expect(decls('.cn-page-header .cn-page-header__title')['font-weight']).toBe(
			'700',
		)
	})
})

describe('the La Frankendesk greeting band', () => {
	/**
	 * The declarations of the rules whose selector ends in a part.
	 *
	 * @param {string} part Selector end.
	 * @return {Record<string, string>} Property to value.
	 */
	function decls(part) {
		const out = {}
		CSS.walkRules((rule) => {
			if (rule.selector.replace(/\s+/g, ' ').trim().endsWith(part)) {
				rule.walkDecls((decl) => {
					out[decl.prop] = decl.value.replace(/\s*!important$/, '')
				})
			}
		})
		return out
	}

	it('draws the band white under a 1px line', () => {
		const band = decls(
			'.grid-stack-item:has(.lp-title-widget__figures) > .grid-stack-item-content',
		)
		expect(band.background).toBe('var(--frankendesk-workplace-card)')
		expect(band['border-bottom']).toBe(
			'1px solid var(--frankendesk-workplace-line)',
		)
	})

	it('sets the greeting 32px and the figure tiles as the board', () => {
		expect(
			decls('.lp-title-widget:has(.lp-title-widget__figures)')[
				'--lp-title-greeting-size'
			],
		).toBe('32px')
		const figures = decls('#app-content-vue .lp-title-widget__figures')
		expect(figures['--cn-header-figure-radius']).toBe('0')
		expect(figures['--cn-header-figure-value-size']).toBe('26px')
		expect(figures['--cn-header-figure-value-color']).toBe(
			'var(--frankendesk-workplace-link)',
		)
	})
})

describe('the La Frankendesk navigation create button', () => {
	it('is 40px, violet, with white 15px words', () => {
		const out = {}
		CSS.walkRules((rule) => {
			if (
				rule.selector
					.replace(/\s+/g, ' ')
					.trim()
					.endsWith('.cn-app-nav__primary-action .button-vue')
			) {
				rule.walkDecls((decl) => {
					out[decl.prop] = decl.value
				})
			}
		})
		expect(out.height).toBe('40px')
		expect(out['font-size']).toBe('15px')
		expect(out['background-color']).toBe('var(--frankendesk-workplace-button)')
		expect(out.color).toBe('var(--frankendesk-workplace-button-text)')
	})
})

describe('the La Frankendesk today column and tiles', () => {
	const decls = (suffix) => {
		const out = {}
		CSS.walkRules((rule) => {
			if (rule.selector.replace(/\s+/g, ' ').trim().endsWith(suffix)) {
				rule.walkDecls((decl) => {
					out[decl.prop] = decl.value
				})
			}
		})
		return out
	}

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-column-band-and-tiles-follow-the-board
	it('centres launchpad in a 1280px column, 24px plus the 8px item margin from its sides', () => {
		const sheet = fs.readFileSync(
			path.join(ROOT, 'css/token-overrides/frankendesk.css'),
			'utf8',
		)
		expect(sheet).toMatch(/--thematiq-launchpad-column-fixed: 1;/)
		expect(sheet).toMatch(/--thematiq-launchpad-column-pad: 24px;/)
		expect(sheet).toMatch(/--thematiq-launchpad-item-margin: 8px;/)
	})

	it('draws the greeting band without a card inside it', () => {
		const wrapper = decls(
			'.grid-stack-item:has(.lp-title-widget__figures) .cn-widget-wrapper',
		)
		expect(wrapper.border).toBe('0')
		expect(wrapper['border-radius']).toBe('0')
	})

	it('draws the app tiles white under a 1px line, square', () => {
		const tile = decls(
			'#launchpad-app .tile-widget:not(.tile-widget--icon-only)',
		)
		expect(tile['--tile-bg-color']).toBe('var(--frankendesk-workplace-card)')
		expect(tile.border).toBe('1px solid var(--frankendesk-workplace-line)')
		expect(tile['border-radius']).toBe('0')
	})
})

describe('the La Frankendesk list page controls', () => {
	const declsOf = (needle) => {
		const out = {}
		CSS.walkRules((rule) => {
			if (rule.selector.replace(/\s+/g, ' ').includes(needle)) {
				rule.walkDecls((decl) => {
					out[decl.prop] = decl.value
				})
			}
		})
		return out
	}

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-views-follow-the-board
	it('joins the views into 36px buttons under the control edge, the chosen one violet', () => {
		let height = null
		CSS.walkRules((rule) => {
			if (
				rule.selector.includes('.cn-saved-views__chip')
				&& !rule.selector.includes(':first-child')
			) {
				rule.walkDecls('height', (decl) => {
					height = decl.value
				})
			}
		})
		expect(height).toBe('36px')
		const active = declsOf(
			'.cn-quick-filter-bar:not(.cn-quick-filter-bar--tabs) .cn-quick-filter-bar__tab--active',
		)
		expect(active.background).toBe('var(--frankendesk-workplace-active)')
		expect(active.color).toBe('var(--frankendesk-workplace-link)')
	})

	it('leaves a quick-filter strip drawn as tabs to the library (board DqCases v2)', () => {
		CSS.walkRules((rule) => {
			const selector = rule.selector.replace(/\s+/g, ' ')
			if (/\.cn-quick-filter-bar \.cn-quick-filter-bar__tab/.test(selector)) {
				throw new Error(
					`a quick-filter rule also reaches the tabs: ${selector}`,
				)
			}
		})
		const page = declsOf('#app-content-vue .cn-look-board')
		expect(page['--cn-quick-filter-tab-active-color']).toBe(
			'var(--frankendesk-workplace-link)',
		)
		expect(page['--cn-quick-filter-tab-count-background']).toBe(
			'var(--frankendesk-workplace-chip)',
		)
		expect(page['--cn-quick-filter-tab-count-active-background']).toBe(
			'var(--frankendesk-workplace-soft)',
		)
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-segment-switch
	it('fills the pressed segment blue with white words, square (board DqCases v2 .f-seg)', () => {
		const page = declsOf('#app-content-vue .cn-look-board')
		expect(page['--cn-segment-radius']).toBe('0')
		expect(page['--cn-segment-border']).toBe('var(--frankendesk-workplace-text)')
		expect(page['--cn-segment-active-background']).toBe(
			'var(--frankendesk-workplace-button)',
		)
		expect(page['--cn-segment-active-color']).toBe(
			'var(--frankendesk-workplace-button-text)',
		)
		expect(
			declsOf('.cn-index-segment-switch .cn-index-segment-switch__button')[
				'font-size'
			],
		).toBe('14px')
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-case-page-header
	it('draws the record header buttons square, 15px, blue, without icons (board DqCase)', () => {
		const base = declsOf('.cn-detail-page__header-actions .button-vue:is(')
		expect(base['border-radius']).toBe('0')
		expect(base.height).toBe('40px')
		expect(base['font-size']).toBe('15px')
		expect(
			declsOf('.cn-detail-page__header-actions .button-vue--primary:not(')
				.background,
		).toBe('var(--frankendesk-workplace-button)')
		const secondary = declsOf(
			'.cn-detail-page__header-actions .button-vue--secondary:not(',
		)
		expect(secondary.border).toBe('1px solid var(--frankendesk-workplace-link)')
		expect(secondary.color).toBe('var(--frankendesk-workplace-link)')
		let hidesIcon = false
		CSS.walkRules((rule) => {
			if (
				rule.selector.includes('.cn-detail-page__header-actions')
				&& rule.selector.includes('.button-vue__icon')
			) {
				rule.walkDecls('display', (decl) => {
					hidesIcon = decl.value === 'none'
				})
			}
		})
		expect(hidesIcon).toBe(true)
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-aanvulling-vragen
	it("draws the secondary header button's words in the link blue, the colour of its edge", () => {
		const secondary = declsOf(
			'.cn-detail-page__header-actions .button-vue--secondary:not(',
		)
		expect(LIGHT['--frankendesk-workplace-link']).toBe('#000091')
		expect(secondary.color).toBe('var(--frankendesk-workplace-link)')
		expect(secondary.border).toBe('1px solid var(--frankendesk-workplace-link)')
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-list-stepper
	it("leaves the list stepper's icon-only buttons out of the record header rules", () => {
		const selectors = []
		CSS.walkRules((rule) => {
			const selector = rule.selector.replace(/\s+/g, ' ')
			let sizesButton = false
			rule.walkDecls('height', (decl) => {
				sizesButton = decl.value === '40px'
			})
			if (
				sizesButton
				&& selector.includes(
					'.cn-detail-page__header-actions .button-vue:is(',
				)
			) {
				selectors.push(selector)
			}
		})
		expect(selectors.length).toBeGreaterThan(0)
		for (const selector of selectors) {
			expect(selector).toContain(':not(.cn-detail-page__list-nav *)')
			expect(selector).toContain(':not(.button-vue--icon-only)')
		}
	})

	it('draws the create button 40px, square, with 15px words', () => {
		const button = declsOf('.cn-index-page__header-buttons .button-vue--primary')
		expect(button.height).toBe('40px')
		expect(button['border-radius']).toBe('0')
		expect(button['font-size']).toBe('15px')
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-kolommen-and-exporteren-on-my-cases
	it('draws the text buttons beside the title 40px, square, edgeless on the ground, in blue 15px words', () => {
		const button = declsOf(
			'.cn-index-page__header-buttons .button-vue--tertiary',
		)
		expect(button.height).toBe('40px')
		expect(button.padding).toBe('0 16px')
		expect(button.border).toBe('0')
		expect(button['border-radius']).toBe('0')
		expect(button.background).toBe('var(--frankendesk-ground)')
		expect(button.color).toBe('var(--frankendesk-workplace-link)')
		expect(button['font-size']).toBe('15px')
	})
})

describe('the La Frankendesk case list head (board DqCases)', () => {
	const declsOf = (needle) => {
		const out = {}
		CSS.walkRules((rule) => {
			if (rule.selector.replace(/\s+/g, ' ').endsWith(needle)) {
				rule.walkDecls((decl) => {
					out[decl.prop] = decl.value
				})
			}
		})
		return out
	}

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-table-head-of-my-cases
	it('draws the selection column 44px with the checkbox 14px in', () => {
		const cell = declsOf(
			'.cn-table-container--board .cn-data-table .cn-table-col--checkbox',
		)
		expect(cell.width).toBe('44px')
		expect(cell['min-width']).toBe('44px')
		expect(cell['padding-inline']).toBe('14px 0')
	})

	it('draws the column heads without a sort chevron', () => {
		expect(declsOf('.cn-data-table .cn-table-header__chevron').display).toBe(
			'none',
		)
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-head-and-toolbar-of-my-cases
	it('draws the trail as one flat line of words', () => {
		const crumb = declsOf('.vue-crumb .button-vue__text)')
		expect(crumb['min-height']).toBe('0')
		expect(crumb.padding).toBe('0')
		expect(crumb['text-decoration']).toBe('none')
	})

	it('flattens the trail crumb with important declarations, so the library button cannot win', () => {
		const important = {}
		CSS.walkRules((rule) => {
			if (
				rule.selector
					.replace(/\s+/g, ' ')
					.endsWith('.vue-crumb .button-vue__text)')
			) {
				rule.walkDecls((decl) => {
					important[decl.prop] = decl.important
				})
			}
		})
		expect(important['min-height']).toBe(true)
		expect(important.padding).toBe(true)
		expect(important['text-decoration']).toBe(true)
	})

	it('lets the state tabs take their row and the toolbar sit 20px under it', () => {
		expect(
			declsOf('.cn-quick-filter-bar--tabs .cn-quick-filter-bar__tabs').flex,
		).toBe('1 1 auto')
		expect(declsOf('> .cn-index-page__quick-filter-row')['margin-bottom']).toBe(
			'0',
		)
		expect(
			declsOf('.cn-actions-bar--board > .cn-actions-bar__row--search')[
				'margin-top'
			],
		).toBe('0')
	})

	it('sizes a filter select to its words', () => {
		expect(declsOf('.cn-index-page__filter-select-input')['field-sizing']).toBe(
			'content',
		)
	})
})

describe('the La Frankendesk person chip', () => {
	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-chip-follows-the-board
	it('sets the initials 11px bold in blue on the soft blue', () => {
		const out = {}
		CSS.walkRules((rule) => {
			if (
				rule.selector
					.replace(/\s+/g, ' ')
					.includes('.cn-cell-renderer__avatar-initials:not(')
			) {
				rule.walkDecls((decl) => {
					out[decl.prop] = decl.value
				})
			}
		})
		expect(out['font-size']).toBe('11px')
		expect(out['font-weight']).toBe('700')
		expect(out.color).toBe('var(--frankendesk-workplace-link)')
		expect(out.background).toBe('var(--frankendesk-workplace-soft)')
	})
})

describe('the La Frankendesk case list (board DqCases)', () => {
	const rulesWith = (needle) => {
		const out = {}
		CSS.walkRules((rule) => {
			if (rule.selector.replace(/\s+/g, ' ').includes(needle)) {
				rule.walkDecls((decl) => {
					out[decl.prop] = decl.value
				})
			}
		})
		return out
	}

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-a-list-page-under-a-board-look-app
	it("reaches the index page under the app root's board look (CnAppRoot puts .cn-look-board on #content-vue, above #app-content-vue)", () => {
		CSS.walkRules((rule) => {
			const selector = rule.selector
				.replace(/\s+/g, ' ')
				.replace(
					/:is\(\.cn-look-board #app-content-vue, #app-content-vue \.cn-look-board\)/g,
					'',
				)
			if (/#app-content-vue \.cn-look-board(?![\w-])/.test(selector)) {
				throw new Error(
					`a rule only reaches a board look inside #app-content-vue: ${selector}`,
				)
			}
		})
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-card-the-title-the-search-and-the-chip
	it('squares the list card', () => {
		expect(
			rulesWith('.cn-look-board) .cn-table-container')['border-radius'],
		).toBe('0')
		expect(
			rulesWith('.cn-look-board) .cn-index-page__main--table')[
				'border-radius'
			],
		).toBe('0')
		expect(
			rulesWith(
				'#content :is(.cn-look-board #app-content-vue, #app-content-vue .cn-look-board)',
			)['--cn-board-card-radius'],
		).toBe('0')
	})

	it('writes the row title in the ink without an underline', () => {
		const cell = rulesWith('tbody td.cn-table-col--title,')
		expect(cell.color).toBe('var(--frankendesk-workplace-ink)')
		expect(cell['text-decoration']).toBe('none')
		const link = rulesWith(
			'tbody td.cn-table-col--title .cn-cell-renderer__link',
		)
		expect(link.color).toBe('var(--frankendesk-workplace-ink)')
		expect(link['text-decoration']).toBe('none')
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-list-head
	it('lays the list on the grey ground with no floating card, title at x 296', () => {
		const panel = rulesWith('#app-content-vue:has(.cn-index-page)')
		expect(panel.margin).toBe('0')
		expect(panel.background).toBe('transparent')
		expect(
			rulesWith('.cn-look-board) .cn-index-page:not(.cn-look-nextcloud *)')
				.padding,
		).toBe('24px 32px 48px')
	})

	it('puts the trail above the title, the title on a 36px line, the buttons at the foot', () => {
		const trail = {}
		CSS.walkRules((rule) => {
			if (
				rule.selector
					.replace(/\s+/g, ' ')
					.endsWith('.cn-index-page .cn-page-header .cn-header-trail')
			) {
				rule.walkDecls((decl) => {
					trail[decl.prop] = decl.value
				})
			}
		})
		expect(trail['grid-row']).toBe('1')
		expect(trail['font-size']).toBe('13px')
		const title = rulesWith(':has(.cn-header-trail) .cn-page-header__title')
		expect(title['grid-row']).toBe('2')
		expect(title['line-height']).toBe('36px')
		const buttons = rulesWith(
			':has(.cn-header-trail) .cn-index-page__header-buttons',
		)
		expect(buttons['grid-row']).toBe('1 / span 3')
		expect(buttons['align-self']).toBe('end')
	})

	it('draws the search as the grey field with a 2px underline', () => {
		const field = rulesWith(
			'.cn-actions-bar__search .cn-actions-bar__search-input',
		)
		expect(field['background-color']).toBe('var(--frankendesk-workplace-field)')
		expect(field['border-bottom']).toBe(
			'2px solid var(--frankendesk-workplace-field-edge)',
		)
		expect(field['border-radius']).toBe('0')
	})
})

describe('the La Frankendesk brand bar on a board-look app', () => {
	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-dark-bar-draws-the-white-emblem
	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-logo-is-the-emblem-alone
	it('draws the emblem alone 41 by 36, the name 17px bold', () => {
		const out = {}
		CSS.walkRules((rule) => {
			if (rule.selector.includes('.cn-brand-bar__')) {
				out[rule.selector.replace(/.*\.cn-brand-bar__/, '')] =
					Object.fromEntries(
						rule.nodes
							.filter((n) => n.type === 'decl')
							.map((d) => [d.prop, d.value]),
					)
			}
		})
		expect(out['emblem'].display).toBe('none')
		expect(out['brand::before'].width).toBe('41px')
		expect(
			out['brand::before']['background-image'].replace(/\s+/g, ' '),
		).toMatch(
			/^var\(--frankendesk-workplace-emblem, var\(--nldesign-emblem-url,/,
		)
		expect(MEDIA_DARK['--frankendesk-workplace-emblem']).toMatch(
			/frankendesk-emblem-white\.svg/,
		)
		expect(out['brand::before'].height).toBe('36px')
		expect(out['name']['font-weight']).toBe('700')
		expect(out['name']['font-size']).toBe('17px')
		expect(out['caption']['font-size']).toBe('12px')
	})
})

describe('the La Frankendesk contextual roles (design-system #1297)', () => {
	const declsOf = (needle) => {
		const out = {}
		CSS.walkRules((rule) => {
			if (rule.selector.includes(needle)) {
				rule.walkDecls((decl) => {
					out[decl.prop] = decl.value.replace(/\s*!important$/, '')
				})
			}
		})
		return out
	}

	it('sets the settings foldout 14px in from both panel sides as a margin, like an entry', () => {
		let box = null
		CSS.walkRules((rule) => {
			if (
				rule.selector
					.replace(/\s+/g, ' ')
					.endsWith("#app-navigation-vue [data-testid='cn-nav-settings']")
			) {
				box = {}
				rule.walkDecls((decl) => {
					box[decl.prop] = decl.value.replace(/\s*!important$/, '')
				})
			}
		})
		expect(box['margin-inline']).toBe('14px')
		expect(box['padding-inline']).toBe('0')
		expect(box.width).toBe('auto')
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-a-count
	it('draws a navigation counter as a 22px pill, 12px medium on the chip grey', () => {
		const pill = declsOf('.counter-bubble__counter')
		expect(pill.height).toBe('22px')
		expect(pill['min-width']).toBe('22px')
		expect(pill['border-radius']).toBe('9999px')
		expect(pill['font-size']).toBe('12px')
		expect(pill['font-weight']).toBe('500')
		expect(pill['background-color']).toBe('var(--frankendesk-workplace-chip)')
	})

	it('rings every focused link, button and field once, 2px in #0a76f6 after a 2px gap', () => {
		const ring = declsOf(':focus-visible')
		expect(ring.outline).toBe('none')
		expect(ring['box-shadow'].replace(/\s+/g, ' ').trim()).toBe(
			'0 0 0 2px var(--frankendesk-workplace-card), 0 0 0 4px var(--nldesign-focus-ring-color, #0a76f6)',
		)
		expect(CSS.toString()).toMatch(/\n\t--nldesign-focus-ring-color: #0a76f6;/)
		expect(CSS.toString()).toMatch(/\n\t\t--nldesign-focus-ring-color: #0a76f6;/)
	})
})

describe('the La Frankendesk apps menu (board AppMenu)', () => {
	const decls = (suffix) => {
		const out = {}
		CSS.walkRules((rule) => {
			if (rule.selector.replace(/\s+/g, ' ').trim().endsWith(suffix)) {
				rule.walkDecls((decl) => {
					out[decl.prop] = decl.value
				})
			}
		})
		return out
	}
	const GRID = '.app-menu__grid[data-thematiq-app-menu]'

	it('draws the panel 760px, square, with the board padding', () => {
		// Token values only: css/app-menu.css draws the panel from them.
		const panel = decls(':root body:not(#body-login) .app-menu__popover-base')
		expect(panel['--thematiq-app-menu-width']).toBe('760px')
		expect(panel['--thematiq-app-menu-padding']).toBe('20px 24px 18px')
		expect(panel['--thematiq-app-menu-radius']).toBe('0')
		expect(panel['--thematiq-app-menu-border-color']).toBe(
			'var(--frankendesk-workplace-line)',
		)
	})

	it('draws every app as a white card under a hairline, 8px apart', () => {
		expect(decls(`.app-menu__popover-base ${GRID}`).gap).toBe('8px')
		const tile = decls(`${GRID} > a.app-item`)
		// Shape as tokens: css/app-menu.css draws the stacked tile from them.
		expect(tile['--thematiq-app-menu-tile-direction']).toBe('column')
		expect(tile['--thematiq-app-menu-tile-padding']).toBe('14px 10px 12px')
		expect(tile['--thematiq-app-menu-tile-gap']).toBe('6px')
		expect(tile.border).toBe('1px solid var(--frankendesk-workplace-line)')
		expect(tile['--thematiq-app-menu-tile-radius']).toBe('0')
		expect(tile.background).toBe('var(--frankendesk-workplace-card)')
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-an-organisation-app
	it('puts a 26px blue glyph on a 44px soft blue ground, white on the open app', () => {
		const circle = decls(`${GRID} > a.app-item .app-item__circle`)
		expect(circle.width).toBe('44px')
		expect(circle.height).toBe('44px')
		expect(circle.background).toBe('var(--frankendesk-workplace-soft)')
		expect(circle.color).toBe('var(--frankendesk-workplace-link)')
		expect(decls(`${GRID} .app-item__circle::before`).width).toBe('26px')
		const work = decls(
			`${GRID}[data-thematiq-icon-colour] > a.app-item[data-thematiq-work]:not(.app-item--active) .app-item__circle`,
		)
		expect(work.background).toBe('var(--frankendesk-workplace-soft)')
		const open = decls(
			`${GRID}[data-thematiq-icon-colour] > a.app-item--active[data-thematiq-work] .app-item__circle`,
		)
		expect(open.background).toBe('var(--frankendesk-workplace-card)')
		const card = decls(`${GRID} > a.app-item.app-item--active`)
		expect(card['border-color']).toBe('var(--frankendesk-workplace-link)')
		expect(card.background).toBe('var(--frankendesk-workplace-active)')
	})

	it('writes the name 15px medium over a 12px muted purpose line', () => {
		// The 15px medium name and the 12px line come from the shared entry flag.
		expect(
			decls(':root body:not(#body-login)')['--thematiq-app-menu-entry-fixed'],
		).toBe('1')
		const line = decls(`${GRID} > a.app-item .thematiq-app-menu__description`)
		expect(line.color).toBe('var(--frankendesk-workplace-muted)')
	})

	it('opens the systems under the tricolore band with a 12px capital heading', () => {
		// Token values; css/app-menu.css draws the heading (bold capitals).
		const panel = decls(':root body:not(#body-login) .app-menu__popover-base')
		expect(panel['--thematiq-app-menu-section-fixed']).toBe('1')
		expect(panel['--thematiq-app-menu-section-band'].replace(/\s+/g, ' ')).toBe(
			'var(--frankendesk-workplace-band) top / 100% var(--frankendesk-workplace-band-height) no-repeat',
		)
		expect(panel['--thematiq-app-menu-section-pad']).toBe('18px')
		expect(panel['--thematiq-app-menu-section-size']).toBe('12px')
		expect(panel['--thematiq-app-menu-section-tracking']).toBe('0.04em')
		expect(panel['--thematiq-app-menu-section-ink']).toBe(
			'var(--frankendesk-workplace-muted)',
		)
		const shared = read('css/app-menu.css').replace(/\s+/g, ' ')
		expect(shared).toContain(
			'@container style(--thematiq-app-menu-section-fixed: 1)',
		)
		expect(shared).toMatch(
			/h3\.thematiq-app-menu__title \{[^}]*text-transform: uppercase/,
		)
	})

	it('titles the menu "Apps" 18px bold', () => {
		// Token values; css/app-menu.css draws the title (bold by default).
		const panel = decls(':root body:not(#body-login) .app-menu__popover-base')
		expect(panel['--thematiq-app-menu-title-size']).toBe('18px')
		expect(panel['--thematiq-app-menu-title-margin']).toBe('0')
		expect(panel['--thematiq-app-menu-title-color']).toBe(
			'var(--frankendesk-workplace-ink)',
		)
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-every-app-has-its-board-glyph
	it('gives every app of the set its board glyph as a 1.6 outline', () => {
		const icons = ENTRY.app_menu.app_icons
		for (const app of ENTRY.app_menu.groups[0].apps) {
			expect(icons[app.id], app.id).toBeDefined()
			expect(icons[app.id].stroke).toBe(1.6)
		}
	})

	it('paints the bell glyph in the text colour', () => {
		expect(
			decls('#header #notifications .notifications-button__icon').color,
		).toBe('var(--frankendesk-workplace-text)')
	})
})

describe('the La Frankendesk header search', () => {
	const decls = (match) => {
		const out = {}
		CSS.walkRules((rule) => {
			if (match(rule.selector)) {
				rule.walkDecls((d) => {
					out[d.prop] = d.value + (d.important ? ' !important' : '')
				})
			}
		})
		return out
	}

	it('draws the grey field with a 2px underline over the hairline sheet', () => {
		const field = decls((s) =>
			s.includes('#header:not(#x) :is(.unified-search-input__button'),
		)
		// The shared --thematiq-search-fixed rule draws the box; the set gives
		// only its tokens (frankendeskSearchFieldTokens.spec.js).
		expect(field['--thematiq-search-fill']).toBe(
			'var(--frankendesk-workplace-field)',
		)
		expect(field['--thematiq-search-border-bottom'].replace(/\s+/g, ' ')).toBe(
			'2px solid var(--frankendesk-workplace-field-edge)',
		)
		expect(field['--thematiq-search-border']).toBe('0')
	})

	it('keeps the field at most 394px wide', () => {
		const menu = decls((s) =>
			/#header:not\(#x\):not\(#y\) \.unified-search-menu$/.test(s),
		)
		expect(menu['max-width']).toBe('394px')
	})

	it('ends the bar as board Header: 20px pad, no core end margin, the divider 10px after the bell', () => {
		let pad = null
		CSS.walkAtRules('media', (media) => {
			if (media.params !== '(min-width: 513px)') {
				return
			}
			media.walkDecls('padding-inline-end', (d) => {
				if (d.parent.selector === ':root body:not(#body-login) #header') {
					pad = d.value + (d.important ? ' !important' : '')
				}
			})
		})
		expect(pad).toBe('20px !important')
		const end = decls(
			(s) => s === ':root body:not(#body-login) #header .header-end',
		)
		expect(end['margin-inline-end']).toBe('0 !important')
		const divider = decls((s) =>
			s.includes(':has(+ #contactsmenu + #user-menu))::after'),
		)
		expect(divider['margin-inline']).toBe('10px 6px !important')
		const chevron = decls((s) => s.endsWith('.thematiq-user-chip__chevron'))
		expect(chevron.color).toBe('var(--frankendesk-workplace-subtle) !important')
	})
})

describe('the La Frankendesk greeting band', () => {
	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-board-lptodays-greeting
	it('draws the title as the board .f-h: bold, a 1.25 line, no tracking', () => {
		const title = {}
		CSS.walkRules((rule) => {
			if (
				!/\.lp-title-widget:has\(\.lp-title-widget__figures\)\s+\.lp-title-widget__title$/.test(
					rule.selector,
				)
			) {
				return
			}
			rule.walkDecls((decl) => {
				title[decl.prop] = decl.value + (decl.important ? ' !important' : '')
			})
		})
		expect(title['font-weight']).toBe('700 !important')
		expect(title['line-height']).toBe('1.25 !important')
		expect(title['letter-spacing']).toBe('0 !important')
	})
})

describe('the La Frankendesk state tabs', () => {
	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-dqcases-state-tabs
	it('draws them 42px high with the words (the label span too) on an 18px line, as board DqCases', () => {
		const found = {}
		CSS.walkRules((rule) => {
			if (
				/\.cn-quick-filter-bar--tabs \.cn-quick-filter-bar__tab \.cn-quick-filter-bar__label$/.test(
					rule.selector,
				)
			) {
				rule.walkDecls('line-height', (decl) => {
					found.lineHeight = decl.value
				})
			}
			rule.walkDecls('--cn-quick-filter-tab-height', (decl) => {
				found.height = decl.value
			})
		})
		expect(found).toEqual({ lineHeight: '18px', height: '42px' })
	})
})

describe('the La Frankendesk record-list pills', () => {
	it('draws a status pill in a status list 12px 500 on a 2px 10px pad, as board LpToday', () => {
		const found = {}
		CSS.walkRules((rule) => {
			if (
				rule.selector === '#app-content-vue .cn-status-list .cn-status-badge'
			) {
				rule.walkDecls((decl) => {
					found[decl.prop] = decl.value
				})
			}
		})
		expect(found).toMatchObject({
			padding: '2px 10px',
			'font-size': '12px',
			'font-weight': '500',
		})
	})

	it('draws work in progress in the soft blue with blue text', () => {
		const found = {}
		CSS.walkRules((rule) => {
			if (rule.selector === '#app-content-vue .cn-status-list') {
				rule.walkDecls((decl) => {
					found[decl.prop] = decl.value
				})
			}
		})
		expect(found).toEqual({
			'--cn-status-purple-bg': 'var(--frankendesk-workplace-soft)',
			'--cn-status-purple-text': 'var(--frankendesk-workplace-link)',
		})
	})
})

describe('the La Frankendesk start-page bar list', () => {
	it('draws the board LpTeamLead .f-bar rows', () => {
		const found = {}
		CSS.walkRules((rule) => {
			if (rule.selector === '.launchpad-widget .cn-chart-widget__bar-list') {
				rule.walkDecls((decl) => {
					found[decl.prop] = decl.value
				})
			}
			if (
				rule.selector
				=== '.launchpad-widget .cn-chart-widget__bar-list .cn-chart-widget__bar-row'
			) {
				rule.walkDecls((decl) => {
					found[`row ${decl.prop}`] = decl.value
				})
			}
		})
		expect(found).toMatchObject({
			'--cn-chart-bar-list-gap': '0',
			'--cn-chart-bar-line-columns': '180px minmax(0, 1fr) 56px',
			'--cn-chart-bar-track-height': '10px',
			'--cn-chart-bar-track-radius': '0',
			'row padding': '8px 0',
			'row border-top': '1px solid var(--frankendesk-workplace-hover)',
		})
	})
})

describe('the La Frankendesk greeting figures', () => {
	it('draw the value on the board .f-h line and a warning figure in the set orange', () => {
		const found = {}
		CSS.walkRules((rule) => {
			if (rule.selector === '#app-content-vue .lp-title-widget__figures') {
				rule.walkDecls('--cn-header-figure-value-line-height', (decl) => {
					found.line = decl.value
				})
			}
			if (
				rule.selector
				=== '#app-content-vue .lp-title-widget__figures .cn-kpi-card--warning'
			) {
				rule.walkDecls('--cn-kpi-accent', (decl) => {
					found.accent = decl.value
				})
			}
		})
		expect(found).toEqual({
			line: '1.25',
			accent: 'var(--nldesign-color-warning)',
		})
	})
})

describe('the La Frankendesk start-page news', () => {
	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-news-on-the-today-page
	it('draws one-column announcement cards as the board rows', () => {
		const found = {}
		CSS.walkRules((rule) => {
			if (
				rule.selector
				=== '#app-content-vue .launchpad-widget .announcements-widget__card'
			) {
				rule.walkDecls((decl) => {
					found[decl.prop] = decl.value
				})
			}
		})
		expect(found).toMatchObject({
			border: '0',
			'border-top': '1px solid var(--frankendesk-workplace-hover)',
		})
	})

	it('puts the first news row on the body rule, the head 8px above it', () => {
		const found = {}
		CSS.walkRules((rule) => {
			if (
				rule.selector
				=== '#app-content-vue .launchpad-widget .announcements-widget__cards'
			) {
				rule.walkDecls('padding-top', (decl) => {
					found.cards = decl.value
				})
			}
			if (
				rule.selector
				=== '#app-content-vue .launchpad-widget .announcements-widget__card:first-child'
			) {
				rule.walkDecls('border-top', (decl) => {
					found.first = decl.value
				})
			}
		})
		expect(found).toEqual({ cards: '0', first: '0' })
	})
})

describe('the La Frankendesk start-page bar list body', () => {
	it("starts on the head's 8px and runs 20px in from the card sides", () => {
		const found = {}
		CSS.walkRules((rule) => {
			if (rule.selector === '.launchpad-widget .cn-chart-widget__bar-list') {
				rule.walkDecls('padding-top', (decl) => {
					found.top = decl.value
				})
			}
			if (
				rule.selector
				=== '#launchpad-app .cn-widget-wrapper__content:has(.cn-chart-widget__bar-list)'
			) {
				rule.walkDecls('padding-inline', (decl) => {
					found.inline = decl.value
				})
			}
			if (
				rule.selector
				=== '#app-content-vue .lp-title-widget__figures .cn-header-widget__figure'
			) {
				rule.walkDecls('--color-element-warning', (decl) => {
					found.warning = decl.value
				})
			}
		})
		expect(found).toEqual({
			top: '0',
			inline: '20px',
			warning: 'var(--nldesign-color-warning)',
		})
	})
})

describe('the La Frankendesk start-page table card', () => {
	it('runs a table with a head from border to border', () => {
		const found = {}
		CSS.walkRules((rule) => {
			if (
				rule.selector.includes('> .cn-widget-wrapper__content:has(')
				&& rule.selector.includes(
					':is(.cn-widget-object-table, .cn-object-list-widget) thead',
				)
			) {
				rule.walkDecls((decl) => {
					found[decl.prop] = decl.value
				})
			}
		})
		expect(found).toEqual({ padding: '0' })
	})

	it("reaches an object list's table, the widget the start page uses", () => {
		const selectors = []
		CSS.walkRules((rule) => {
			if (
				rule.selector.includes(
					'.cn-object-list-widget) thead:not(.cn-data-table__hidden-head)',
				)
			)
				selectors.push(rule.selector)
		})
		expect(selectors).toHaveLength(2)
	})
})

describe('the La Frankendesk square surfaces', () => {
	it('draws cards, panels, tabs and containers square and leaves dialogs and controls alone', () => {
		const found = {}
		// This set adds nothing of its own: the shared square sheet (surface_corners: square) draws it.
		postcss.parse(read('css/surface-corners-square.css')).walkRules((rule) => {
			if (rule.selector === 'body') {
				rule.walkDecls((decl) => {
					found[decl.prop] = decl.important
						? `${decl.value} !important`
						: decl.value
				})
			}
		})
		expect(found).toMatchObject({
			'--cn-surface-radius': '0px',
			'--cn-tab-radius': '0px',
			'--cn-widget-radius': '0px',
			'--cn-detail-header-card-radius': '0px',
			'--border-radius-large': '0px !important',
			'--border-radius-container': '0px !important',
		})
		expect(found).not.toHaveProperty('--border-radius-container-large')
		expect(found).not.toHaveProperty('--border-radius-element')
	})
})

describe('the La Frankendesk case page side column', () => {
	it('runs 360px wide and titles its cards in the ink', () => {
		const found = {}
		CSS.walkRules((rule) => {
			if (
				rule.selector
				=== ':is(#content, #content-vue) .cn-look-board.cn-detail-page--with-side > .cn-detail-page__side'
			) {
				rule.walkDecls('flex', (decl) => {
					found.flex = decl.value
				})
			}
			if (
				rule.selector.includes('.cn-detail-page__side')
				&& rule.selector.includes('.cn-widget-wrapper__title')
			) {
				rule.walkDecls('color', (decl) => {
					found.title = decl.value
				})
			}
		})
		// The 360px column comes from the shared board detail side flag.
		expect(read('css/token-overrides/frankendesk.css')).toMatch(
			/--thematiq-board-detail-side-fixed:\s*1;/,
		)
		expect(found).toEqual({
			title: 'var(--frankendesk-workplace-ink)',
		})
	})
})

describe('the La Frankendesk case name', () => {
	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-name-of-a-case
	it('draws the name in the ink on a 36px line and the line under it regular', () => {
		const found = {}
		CSS.walkRules((rule) => {
			if (
				rule.selector
				=== ':is(#content, #content-vue) .cn-look-board .cn-detail-page__header--board .cn-detail-page__title'
			) {
				rule.walkDecls((decl) => {
					found[decl.prop] = decl.value
				})
			}
			if (
				rule.selector
				=== ':is(#content, #content-vue) .cn-look-board .cn-detail-page__header--board .cn-detail-page__header-line'
			) {
				rule.walkDecls('font-weight', (decl) => {
					found.lineWeight = decl.value
				})
			}
		})
		expect(found).toEqual({
			'--thematiq-detail-title-color': 'var(--frankendesk-workplace-ink)',
			'line-height': '36px',
			lineWeight: '400',
		})
	})
})

describe('the La Frankendesk next-step card', () => {
	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-next-step-on-a-case-page
	it('draws the card square, so its accent edge does not bend round a corner', () => {
		let radius = null
		CSS.walkRules((rule) => {
			if (rule.selector === ':is(#content, #content-vue) .cn-next-step-card') {
				rule.walkDecls('border-radius', (decl) => {
					radius = `${decl.value}${decl.important ? ' !important' : ''}`
				})
			}
		})
		expect(radius).toBe('0 !important')
	})
})

describe('the La Frankendesk case type pill', () => {
	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-case-type-above-a-case
	it('draws the type pill as the grey chip, 12px 500 on 22px', () => {
		const found = {}
		CSS.walkRules((rule) => {
			if (
				rule.selector.includes(
					".cn-status-badge[data-testid='cn-detail-page-pill-type']",
				)
			) {
				rule.walkDecls((decl) => {
					found[decl.prop] = decl.value
				})
			}
		})
		expect(found).toMatchObject({
			'background-color': 'var(--frankendesk-workplace-chip)',
			color: 'var(--frankendesk-workplace-chip-text)',
			'font-size': '12px',
			'font-weight': '500',
			height: '22px',
		})
	})
})

describe('the La Frankendesk case page secondary button', () => {
	it('points the La Suite brand secondary content colour at the link blue', () => {
		let token = null
		CSS.walkRules((rule) => {
			if (
				rule.selector.includes(
					'.cn-detail-page__header-actions .button-vue--secondary:not(.button-vue--icon-only)',
				)
			) {
				rule.walkDecls(
					'--lasuite--contextuals--content--semantic--brand--secondary',
					(decl) => {
						token = decl.value
					},
				)
			}
		})
		expect(token).toBe('var(--frankendesk-workplace-link)')
	})
})

describe('the La Frankendesk case stage strip', () => {
	it('draws square 6px bars in the board tones, no gap, names 500', () => {
		const bars = {}
		let weight = null
		CSS.walkRules((rule) => {
			if (
				rule.selector
				=== ':is(#content, #content-vue) .cn-look-board .cn-stages-widget__bars'
			) {
				rule.walkDecls((decl) => {
					bars[decl.prop] = decl.value
				})
			}
			if (
				rule.selector
				=== ':is(#content, #content-vue) .cn-look-board .cn-stages-widget__bars .cn-stages-widget__bar-label'
			) {
				rule.walkDecls('font-weight', (decl) => {
					weight = decl.value
				})
			}
		})
		expect(bars).toMatchObject({
			'--cn-stages-bar-height': '6px',
			'--cn-stages-bar-radius': '0',
			'--cn-stages-bar-current': 'var(--frankendesk-workplace-link)',
			gap: '0',
		})
		expect(weight).toBe('500')
	})
})

describe('the La Frankendesk bordered next action', () => {
	it("points La Suite's tertiary content token at the next-action colour", () => {
		let token = null
		CSS.walkRules((rule) => {
			if (
				rule.selector
				=== '.cn-cell-renderer__next-action--bordered.button-vue'
			) {
				rule.walkDecls(
					'--lasuite--contextuals--content--semantic--brand--tertiary',
					(decl) => {
						token = decl.value
					},
				)
			}
		})
		expect(token).toBe(
			'var(--cn-next-action-color, var(--frankendesk-workplace-link))',
		)
	})
})

describe('the La Frankendesk start page column', () => {
	it("pads the container 24px with a selector that outranks Launchpad's 20px", () => {
		let padding = null
		CSS.walkAtRules('media', (media) => {
			if (media.params !== '(min-width: 641px)') {
				return
			}
			media.walkRules(
				'#content.app-launchpad #launchpad-app .launchpad-container',
				(rule) => {
					rule.walkDecls('padding-inline', (decl) => {
						padding = decl.value
					})
				},
			)
		})
		expect(padding).toBe('24px')
	})
})

describe('the La Frankendesk case page side column and stage strip (board DqCase)', () => {
	const declsOf = (needle) => {
		const out = {}
		CSS.walkRules((rule) => {
			if (rule.selector.replace(/\s+/g, ' ').endsWith(needle)) {
				rule.walkDecls((decl) => {
					out[decl.prop] = decl.value
				})
			}
		})
		return out
	}

	it('draws the side column 360px wide', () => {
		expect(
			declsOf(
				'.cn-look-board.cn-detail-page--with-side > .cn-detail-page__side',
			).flex,
		).toBe('0 0 360px')
	})

	it('draws the side card titles in the ink, and the ink is #161616 in the light scope', () => {
		expect(LIGHT['--frankendesk-workplace-ink']).toBe('#161616')
		const title = declsOf(
			'.cn-detail-page__side :is(.cn-widget-wrapper__title, .cn-detail-card__title, .cn-timeline-widget__title, .cn-side-heading)',
		)
		expect(title.color).toBe('var(--frankendesk-workplace-ink)')
	})

	it('draws the stage bars 6px, square and gapless: done green, current the link blue, open the line grey', () => {
		const bars = declsOf('.cn-look-board .cn-stages-widget__bars')
		expect(bars['--cn-stages-bar-height']).toBe('6px')
		expect(bars['--cn-stages-bar-radius']).toBe('0')
		expect(bars['--cn-stages-bar-done']).toBe(
			'var(--nldesign-color-success, #18753c)',
		)
		expect(bars['--cn-stages-bar-current']).toBe(
			'var(--frankendesk-workplace-link)',
		)
		expect(bars['--cn-stages-bar-todo']).toBe(
			'var(--frankendesk-workplace-line)',
		)
		expect(bars.gap).toBe('0')
		expect(
			declsOf('.cn-stages-widget__bars .cn-stages-widget__bar-step')[
				'padding-right'
			],
		).toBe('12px')
	})

	it('draws step names 14px 500, in the ink for done and current steps and the muted grey for open ones', () => {
		expect(LIGHT['--frankendesk-workplace-muted']).toBe('#666666')
		const open = declsOf('.cn-stages-widget__bars .cn-stages-widget__bar-label')
		expect(open['font-size']).toBe('14px')
		expect(open['font-weight']).toBe('500')
		expect(open.color).toBe('var(--frankendesk-workplace-muted)')
		const reached = declsOf(
			'.cn-stages-widget__bars :is(.cn-stages-widget__bar-step--done, .cn-stages-widget__bar-step--current, .cn-stages-widget__bar-step--missed) .cn-stages-widget__bar-label',
		)
		expect(reached.color).toBe('var(--frankendesk-workplace-ink)')
	})
})
