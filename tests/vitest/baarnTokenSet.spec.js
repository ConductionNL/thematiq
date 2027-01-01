/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Gemeente Baarn, read from the files a page loads.
 *
 * The set's header claims that every text pair reaches WCAG AA. These tests
 * compute each pair from the files themselves: css/tokens/baarn.css for the
 * light scheme, and for the dark scheme the generated css/tokens/dark/baarn.css
 * with css/token-overrides/baarn.css on top, in both dark scopes.
 *
 * Two surfaces are not tokens of the set and are named here instead:
 *
 *   - Nextcloud's main background, which cards and the navigation sit on:
 *     #ffffff in the light and #171717 in the dark;
 *   - the selected navigation entry, which Nextcloud 34 and later draw as a
 *     16% wash of the navigation's primary element colour over the main
 *     background, 22% while it is hovered.
 *
 * Baarn is square like baarn.nl: every corner is 0, only a pill stays round.
 *
 * @spec openspec/specs/baarn-token-set/spec.md
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-a-card-title
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-a-new-work-package-on-lptoday
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-a-placement-with-its-own-colours-keeps-them
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-a-tile-in-the-accent-colour
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-an-opted-in-placement-turns-grey
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-baarn-resolves-its-layout
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-birthdays-on-lptoday
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-cards-on-the-case-page-and-the-start-page
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-controls-cards-and-containers-are-square
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-find-a-colleague-on-lptoday
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-good-morning-on-lptoday
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-light-and-dark-pairs
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-no-uploaded-logo-no-watermark
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-team-files
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-team-files-on-lpdepartment
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-team-files-on-lpdepartment-baarn-sizes-the-compact-files-lists-icon-box-to
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-arms-beside-the-title-and-the-announcement-card
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-attention-heading
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-bar-logo-is-the-boards-arms
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-bars-controls-are-square
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-caption-grey
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-case-page-is-square
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-column-and-its-entries
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-counts
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-department-pages-colleagues
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-department-pages-team-tiles
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-licence-gate-lists-baarn
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-manifest-matches-the-file
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-menu-opens-in-the-boards-order
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-page-headers-more-button
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-page-title-and-section-headings
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-plus-in-the-deep-blue
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-round-marks-stay-round
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-row-height-wins-over-the-librarys
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-selected-entry
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-square-menu
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-start-pages-dossiq-tile
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-texts-name-baarn
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-title-and-the-place
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-today-pages-birthdays-card
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-today-pages-new-colleagues
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-unread-mark-is-gold
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-the-welcome-banner
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-todays-my-cases-card
 * @spec openspec/specs/baarn-token-set/spec.md#scenario-weather-on-lptoday
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const SET_ID = 'baarn'
const ENTRY = JSON.parse(read('token-sets.json')).find((e) => e.id === SET_ID)

/** Nextcloud's own main background per scheme (core theming, not a set token). */
const MAIN_BACKGROUND = { light: '#ffffff', dark: '#171717' }
/**
 * Custom properties declared on the token file's one `:root` rule.
 *
 * @param {string} css The stylesheet.
 * @return {Record<string, string>} Property to raw value.
 */
function rootTokens(css) {
	const tokens = {}
	postcss.parse(css).walkRules((rule) => {
		if (rule.parent.type === 'root' && rule.selector.trim() === ':root') {
			rule.walkDecls(/^--/, (d) => {
				tokens[d.prop] = d.value.trim()
			})
		}
	})
	return tokens
}

/**
 * The declarations of a dark stylesheet, per scope: the system preference
 * (`@media`) and the explicit dark theme.
 *
 * @param {string} css A stylesheet that uses the two dark scopes.
 * @return {{media: Record<string, string>, explicit: Record<string, string>}} Each scope's declarations.
 */
function darkScopes(css) {
	const media = {}
	const explicit = {}
	postcss.parse(css).walkRules((rule) => {
		const inMedia =
			rule.parent.type === 'atrule'
			&& /prefers-color-scheme:\s*dark/.test(rule.parent.params)
		const isExplicit =
			rule.parent.type === 'root' && /data-themes\*=/.test(rule.selector)
		if (!inMedia && !isExplicit) {
			return
		}
		rule.walkDecls(/^--/, (d) => {
			;(inMedia ? media : explicit)[d.prop] = d.value
				.replace(/\s*!important$/, '')
				.trim()
		})
	})
	return { media, explicit }
}

/**
 * A `#rrggbb` colour as three channels.
 *
 * @param {string} hex The colour.
 * @return {Array<number>} Red, green and blue, 0 to 255.
 */
function channels(hex) {
	const match = /^#([0-9a-f]{6})$/i.exec(hex.trim())
	if (match === null) {
		throw new Error('not a #rrggbb colour: ' + hex)
	}
	return [0, 2, 4].map((at) => parseInt(match[1].slice(at, at + 2), 16))
}

/**
 * WCAG relative luminance.
 *
 * @param {string} hex The colour.
 * @return {number} The luminance, 0 to 1.
 */
function luminance(hex) {
	const [r, g, b] = channels(hex).map((value) => {
		const c = value / 255
		return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
	})
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * WCAG contrast ratio of two opaque colours.
 *
 * @param {string} first One colour.
 * @param {string} second The other.
 * @return {number} The ratio, 1 to 21.
 */
function ratio(first, second) {
	const [hi, lo] = [luminance(first), luminance(second)].sort((a, b) => b - a)
	return (hi + 0.05) / (lo + 0.05)
}

/**
 * `color-mix(in srgb, colour share, base)`: what Nextcloud draws for the
 * selected navigation entry.
 *
 * @param {string} colour The colour mixed in.
 * @param {string} base The surface under it.
 * @param {number} share The share of `colour`, 0 to 1.
 * @return {string} The resulting `#rrggbb`.
 */
function mix(colour, base, share) {
	const top = channels(colour)
	const under = channels(base)
	return (
		'#'
		+ top
			.map((value, index) =>
				Math.round(value * share + under[index] * (1 - share))
					.toString(16)
					.padStart(2, '0'),
			)
			.join('')
	)
}

const LIGHT = rootTokens(read('css/tokens/baarn.css'))
const GENERATED = darkScopes(read('css/tokens/dark/baarn.css'))
const OVERRIDES = darkScopes(read('css/token-overrides/baarn.css'))

/** Each scheme's tokens as a page resolves them, by scheme name. */
const SCHEMES = {
	light: { tokens: LIGHT, main: MAIN_BACKGROUND.light },
	'dark (system preference)': {
		tokens: { ...LIGHT, ...GENERATED.media, ...OVERRIDES.media },
		main: MAIN_BACKGROUND.dark,
	},
	'dark (explicit theme)': {
		tokens: { ...LIGHT, ...GENERATED.explicit, ...OVERRIDES.explicit },
		main: MAIN_BACKGROUND.dark,
	},
}

const SURFACE = '--nldesign-component-content-surface-background-color'

/**
 * The text pairs the set names, for one scheme: `[what, foreground,
 * background, minimum]`. Baarn writes ink on gold, never white, so the
 * solid selected entry carries the entry's own label colour.
 *
 * @param {Record<string, string>} t The scheme's tokens.
 * @param {string} main Nextcloud's main background in that scheme.
 * @return {Array<[string, string, string, number]>} The pairs.
 */
function pairs(t, main) {
	const active = t['--nldesign-component-navigation-active-background-color']
	const text = [
		['text', '--nldesign-color-text'],
		['muted text', '--nldesign-color-text-muted'],
		['link', '--nldesign-color-link'],
		['link hover', '--nldesign-color-link-hover'],
		['error text', '--nldesign-color-error'],
		['success text', '--nldesign-color-success'],
		['warning text', '--nldesign-color-warning'],
	]

	return [
		...text.map(([what, token]) => [what + ' on a card', t[token], main, 4.5]),
		...text.map(([what, token]) => [
			what + ' on the workspace',
			t[token],
			t[SURFACE],
			4.5,
		]),
		[
			'primary button label',
			t['--nldesign-color-button-primary-text'],
			t['--nldesign-color-button-primary-background'],
			4.5,
		],
		[
			'primary text on the primary',
			t['--nldesign-color-primary-text'],
			t['--nldesign-color-primary'],
			4.5,
		],
		[
			'text on the primary-light wash',
			t['--nldesign-color-primary-light-text'],
			t['--nldesign-color-primary-light'],
			4.5,
		],
		[
			'header text',
			t['--nldesign-color-header-text'],
			t['--nldesign-color-header-background'],
			4.5,
		],
		[
			'selected navigation label on its wash (Nextcloud 34+)',
			t['--nldesign-component-navigation-active-color'],
			mix(active, main, 0.16),
			4.5,
		],
		[
			'selected navigation label on its hovered wash (Nextcloud 34+)',
			t['--nldesign-component-navigation-active-color'],
			mix(active, main, 0.22),
			4.5,
		],
		[
			'selected navigation label on the solid fill (Nextcloud 32 and 33)',
			t['--nldesign-component-navigation-active-color'],
			active,
			4.5,
		],
		[
			'navigation badge number',
			t['--nldesign-component-navigation-badge-color'],
			t['--nldesign-component-navigation-badge-background-color'],
			4.5,
		],
		...['info', 'success', 'warning', 'error'].map((kind) => [
			kind + ' pill label on its tint',
			t['--nldesign-component-status-badge-' + kind + '-color'],
			t['--nldesign-component-status-badge-' + kind + '-background-color'],
			4.5,
		]),
		[
			'control border against a card (3:1, WCAG 1.4.11)',
			t['--nldesign-color-border-dark'],
			main,
			3,
		],
		[
			'attention text on the attention ground',
			t['--nldesign-website-attention-color'],
			t['--nldesign-website-attention-background-color'],
			4.5,
		],
		[
			'notice text on the notice ground',
			t['--nldesign-website-notice-color'],
			t['--nldesign-website-notice-background-color'],
			4.5,
		],
		...[
			['text', '--nldesign-color-text'],
			['muted text', '--nldesign-color-text-muted'],
			['link', '--nldesign-color-link'],
			['link hover', '--nldesign-color-link-hover'],
		].map(([what, token]) => [
			what + ' on the site surface',
			t[token],
			t['--nldesign-color-surface'],
			4.5,
		]),
	]
}

describe('baarn: the manifest entry', () => {
	it('is a restricted nldesign set with the primary and the workspace colour', () => {
		expect(ENTRY.name).toBe('Gemeente Baarn')
		expect(ENTRY.design_system).toBe('nldesign')
		expect(ENTRY.licence.restricted).toBe(true)
		expect(ENTRY.theming.primary_color.toLowerCase()).toBe(
			LIGHT['--nldesign-color-primary'].toLowerCase(),
		)
		expect(ENTRY.theming.background_color.toLowerCase()).toBe(
			LIGHT[SURFACE].toLowerCase(),
		)
	})

	it('ships no logo: an administrator uploads it', () => {
		expect(ENTRY.theming.logo).toBeUndefined()
		expect(ENTRY.theming.logo_dark).toBeUndefined()
	})

	it('draws the uploaded header logo as its emblem beside the page title, nothing without one', () => {
		expect(read('css/tokens/baarn.css')).toMatch(
			/--nldesign-emblem-url:\s*var\(--image-logoheader,\s*none\);/,
		)
	})

	it('carries the light layout, the stripe, the soft entry and the workplace bar as its layout defaults', () => {
		expect(ENTRY.layout).toEqual({
			workplace_layout: 'light',
			brand_stripe: true,
			navigation_width: 264,
			navigation_active_style: 'soft',
			header_style: 'workplace',
			workplace_bar_logo: 'wordmark',
			navigation_entry_style: 'flat',
			surface_corners: 'square',
		})
	})
})

describe('baarn: the palette', () => {
	it('uses the site blue for actions, a deeper blue for text-size links, and gold as the accent', () => {
		expect(LIGHT['--nldesign-color-primary']).toBe('#1A7ABF')
		expect(LIGHT['--nldesign-color-primary-hover']).toBe('#156299')
		expect(LIGHT['--nldesign-color-link']).toBe('#176BA8')
		expect(LIGHT['--nldesign-color-button-primary-background']).toBe('#1A7ABF')
		expect(
			LIGHT['--nldesign-component-navigation-active-background-color'],
		).toBe('#E0AD10')
	})

	it('pins the board colours the Today and department scenarios name', () => {
		expect(LIGHT['--baarn-color-blue-deep']).toBe('#156299')
		expect(LIGHT['--baarn-color-blue-light']).toBe('#E8F2F9')
		expect(LIGHT['--baarn-color-ink']).toBe('#333333')
		expect(LIGHT['--baarn-color-gold-ink']).toBe('#7A4F00')
		expect(LIGHT['--nl-color-grey-light']).toBe('#F0F1F3')
	})

	it('writes ink on gold, never white', () => {
		expect(LIGHT['--nldesign-component-navigation-active-color']).toBe('#333333')
		expect(LIGHT['--nldesign-component-navigation-badge-color']).toBe('#333333')
		expect(ratio('#ffffff', '#E0AD10')).toBeLessThan(3)
	})

	it('is square like baarn.nl: 0 for controls, cards and containers, the pill stays round', () => {
		for (const token of [
			'--nldesign-border-radius',
			'--nldesign-border-radius-small',
			'--nldesign-border-radius-large',
			'--nldesign-border-radius-rounded',
			'--nldesign-website-border-radius',
			'--nldesign-website-border-radius-large',
		]) {
			expect(LIGHT[token], token).toBe('0px')
		}
		expect(LIGHT['--nldesign-border-radius-pill']).toBe('100px')
	})

	it('keeps the square corners in both dark scopes', () => {
		for (const scope of [
			GENERATED.media,
			GENERATED.explicit,
			OVERRIDES.media,
			OVERRIDES.explicit,
		]) {
			const radii = Object.keys(scope).filter((prop) => /radius/.test(prop))
			expect(radii).toEqual([])
		}
	})

	it('declares the stripe as gold under the logo and blue for the rest, 4px high', () => {
		expect(
			[1, 2, 3].map((n) => LIGHT['--nldesign-brand-stripe-color-' + n]),
		).toEqual(['#E0AD10', '#1A7ABF', '#1A7ABF'])
		expect(
			[1, 2, 3].map((n) => LIGHT['--nldesign-brand-stripe-ratio-' + n]),
		).toEqual(['1', '4', '4'])
		expect(LIGHT['--nldesign-brand-stripe-height']).toBe('4px')
	})
})

describe('baarn: every text pair reaches AA', () => {
	for (const [scheme, { tokens, main }] of Object.entries(SCHEMES)) {
		it('in the ' + scheme + ' scheme', () => {
			const failing = pairs(tokens, main)
				.map(([what, fg, bg, minimum]) => ({
					what,
					fg,
					bg,
					minimum,
					measured: Math.floor(ratio(fg, bg) * 100) / 100,
				}))
				.filter((pair) => pair.measured < pair.minimum)

			expect(failing).toEqual([])
		})
	}

	it('measures real pairs: a pair that fails is reported, not skipped', () => {
		// The control for the loop above: the site's own blue on its own grey
		// band misses AA, which is why text-size blue is the deeper #176BA8.
		expect(ratio('#1A7ABF', '#F4F4F4')).toBeLessThan(4.5)
		expect(ratio('#176BA8', '#F4F4F4')).toBeGreaterThan(5.1)
	})
})

describe('baarn: the dark workspace', () => {
	it('gets the workspace below the cards from the generator, in both dark scopes', () => {
		for (const scope of [OVERRIDES.media, OVERRIDES.explicit]) {
			expect(scope[SURFACE]).toBeUndefined()
		}
		for (const scope of [GENERATED.media, GENERATED.explicit]) {
			expect(scope[SURFACE]).toBe('#121315')
			expect(scope['--color-background-plain']).toBe(scope[SURFACE])
			expect(luminance(scope[SURFACE])).toBeLessThan(
				luminance(MAIN_BACKGROUND.dark),
			)
		}
	})
})

describe('baarn: the font', () => {
	it('names Calibri first and Carlito, which thematiq serves, as its stand-in', () => {
		const family = LIGHT['--nldesign-font-family']
		expect(family.startsWith('Calibri, Carlito')).toBe(true)
		expect(ENTRY.font.family).toBe('Calibri')
		expect(ENTRY.font.selfHosted).toBe(false)
		expect(
			fs.existsSync(
				path.join(ROOT, 'css/fonts/carlito-latin-400-normal.woff2'),
			),
		).toBe(true)
		expect(/font-family:\s*'Carlito'/.test(read('css/fonts.css'))).toBe(true)
	})
})

describe('baarn: the selected entry in the dark', () => {
	it('carries one label that reads on the solid fill and on the dark wash', () => {
		for (const scope of [OVERRIDES.media, OVERRIDES.explicit]) {
			const fill =
				scope['--nldesign-component-navigation-active-background-color']
			const label = scope['--nldesign-component-navigation-active-color']
			expect(ratio(label, fill)).toBeGreaterThan(4.5)
			expect(
				ratio(label, mix(fill, MAIN_BACKGROUND.dark, 0.16)),
			).toBeGreaterThan(4.5)
		}
	})
})

describe('baarn: the workplace bar and the login watermark draw the uploaded header logo', () => {
	it("sizes the bar logo as the board's 34px arms with 10px to the organisation", () => {
		expect(LIGHT['--thematiq-bar-logo-width']).toBe('34px')
		expect(LIGHT['--thematiq-bar-logo-height']).toBe('34px')
		expect(LIGHT['--thematiq-bar-logo-gap']).toBe('0px')
	})

	it('names no image of its own for the watermark, only the uploaded header logo', () => {
		expect(LIGHT['--nldesign-login-watermark-image']).toBe(
			'var(--image-logoheader, none)',
		)
		// The emblem beside a page title (LpToday, LpStart) is the same uploaded logo.
		expect(LIGHT['--nldesign-emblem-url']).toBe('var(--image-logoheader, none)')
	})
})

describe('baarn: the apps menu of the AppMenu board', () => {
	it("groups the organisation's own apps first, in the board's order, then Nextcloud", () => {
		const [work, nextcloud] = ENTRY.app_menu.groups
		expect(work.apps.slice(0, 8).map((a) => a.id)).toEqual([
			'launchpad',
			'dossiq',
			'pipelinq',
			'decidiq',
			'learniq',
			'portaliq',
			'opencatalogi',
			'thematiq',
		])
		for (const app of work.apps.slice(0, 8)) {
			expect(app.description, app.id).toBeTruthy()
		}
		expect(nextcloud.title.en).toBe('Nextcloud')
		expect(nextcloud.apps.map((a) => a.id)).toContain('files')
	})

	it('speaks of Baarn, Dutch first, plain language, never of another municipality', () => {
		const texts = [
			ENTRY.app_menu.hint,
			ENTRY.app_menu.manage_label,
			ENTRY.app_menu.others_title,
		]
		for (const group of ENTRY.app_menu.groups) {
			texts.push(group.title)
			for (const app of group.apps) {
				texts.push(app.description)
			}
		}
		for (const text of texts) {
			expect(Object.keys(text)).toEqual(['nl', 'en'])
			expect(text.nl.length).toBeGreaterThan(0)
			expect(text.en.length).toBeGreaterThan(0)
			expect(text.nl + text.en).not.toMatch(/—|Zuiddrecht/)
			expect(text.nl).not.toMatch(/\b[Uu]w?\b/)
		}
		expect(JSON.stringify(ENTRY.app_menu)).toContain('My Baarn')
	})
})

describe('baarn: the square top bar of the DqHeader board', () => {
	const OVERRIDES = read('css/token-overrides/baarn.css')
	const rule = (selector) => {
		const at = OVERRIDES.indexOf(selector)
		expect(at, selector).toBeGreaterThan(-1)
		return OVERRIDES.slice(at, OVERRIDES.indexOf('}', at))
	}

	it('squares the search field, the icon buttons and the initials', () => {
		expect(rule(':root body:not(#body-login) #header {')).toMatch(
			/--thematiq-icon-radius:\s*0;/,
		)
		const square = rule('#header .thematiq-user-chip__avatar {')
		expect(rule(':root body:not(#body-login) #header {')).toMatch(
			/--thematiq-search-square:\s*1;/,
		)
		expect(square).toMatch(/border-radius:\s*0 !important;/)
	})

	it("draws the [+] as the set's light blue square with the deep blue plus, AA", () => {
		const css = read('css/token-overrides/baarn.css')
		const at = css.indexOf(
			':root body:not(#body-login) #header .thematiq-quick-add__button {',
		)
		expect(at).toBeGreaterThan(-1)
		const body = css.slice(at, css.indexOf('}', at))
		expect(body).toMatch(/background:\s*var\(--nldesign-color-primary-light\);/)
		const plus = css.slice(
			css.indexOf(
				':root body:not(#x):not(#y) #header .thematiq-quick-add .thematiq-quick-add__button,',
			),
		)
		expect(plus).toMatch(
			/^[^{]*\.thematiq-quick-add__button svg,\s*[^{]*\.thematiq-quick-add__button svg \* \{\s*color:\s*var\(--nldesign-color-primary-light-text\) !important;/,
		)
		expect(
			ratio(
				LIGHT['--nldesign-color-primary-light-text'],
				LIGHT['--nldesign-color-primary-light'],
			),
		).toBeGreaterThanOrEqual(4.5)
	})

	it("marks unread notifications with a square of the arms' gold", () => {
		expect(rule(':root body:not(#body-login) #header {')).toMatch(
			/--thematiq-bell-unread:\s*var\(--baarn-color-gold\);/,
		)
		expect(
			rule('.header-menu__trigger:has(.notification__dot)::after {'),
		).toMatch(/border-radius:\s*0;/)
	})
})

describe('baarn: the app navigation of the DqSidebar board', () => {
	const OVERRIDES = read('css/token-overrides/baarn.css')
	const LIGHT = rootTokens(read('css/tokens/baarn.css'))
	const section = OVERRIDES.slice(OVERRIDES.indexOf('4. THE APP NAVIGATION'))
	const rule = (selector) => {
		const at = section.indexOf(selector)
		expect(at, selector).toBeGreaterThan(-1)
		return section.slice(at, section.indexOf('}', at))
	}

	it('draws the column 14px in with a rule on its end, so entries are 235px', () => {
		expect(OVERRIDES).toMatch(/--thematiq-nav-column-fixed:\s*1;/)
		// The rule on the column's end is the shared nav-end rule; baarn sets the flag.
		expect(OVERRIDES).toMatch(/--thematiq-nav-end-rule:\s*1;/)
	})

	it('squares the create button, the entries, the settings row and the counts', () => {
		// The create button through the shared --thematiq-nav-new-sized rule
		// (tests/vitest/navNewSized.spec.js): 42px, square.
		expect(read('css/token-overrides/baarn.css')).toMatch(
			/--thematiq-nav-new-sized:\s*1;/,
		)
		expect(read('css/token-overrides/baarn.css')).toMatch(
			/--thematiq-nav-new-height:\s*42px;/,
		)
		expect(read('css/token-overrides/baarn.css')).toMatch(
			/--thematiq-nav-new-radius:\s*0;/,
		)
		expect(
			rule(':is(.app-navigation-entry, .app-navigation-entry-link) {'),
		).toMatch(/border-radius:\s*0 !important;/)
		// The settings row is square through the shared flat sheet's radius token,
		// which baarn leaves at its default of 0.
		expect(read('css/navigation-entry-flat.css')).toMatch(
			/border-radius:\s*var\(--thematiq-nav-settings-radius, 0\) !important;/,
		)
		expect(OVERRIDES).not.toMatch(/--thematiq-nav-settings-radius/)
		expect(rule('.button-vue__icon {')).not.toMatch(/border-radius/)
		// The count badge is squared through the shared badge's radius token.
		expect(OVERRIDES).toMatch(/--thematiq-nav-count-radius:\s*0;/)
	})

	it('sets entries at 34px in 14px medium and the button at regular weight', () => {
		// The entry weight is the light layout's --thematiq-nav-font-weight token.
		expect(OVERRIDES).toMatch(/--thematiq-nav-font-weight:\s*500;/)
		expect(OVERRIDES).toMatch(/--thematiq-nav-name-font-size:\s*14px;/)
		expect(OVERRIDES).not.toMatch(/--thematiq-nav-name-row/)
		expect(rule('.button-vue {\n\tfont-size: 15px')).toMatch(
			/font-weight:\s*400 !important;/,
		)
	})

	it("holds every row at the shell canon's 34px with :root strength", () => {
		const rows = rule(
			' :is(.app-navigation-list, .app-navigation__body) :is(.app-navigation-entry, .app-navigation-entry-link) {',
		)
		expect(rows).toMatch(/height:\s*34px !important;/)
		expect(rows).toMatch(/min-height:\s*34px !important;/)
		// the 40px footer rows are the shared rule behind the flag
		expect(OVERRIDES).toMatch(/--thematiq-nav-footer-sized:\s*1;/)
		expect(rule('.app-navigation-entry-wrapper {\n\tmin-height: 34px;')).toMatch(
			/font-weight:\s*500;/,
		)
	})

	it("captions in the board's grey, AA on white, and in the muted text in the dark", () => {
		expect(rule('.app-navigation-caption__name {')).toMatch(
			/--thematiq-nav-caption-color:\s*var\(--baarn-navigation-caption-color\);/,
		)
		const grey = section.match(
			/--baarn-navigation-caption-color:\s*(#[0-9a-f]{6});/i,
		)[1]
		expect(grey.toLowerCase()).toBe('#6f6f6f')
		expect(ratio(grey, MAIN_BACKGROUND.light)).toBeGreaterThanOrEqual(4.5)
		const dark = darkScopes(OVERRIDES)
		expect(dark.media['--baarn-navigation-caption-color']).toBe(
			'var(--nldesign-color-text-muted)',
		)
		expect(dark.explicit['--baarn-navigation-caption-color']).toBe(
			'var(--nldesign-color-text-muted)',
		)
	})

	it('labels the entry you are on in the deep gold, readable on the gold wash', () => {
		expect(LIGHT['--baarn-color-gold-ink']).toBe('#7A4F00')
		expect(section).toMatch(
			/--baarn-navigation-active-color:\s*var\(--baarn-color-gold-ink\);/,
		)
		expect(
			ratio(
				LIGHT['--baarn-color-gold-ink'],
				LIGHT['--nldesign-color-accent-light'],
			),
		).toBeGreaterThanOrEqual(4.5)
	})

	it('keeps the dark label of the soft style in both dark scopes', () => {
		const dark = darkScopes(OVERRIDES)
		expect(dark.media['--baarn-navigation-active-color']).toBe(
			'var(--nldesign-color-accent-text)',
		)
		expect(dark.explicit['--baarn-navigation-active-color']).toBe(
			'var(--nldesign-color-accent-text)',
		)
	})

	it('counts in the gold with ink figures, AA', () => {
		expect(
			rule(
				':is(.counter-bubble__counter, .cn-app-nav__count):not(#header *) {',
			),
		).toMatch(/--nldesign-component-navigation-badge-background-color/)
		const count = rule(
			':is(.counter-bubble__counter, .cn-app-nav__count):not(#header *) {',
		)
		// The 22px shape comes from the shared count badge flag.
		expect(OVERRIDES).toMatch(/--thematiq-nav-count-badge:\s*1;/)
		expect(count).toMatch(
			/color: var\(--nldesign-component-navigation-badge-color\) !important;/,
		)
		expect(
			ratio(
				LIGHT['--nldesign-component-navigation-badge-color'],
				LIGHT['--nldesign-component-navigation-badge-background-color'],
			),
		).toBeGreaterThanOrEqual(4.5)
	})
})

describe('baarn: the square apps menu of the AppMenu board', () => {
	const OVERRIDES = read('css/token-overrides/baarn.css')
	const section = OVERRIDES.slice(OVERRIDES.indexOf('5. THE APPS MENU'))

	it('squares the panel, the tiles, the app icons and the Create chips', () => {
		// The panel and its popper corner read the shared token (css/app-menu.css).
		expect(section).toMatch(/--thematiq-app-menu-radius:\s*0;/)
		expect(section).not.toMatch(/\.app-menu__popover-base \.app-menu__popover\b/)
		for (const part of [
			'> a.app-item',
			'.app-item__circle',
			'.thematiq-app-menu__create-icon',
			'.thematiq-app-menu__settings',
		]) {
			expect(section).toContain(part)
		}
	})

	it('opens the panel at the apps button and titles it as a light blue heading', () => {
		expect(section).toMatch(/--thematiq-app-menu-shift-x:\s*-34px;/)
		expect(section).toMatch(
			/color:\s*var\(--nldesign-color-primary\) !important;\s*font-weight:\s*300 !important;/,
		)
	})
})

describe('baarn: the light blue headings of the launchpad boards', () => {
	const OVERRIDES = read('css/token-overrides/baarn.css')
	const section = OVERRIDES.slice(OVERRIDES.indexOf('6. THE LAUNCHPAD HEADINGS'))

	it("sets card titles light in the blue on the boards' 24px line", () => {
		expect(section).toMatch(
			/#launchpad-app \.cn-widget-wrapper \.cn-widget-wrapper__title \{\s*color:\s*var\(--nldesign-color-primary\) !important;\s*font-weight:\s*300 !important;\s*line-height:\s*24px !important;/,
		)
	})

	it('sets the page title and the section headings light in the blue', () => {
		for (const part of [
			'.cn-header-widget__title',
			'.lp-title-widget__title',
			'.lp-section-heading__title',
		]) {
			expect(section).toContain(part)
		}
		const rule = section.slice(
			section.indexOf('.lp-section-heading .lp-section-heading__title'),
		)
		expect(rule).toMatch(
			/^[^{]*\)\s*\{\s*color:\s*var\(--nldesign-color-primary\) !important;\s*font-weight:\s*300 !important;\s*\}/,
		)
	})

	it('squares the launchpad cards through the shared square card rule', () => {
		expect(read('css/token-overrides/baarn.css')).toMatch(
			/--thematiq-widget-card-square:\s*1;/,
		)
		expect(section).not.toMatch(
			/\.cn-widget-wrapper:not\(\.cn-widget-wrapper--chromeless\):not\(\.cn-widget-wrapper--borderless\) \{\s*border-radius/,
		)
	})

	it('keeps the blue readable on the white card', () => {
		const LIGHT = rootTokens(read('css/tokens/baarn.css'))
		expect(
			ratio(LIGHT['--nldesign-color-primary'], '#ffffff'),
		).toBeGreaterThanOrEqual(4.5)
	})
})

describe('baarn: the Today page of the LpToday board', () => {
	const OVERRIDES = read('css/token-overrides/baarn.css')
	const section = OVERRIDES.slice(OVERRIDES.indexOf('7. THE TODAY PAGE'))

	it('draws the welcome banner flat in the deep blue, without the skyline', () => {
		expect(section).toMatch(
			/\.launchpad-widget--banner \.cn-header-widget \{\s*background-color:\s*var\(--baarn-color-blue-deep\) !important;\s*background-image:\s*none !important;/,
		)
	})

	it('draws the weather sun in the board amber without touching the warning colour', () => {
		expect(section).toMatch(
			/:root #launchpad-app \{\s*--lp-weather-icon-color:\s*#e0a030;\s*\}/,
		)
		expect(OVERRIDES).not.toMatch(/--color-warning:/)
		expect(read('css/tokens/baarn.css')).toMatch(
			/--nldesign-color-warning: #7A4F00;/,
		)
	})

	it('sets the launchpad people rows on the set 1.5 line', () => {
		expect(OVERRIDES).toMatch(
			/#launchpad-app \.cn-people-widget \.cn-people-widget__name,\s*:root #launchpad-app \.cn-people-widget \.cn-people-widget__sub \{\s*line-height:\s*1\.5;\s*\}/,
		)
	})

	it('draws the birthday day chips square, today in the light blue', () => {
		expect(OVERRIDES).toMatch(
			/#launchpad-app \.cn-people-widget \{\s*--cn-people-day-radius:\s*0;\s*--cn-people-day-bg:\s*var\(--nl-color-grey-light\);\s*--cn-people-day-fg:\s*var\(--baarn-color-ink\);\s*--cn-people-day-today-bg:\s*var\(--baarn-color-blue-light\);\s*--cn-people-day-today-fg:\s*var\(--baarn-color-blue-deep\);/,
		)
	})

	it('sets the banner text as the board: centred, 18px 20px, bold 24px greeting', () => {
		expect(section).toMatch(
			/\.launchpad-widget--banner \.cn-header-widget \.cn-header-widget__content \{\s*justify-content:\s*center !important;\s*padding:\s*18px 20px !important;\s*gap:\s*6px !important;/,
		)
		expect(section).toMatch(
			/\.cn-header-widget__date \{\s*font-size:\s*13px !important;/,
		)
		expect(section).toMatch(
			/\.launchpad-widget--banner \.cn-header-widget \.cn-header-widget__title \{\s*font-size:\s*24px !important;\s*font-weight:\s*700 !important;\s*line-height:\s*1\.2 !important;/,
		)
		expect(section).toMatch(
			/\.cn-header-widget__subtitle \{\s*font-size:\s*14px !important;\s*line-height:\s*1\.4 !important;/,
		)
	})

	it('squares the welcome banner and the brand tiles', () => {
		expect(section).toMatch(
			/\.cn-header-widget \{[^}]*border-radius:\s*0 !important;/,
		)
		expect(section).toMatch(
			/#launchpad-app \.tile-widget \{\s*border-radius:\s*0 !important;/,
		)
		expect(section).toMatch(
			/\.launchpad-widget--banner \.cn-widget-wrapper \{\s*border-radius:\s*0 !important;/,
		)
		expect(section).toMatch(
			/\.lp-more-menu__trigger \{\s*--nldesign-component-button-font-weight:\s*400 !important;/,
		)
		// NcButton's label span reads --font-weight-element (bold when unset).
		expect(section).toMatch(
			/\.lp-more-menu__trigger \{[^}]*--font-weight-element:\s*400 !important;/,
		)
		expect(section).toMatch(
			/\.launchpad-widget--announcement-flat \.announcement-card__title \{\s*color:\s*var\(--nldesign-color-primary\) !important;\s*font-weight:\s*300 !important;/,
		)
	})

	it('sets the attention heading light in the blue like a card title', () => {
		expect(section).toMatch(
			/\.attention-widget \.attention-widget__heading \{\s*color:\s*var\(--nldesign-color-primary\) !important;\s*font-weight:\s*300 !important;/,
		)
	})

	it('keeps white readable on the deep blue', () => {
		const LIGHT = rootTokens(read('css/tokens/baarn.css'))
		expect(
			ratio('#ffffff', LIGHT['--baarn-color-blue-deep']),
		).toBeGreaterThanOrEqual(4.5)
	})
})

describe('baarn: the tile colours (board LpDepartment)', () => {
	const OVERRIDES = read('css/token-overrides/baarn.css')
	const section = OVERRIDES.slice(OVERRIDES.indexOf('/* 8. THE TILE COLOURS'))

	it('names the eight tile colours in the Baarn palette', () => {
		for (const [token, value] of [
			['--sc-primary', 'var(--baarn-color-blue)'],
			['--sc-primary-deep', 'var(--baarn-color-blue-deep)'],
			['--sc-accent', 'var(--baarn-color-gold)'],
			['--sc-accent-deep', 'var(--baarn-color-gold-ink)'],
			['--sc-work-ink', 'var(--baarn-color-ink)'],
			['--sc-work-text', 'var(--baarn-color-ink)'],
			['--sc-work-muted', 'var(--baarn-color-muted)'],
			['--sc-work-field', '#878787'],
		]) {
			expect(section).toContain(`${token}: ${value};`)
		}
	})

	it('leaves the tile colours of every other set alone', () => {
		const others = fs
			.readdirSync(path.join(ROOT, 'css/token-overrides'))
			.filter((f) => f.endsWith('.css') && f !== 'baarn.css')
		for (const f of others) {
			expect(read(`css/token-overrides/${f}`)).not.toMatch(/--sc-accent:/)
		}
	})
})

describe("baarn: Dossiq is square, as the boards' shape", () => {
	const OVERRIDES = read('css/token-overrides/baarn.css')
	const section = OVERRIDES.slice(OVERRIDES.indexOf('/* 9. DOSSIQ IS SQUARE'))

	it("squares every corner in Dossiq's content, sidebar and dialogs", () => {
		expect(section).toMatch(
			/\.app-dossiq :is\(#app-content-vue, #app-content, #app-sidebar-vue, \.app-sidebar\) :not\(/,
		)
		expect(section).toMatch(
			/:has\(\.app-dossiq\) :is\(\.modal-container, \.v-popper__inner\) :not\(/,
		)
		expect(section).toMatch(/\{\s*border-radius:\s*0 !important;\s*\}/)
	})

	it('keeps the round marks round: avatars, chips, pills, badges, radios, loaders', () => {
		for (const keep of [
			"[class*='avatar']",
			"[class*='chip']",
			"[class*='pill']",
			"[class*='badge']",
			"input[type='radio']",
			"[class*='loading']",
		]) {
			expect(section).toContain(keep)
		}
	})

	it("leaves every other set's Dossiq alone", () => {
		const others = fs
			.readdirSync(path.join(ROOT, 'css/token-overrides'))
			.filter((f) => f.endsWith('.css') && f !== 'baarn.css')
		for (const f of others) {
			expect(read(`css/token-overrides/${f}`)).not.toContain(
				'DOSSIQ IS SQUARE',
			)
		}
	})
})

describe('baarn: square surfaces (every demo style, 5 Dec 2026)', () => {
	it('draws cards, panels, tabs and containers square and leaves dialogs and controls alone', () => {
		const found = {}
		// The shared square sheet (surface_corners: square) plus the set's own tile radius.
		for (const file of [
			'css/surface-corners-square.css',
			'css/token-overrides/baarn.css',
		]) {
			postcss.parse(read(file)).walkRules((rule) => {
				if (rule.selector === 'body') {
					rule.walkDecls((decl) => {
						found[decl.prop] = decl.important
							? `${decl.value} !important`
							: decl.value
					})
				}
			})
		}
		expect(found).toMatchObject({
			'--cn-surface-radius': '0px',
			'--cn-tab-radius': '0px',
			'--cn-widget-radius': '0px',
			'--cn-detail-header-card-radius': '0px',
			'--cn-board-card-radius': '0px',
			'--cn-app-tile-radius': '0px',
			'--border-radius-large': '0px !important',
			'--border-radius-container': '0px !important',
		})
		expect(found).not.toHaveProperty('--border-radius-container-large')
		expect(found).not.toHaveProperty('--border-radius-element')
	})
})

describe('baarn: an app tile is a tile like its launcher tiles (board LpDepartment)', () => {
	it('opts in to the shared fills-its-cell rule and carries no rule of its own', () => {
		const sheet = read('css/token-overrides/baarn.css')
		expect(sheet).toMatch(/--thematiq-app-tile-fills-cell:\s*1;/)
		expect(sheet).not.toContain('.cn-app-tile')
		const shared = read('css/component-scopes.css')
		expect(shared).toMatch(
			/@container style\(--thematiq-app-tile-fills-cell: 1\) \{[^}]*width: 100%;[^}]*height: 100%;[^}]*aspect-ratio: auto;/,
		)
	})
})

describe('baarn: square people initials and status marks (board LpDepartment)', () => {
	it("draws a people list's initials badge and status dot with radius 0", () => {
		let found = null
		postcss.parse(read('css/token-overrides/baarn.css')).walkRules((rule) => {
			if (/\.cn-people-widget__list-initials(?![\w-])/.test(rule.selector)) {
				found = rule
			}
		})
		expect(found).not.toBeNull()
		expect(found.selector).toContain('.cn-people-widget__status--dot::before')
		const radius = []
		found.walkDecls('border-radius', (decl) => radius.push(decl.value))
		expect(radius).toEqual(['0'])
	})
})

describe('baarn: the square launchpad pills of the LpToday board', () => {
	const OVERRIDES = read('css/token-overrides/baarn.css')
	const section = OVERRIDES.slice(
		OVERRIDES.indexOf('/* 10. THE LAUNCHPAD PILLS ARE SQUARE'),
	)

	it("draws a record list's status tags square, 20px, 12px 600 on an 8px pad", () => {
		expect(section).toMatch(
			/#launchpad-app \.cn-status-list \.cn-status-badge \{[^}]*height:\s*20px;[^}]*padding:\s*0 8px !important;\s*border-radius:\s*0 !important;\s*font-size:\s*12px !important;\s*font-weight:\s*600 !important;/,
		)
	})

	it('draws work in progress in the light blue with the deep blue text, AA', () => {
		expect(section).toMatch(
			/#launchpad-app \.cn-status-list \{\s*--cn-status-purple-bg:\s*var\(--baarn-color-blue-light\);\s*--cn-status-purple-text:\s*var\(--baarn-color-blue-deep\);/,
		)
		const LIGHT = rootTokens(read('css/tokens/baarn.css'))
		expect(
			ratio(
				LIGHT['--baarn-color-blue-deep'],
				LIGHT['--baarn-color-blue-light'],
			),
		).toBeGreaterThanOrEqual(4.5)
	})

	it("draws the attention card's app tag square in the light grey", () => {
		expect(section).toMatch(
			/\.attention-widget__app \{[^}]*border-radius:\s*0 !important;\s*background:\s*var\(--nl-color-grey-light\) !important;/,
		)
	})

	it("sets the More button's label at 400", () => {
		expect(section).toMatch(
			/\.lp-more-menu__trigger \.button-vue__text \{\s*font-weight:\s*400 !important;/,
		)
	})

	it("leaves every other set's pills alone", () => {
		const others = fs
			.readdirSync(path.join(ROOT, 'css/token-overrides'))
			.filter((f) => f.endsWith('.css') && f !== 'baarn.css')
		for (const f of others) {
			expect(read(`css/token-overrides/${f}`)).not.toContain(
				'THE LAUNCHPAD PILLS ARE SQUARE',
			)
		}
	})
})

describe('baarn: the Team files list of the LpDepartment board', () => {
	const OVERRIDES = read('css/token-overrides/baarn.css')
	const section = OVERRIDES.slice(OVERRIDES.indexOf('/* 11. THE TEAM FILES LIST'))

	it('sets the compact rows to 12px above and below', () => {
		expect(section).toMatch(
			/#launchpad-app \.cn-files-widget--compact \{\s*--cn-files-row-padding-block:\s*12px;/,
		)
	})

	it('draws the file names in the ink, with two ids against the link rule', () => {
		expect(section).toMatch(
			/:root body:not\(#body-login\) #launchpad-app \.cn-files-widget--compact a\.cn-files-widget__row-name[^{]*\{\s*color:\s*var\(--baarn-color-ink\) !important;/,
		)
	})

	it("sizes the compact list's icon box to its 18px icon", () => {
		expect(section).toMatch(
			/#launchpad-app \.cn-files-widget--compact \.cn-files-widget__row-icon \{\s*width:\s*18px;\s*height:\s*18px;/,
		)
	})

	it('drops the header rule of a compact files card and pulls the list 4px up', () => {
		expect(section).toMatch(
			/:has\(> \.cn-widget-wrapper__content \.cn-files-widget--compact\) > \.cn-widget-wrapper__header \{\s*border-bottom:\s*none !important;/,
		)
		expect(section).toMatch(
			/#launchpad-app \.cn-files-widget--compact \{[^}]*margin-top:\s*-4px;/,
		)
	})

	it("leaves every other set's files list alone", () => {
		const others = fs
			.readdirSync(path.join(ROOT, 'css/token-overrides'))
			.filter((f) => f.endsWith('.css') && f !== 'baarn.css')
		for (const f of others) {
			expect(read(`css/token-overrides/${f}`)).not.toContain(
				'cn-files-row-padding-block',
			)
			expect(read(`css/token-overrides/${f}`)).not.toContain(
				'cn-files-widget__row-icon',
			)
			expect(read(`css/token-overrides/${f}`)).not.toContain(
				'cn-files-widget--compact)',
			)
		}
	})
})

describe('baarn neutral people initials (section 12)', () => {
	it('defines the neutral initials token in the light grey with the ink', () => {
		expect(read('css/token-overrides/baarn.css')).toMatch(
			/#launchpad-app \{\s*--cn-people-initials-neutral-bg:\s*var\(--nl-color-grey-light\);\s*--cn-people-initials-neutral-fg:\s*var\(--baarn-color-ink\);/,
		)
	})

	it("no longer overrides every people widget's initials", () => {
		expect(read('css/token-overrides/baarn.css')).not.toMatch(
			/\.cn-people-widget \{\s*--cn-people-list-initials-bg/,
		)
	})
})

describe('baarn neutral status tag (section 13)', () => {
	it("draws a launchpad status list's default badge in the light grey with the ink", () => {
		expect(read('css/token-overrides/baarn.css')).toMatch(
			/#launchpad-app \.cn-status-list \.cn-status-badge--default:not\(\.cn-status-badge--solid\) \{\s*--cn-status-badge-ink:\s*var\(--baarn-color-ink\);\s*background-color:\s*var\(--nl-color-grey-light\);\s*color:\s*var\(--cn-status-badge-ink\);/,
		)
	})
})
describe('baarn card title icon (section 14)', () => {
	it("puts a launchpad card's own title icon 8px before the title", () => {
		const css = read('css/token-overrides/baarn.css')
		expect(css).toMatch(
			/#launchpad-app \.cn-widget-wrapper \.cn-widget-wrapper__header-left:has\(> \.cn-widget-wrapper__title-icon:first-child\) \{\s*gap:\s*8px;\s*\}/,
		)
		expect(css).toMatch(
			/#launchpad-app \.cn-widget-wrapper \.cn-widget-wrapper__title-icon:first-child \{\s*margin-inline:\s*0;\s*\}/,
		)
	})
})
describe('baarn login card (section 17)', () => {
	it('rounds the login card 12px and sets its title in the light heading weight at 36px, login page only', () => {
		const css = read('css/token-overrides/baarn.css')
		expect(css).toMatch(
			/:root body#body-login \{\s*--nldesign-component-login-box-border-radius:\s*12px;\s*\}/,
		)
		expect(css).toMatch(
			/:root body#body-login \.guest-box \.thematiq-login-intro__title \{\s*--thematiq-login-title-font-weight:\s*var\(\s*--nldesign-component-heading-1-font-weight,\s*300\s*\);\s*--thematiq-login-title-line-height:\s*36px;\s*\}/,
		)
		// The shared title rule reads the tokens.
		const login = read('css/workplace-login.css')
		expect(login).toMatch(
			/font-weight:\s*var\(--thematiq-login-title-font-weight, 700\) !important;/,
		)
		expect(login).toMatch(
			/line-height:\s*var\(--thematiq-login-title-line-height, normal\) !important;/,
		)
	})
})
describe('baarn people picture frame (section 15)', () => {
	it('frames a launchpad people picture with a white border and a hairline ring, square', () => {
		const css = read('css/token-overrides/baarn.css')
		expect(css).toMatch(
			/:root body #launchpad-app \.cn-people-widget \.cn-people-widget__list-initials--picture \{\s*--cn-people-list-picture-border:\s*2px solid var\(--color-main-background\);\s*--cn-people-list-picture-ring:\s*0 0 0 1px var\(--baarn-color-line\);\s*--cn-people-list-picture-radius:\s*0;\s*\/\*[\s\S]*?\*\/\s*box-sizing:\s*content-box;\s*font-size:\s*14px;\s*\}/,
		)
	})
})
describe('baarn stat tile alert note (section 16)', () => {
	it('writes a launchpad stat note with the error variant in the gold ink', () => {
		const css = read('css/token-overrides/baarn.css')
		expect(css).toMatch(
			/:root #launchpad-app \.cn-stat-widget__note\.cn-kpi-card__label--error \{\s*color:\s*var\(--baarn-color-gold-ink\);\s*\}/,
		)
	})
})
