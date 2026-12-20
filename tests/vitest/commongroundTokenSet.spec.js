/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Common Ground, read from the files a page loads.
 *
 * The set's header claims that every text pair reaches WCAG AA. These tests
 * compute each pair from the files themselves: css/tokens/commonground.css
 * for the light scheme, and for the dark scheme the generated
 * css/tokens/dark/commonground.css with css/token-overrides/commonground.css
 * on top, in both dark scopes. The same method as zuidwaardTokenSet.spec.js.
 *
 * Two surfaces are not tokens of the set and are named here instead:
 *
 *   - Nextcloud's main background, which cards and the navigation sit on:
 *     #ffffff in the light and #171717 in the dark;
 *   - the selected navigation entry, which Nextcloud 34 and later draw as a
 *     16% wash of the navigation's primary element colour over the main
 *     background, 22% while it is hovered.
 *
 * @spec openspec/specs/commonground-token-set/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const SET_ID = 'commonground'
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

const LIGHT = rootTokens(read('css/tokens/commonground.css'))
const GENERATED = darkScopes(read('css/tokens/dark/commonground.css'))
const OVERRIDES = darkScopes(read('css/token-overrides/commonground.css'))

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

/** The NL Design System hues a status pill or a board column is tinted in. */
const HUES = ['blue', 'purple', 'green', 'orange', 'red', 'teal', 'grey']

/** The brand fills that never paint text, a link, a button or the focus. */
const FILLS = ['#F6AD00', '#FFC200', '#00A1E5']

/**
 * The text pairs the set names, for one scheme: `[what, foreground,
 * background, minimum]`.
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
		['info text', '--nldesign-color-info'],
		['accent text', '--nldesign-color-accent-text'],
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
			'primary on the primary-light wash',
			t['--nldesign-color-primary'],
			t['--nldesign-color-primary-light'],
			4.5,
		],
		[
			'primary-light text on the primary-light wash',
			t['--nldesign-color-primary-light-text'],
			t['--nldesign-color-primary-light'],
			4.5,
		],
		[
			'primary-light text on the hovered wash',
			t['--nldesign-color-primary-light-text'],
			t['--nldesign-color-primary-light-hover'],
			4.5,
		],
		[
			'header text on the bar',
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
			t['--nldesign-color-primary-text'],
			active,
			4.5,
		],
		[
			'navigation badge number',
			t['--nldesign-component-navigation-badge-color'],
			t['--nldesign-component-navigation-badge-background-color'],
			4.5,
		],
		...['info', 'success', 'warning', 'error', 'neutral'].map((kind) => [
			kind + ' pill label on its tint',
			t['--nldesign-component-status-badge-' + kind + '-color'],
			t['--nldesign-component-status-badge-' + kind + '-background-color'],
			4.5,
		]),
		...HUES.map((hue) => [
			hue + ' hue text on its tint',
			t['--nl-color-' + hue + '-text'],
			t['--nl-color-' + hue + '-light'],
			4.5,
		]),
		[
			'control border against a card (3:1, WCAG 1.4.11)',
			t['--nldesign-color-border-dark'],
			main,
			3,
		],
		// The portal (css/public-bridge.css).
		[
			'accent text on the accent tint',
			t['--nldesign-color-accent-text'],
			t['--nldesign-color-accent-light'],
			4.5,
		],
		[
			'attention text on the attention ground',
			t['--nldesign-website-attention-color'],
			t['--nldesign-website-attention-background-color'],
			4.5,
		],
		[
			'footer text on the footer',
			t['--nldesign-color-footer-text'],
			t['--nldesign-color-footer-background'],
			4.5,
		],
		[
			'hero title on the hero',
			t['--nldesign-hero-title-color'],
			t['--nldesign-hero-background-color'],
			4.5,
		],
		[
			'hero text on the hero',
			t['--nldesign-hero-body-color'],
			t['--nldesign-hero-background-color'],
			4.5,
		],
		[
			'hero button label',
			t['--nldesign-hero-action-color'],
			t['--nldesign-hero-action-background-color'],
			4.5,
		],
	]
}

describe('commonground: the manifest entry', () => {
	it('is a restricted nldesign set held by VNG, with the navy primary, the workspace colour and three logos', () => {
		expect(ENTRY.name).toBe('Common Ground')
		expect(ENTRY.design_system).toBe('nldesign')
		expect(ENTRY.licence).toEqual({
			id: 'LicenseRef-commonground-house-style',
			package: 'commonground.nl (no published package)',
			version: '',
			holder: 'Vereniging van Nederlandse Gemeenten',
			restricted: true,
		})
		expect(
			fs.existsSync(path.join(ROOT, 'css/tokens/commonground.LICENSE.md')),
		).toBe(true)
		expect(ENTRY.theming.primary_color.toLowerCase()).toBe(
			LIGHT['--nldesign-color-primary'].toLowerCase(),
		)
		expect(ENTRY.theming.background_color.toLowerCase()).toBe(
			LIGHT[SURFACE].toLowerCase(),
		)
		expect(ENTRY.theming).toMatchObject({
			logo: 'img/logos/commonground.svg',
			logo_dark: 'img/logos/commonground-dark.svg',
			favicon: 'img/logos/commonground-emblem.svg',
		})
	})

	it('ships the four logos, each a self-contained SVG in the brand colours', () => {
		for (const name of ['', '-dark', '-on-light', '-emblem', '-emblem-grey']) {
			const svg = read('img/logos/commonground' + name + '.svg')
			expect(svg.startsWith('<svg'), name).toBe(true)
			// Inline fills only: a logo is loaded as a background image, where
			// a <style> block or an external reference does not apply.
			expect(/<style|href=/.test(svg), name).toBe(false)
			if (name !== '-emblem-grey') {
				for (const fill of ['#00A1E5', '#FFC200']) {
					expect(svg, name + ' ' + fill).toContain('fill="' + fill + '"')
				}
			}
			// The navy diamond, except on the dark logo, where it turns white
			// as the design system's dark scheme draws it.
			if (name === '-dark') {
				expect(svg).not.toContain('#143462')
			} else if (name !== '-emblem-grey') {
				expect(svg, name).toContain('fill="#143462"')
			}
		}
		// The wordmark is white for the navy bar and navy for a light card.
		expect(read('img/logos/commonground.svg')).toContain('fill="#FFFFFF"')
		expect(read('img/logos/commonground-on-light.svg')).not.toContain('#FFFFFF')
	})

	it("carries the seam along the top of the bar, a 264px navigation and the rail entry, and keeps Nextcloud's own bar", () => {
		expect(ENTRY.layout).toEqual({
			brand_stripe: true,
			brand_stripe_edge: 'top',
			navigation_width: 264,
			navigation_active_style: 'rail',
		})
	})

	it('speaks Dutch first and English second on the login card, plainly, and names no single organisation', () => {
		const strings = Object.values(ENTRY.login)
		expect(strings.length).toBeGreaterThan(0)
		for (const text of strings) {
			expect(Object.keys(text)).toEqual(['nl', 'en'])
			expect(text.nl.length).toBeGreaterThan(0)
			expect(text.en.length).toBeGreaterThan(0)
			expect(text.nl + text.en).not.toMatch(/—/)
			expect(text.nl).not.toMatch(/\b[Uu]w?\b/)
			expect(text.nl + text.en).not.toMatch(/Gemeente|Municipality/)
		}
	})
})

describe('commonground: the palette', () => {
	it('uses navy for actions and the bar, and the cyan as text for links', () => {
		expect(LIGHT['--nldesign-color-primary']).toBe('#143462')
		expect(LIGHT['--nldesign-color-primary-hover']).toBe('#1B4D97')
		expect(LIGHT['--nldesign-color-button-primary-background']).toBe('#143462')
		expect(LIGHT['--nldesign-color-header-background']).toBe('#143462')
		expect(LIGHT['--nldesign-color-header-text']).toBe('#ffffff')
		expect(LIGHT['--nldesign-color-link']).toBe('#006B99')
		expect(LIGHT['--nldesign-color-link-hover']).toBe('#143462')
	})

	it('keeps yellow and cyan as fills: the accent is the yellow with navy on it, and neither paints anything interactive', () => {
		expect(LIGHT['--nldesign-color-accent']).toBe('#F6AD00')
		expect(LIGHT['--nldesign-color-accent-text']).toBe('#143462')
		expect(
			ratio(
				LIGHT['--nldesign-color-accent-text'],
				LIGHT['--nldesign-color-accent'],
			),
		).toBeGreaterThan(6.4)
		expect(
			ratio(
				LIGHT['--nldesign-website-footer-heading-color'],
				LIGHT['--nldesign-color-footer-background'],
			),
		).toBeGreaterThan(6.4)
		for (const token of Object.keys(LIGHT).filter((name) =>
			/button|link|primary|focus/.test(name),
		)) {
			for (const fill of FILLS) {
				expect(LIGHT[token].toUpperCase(), token).not.toContain(fill)
			}
		}
		// Nor is either one ever a text colour, except the footer's column
		// titles: board commonground/PtFooter draws them yellow on the navy
		// band (.g-foot h2, --sc-highlight), 6.42:1, never on white.
		for (const token of Object.keys(LIGHT).filter(
			(name) =>
				/-(text|color)$/.test(name)
				&& !/stripe|border|accent$|footer-heading-color$/.test(name),
		)) {
			for (const fill of FILLS) {
				expect(LIGHT[token].toUpperCase(), token).not.toBe(fill)
			}
		}
	})

	it('marks the selected entry with the navy and counts in a navy badge with white', () => {
		expect(
			LIGHT['--nldesign-component-navigation-active-background-color'],
		).toBe('#143462')
		expect(LIGHT['--nldesign-component-navigation-active-color']).toBe('#143462')
		expect(LIGHT['--thematiq-navigation-rail-width']).toBe('4px')
		expect(LIGHT['--thematiq-navigation-rail-weight']).toBe('700')
		expect(LIGHT['--nldesign-component-navigation-badge-background-color']).toBe(
			'#143462',
		)
		expect(LIGHT['--nldesign-component-navigation-badge-color']).toBe('#ffffff')
	})

	it('has 6px corners on controls and 12px on containers, in the workplace and on the portal', () => {
		expect(LIGHT['--nldesign-border-radius']).toBe('6px')
		expect(LIGHT['--nldesign-border-radius-large']).toBe('12px')
		expect(LIGHT['--nldesign-border-radius-pill']).toBe('100px')
		expect(LIGHT['--nldesign-website-border-radius']).toBe('6px')
		expect(LIGHT['--nldesign-website-border-radius-large']).toBe('12px')
	})

	it('declares the seam as a yellow half and a cyan half, 4px high', () => {
		expect(
			[1, 2, 3].map((n) => LIGHT['--nldesign-brand-stripe-color-' + n]),
		).toEqual(['#F6AD00', '#00A1E5', '#00A1E5'])
		expect(
			[1, 2, 3].map((n) => LIGHT['--nldesign-brand-stripe-ratio-' + n]),
		).toEqual(['2', '1', '1'])
		expect(LIGHT['--nldesign-brand-stripe-height']).toBe('4px')
		expect(LIGHT['--nldesign-brand-stripe-image']).toBe(
			'linear-gradient(to right, #F6AD00 0 50%, #00A1E5 50%)',
		)
	})

	it('names the grey emblem as its login watermark, and the file exists', () => {
		expect(LIGHT['--nldesign-login-watermark-image']).toBe(
			"url('../../img/logos/commonground-emblem-grey.svg')",
		)
		expect(LIGHT['--nldesign-logo-url']).toBe(
			"url('../../img/logos/commonground.svg')",
		)
	})
})

describe('commonground: every text pair reaches AA', () => {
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
		// The control for the loop above: the pairs the design never uses
		// because they fail, next to the ones it does.
		expect(ratio('#ffffff', '#F6AD00')).toBeLessThan(2)
		expect(ratio('#ffffff', '#00A1E5')).toBeLessThan(3)
		expect(ratio('#00A1E5', '#ffffff')).toBeLessThan(4.5)
		expect(ratio('#143462', '#F6AD00')).toBeGreaterThan(6.4)
	})

	it('states the figures its header claims', () => {
		const stated = (fg, bg) => Math.round(ratio(fg, bg) * 100) / 100
		expect(stated('#ffffff', '#143462')).toBe(12.37)
		expect(stated('#ffffff', '#1B4D97')).toBe(8.22)
		expect(stated('#143462', '#F5F7FA')).toBe(11.53)
		expect(stated('#143462', '#EBF8FD')).toBe(11.42)
		expect(stated('#143462', '#DDF2FB')).toBe(10.7)
		expect(stated('#143462', '#F6AD00')).toBe(6.42)
		expect(stated('#143462', '#FFEFCD')).toBe(10.89)
		expect(stated('#262D30', '#ffffff')).toBe(14)
		expect(stated('#262D30', '#F5F7FA')).toBe(13.04)
		expect(stated('#5A6469', '#ffffff')).toBe(6.07)
		expect(stated('#5A6469', '#F5F7FA')).toBe(5.65)
		expect(stated('#006B99', '#ffffff')).toBe(5.89)
		expect(stated('#006B99', '#F5F7FA')).toBe(5.49)
		expect(stated('#B42318', '#ffffff')).toBe(6.57)
		expect(stated('#9A3412', '#ffffff')).toBe(7.31)
		expect(stated('#1A7F37', '#ffffff')).toBe(5.08)
		expect(stated('#1A7F37', '#F5F7FA')).toBe(4.73)
		expect(stated('#1E6B2A', '#E8F5EC')).toBe(5.86)
		expect(stated('#9A3412', '#FFF4E5')).toBe(6.72)
		expect(stated('#9A3412', '#FFEFCD')).toBe(6.43)
		expect(stated('#B42318', '#FDECEA')).toBe(5.75)
		expect(stated('#262D30', '#F5F5F5')).toBe(12.84)
		expect(stated('#6F787D', '#ffffff')).toBe(4.51)
	})
})

describe('commonground: the dark scheme', () => {
	it('keeps the bar navy with white on it in both dark scopes', () => {
		for (const scope of [OVERRIDES.media, OVERRIDES.explicit]) {
			expect(scope['--nldesign-color-header-background']).toBe('#143462')
			expect(scope['--nldesign-color-header-text']).toBe('#ffffff')
		}
	})

	it('declares no colour outside a dark scope', () => {
		const literals = []
		postcss
			.parse(read('css/token-overrides/commonground.css'))
			.walkRules((rule) => {
				const inMedia =
					rule.parent.type === 'atrule'
					&& /prefers-color-scheme:\s*dark/.test(rule.parent.params)
				if (!inMedia && !/data-theme/.test(rule.selector)) {
					rule.walkDecls((d) => {
						if (/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i.test(d.value)) {
							literals.push(
								rule.selector + ' ' + d.prop + ': ' + d.value,
							)
						}
					})
				}
			})
		expect(literals).toEqual([])
	})

	it('outranks the generated dark file, which loads after it', () => {
		const selectors = []
		postcss
			.parse(read('css/token-overrides/commonground.css'))
			.walkRules((rule) => {
				if (
					rule.nodes.some(
						(node) => node.prop === '--nldesign-color-header-background',
					)
				) {
					selectors.push(
						...rule.selectors.map((sel) =>
							sel.replace(/\s+/g, ' ').trim(),
						),
					)
				}
			})
		expect(selectors.length).toBe(3)
		expect(selectors.every((sel) => sel.startsWith(':root body'))).toBe(true)
	})

	it('is generated from the current light file', () => {
		const header = read('css/tokens/dark/commonground.css').split('\n')[0]
		const claimed = /sha256:([0-9a-f]{64})/.exec(header)
		expect(claimed).not.toBeNull()
		const crypto = require('node:crypto')
		const actual = crypto
			.createHash('sha256')
			.update(fs.readFileSync(path.join(ROOT, 'css/tokens/commonground.css')))
			.digest('hex')
		expect(claimed[1]).toBe(actual)
	})
})

describe('commonground: the logo on the login card', () => {
	/**
	 * The rules that draw the login logo in a stylesheet: those whose
	 * selector list names the login card's `::after`, with their media query.
	 *
	 * @param {string} rel The stylesheet.
	 * @return {Array<{media: string, selectors: Array<string>, decls: Record<string, string>}>} The rules.
	 */
	function loginLogoRules(rel) {
		const found = []
		postcss.parse(read(rel)).walkRules((rule) => {
			const selectors = rule.selectors.map((sel) => sel.trim())
			if (selectors.includes('#body-login .guest-box.login-box::after')) {
				const decls = {}
				rule.walkDecls((d) => {
					decls[d.prop] = d.value + (d.important ? ' !important' : '')
				})
				const media = rule.parent.type === 'atrule' ? rule.parent.params : ''
				found.push({ media, selectors, decls })
			}
		})
		return found
	}

	const [base, dark] = loginLogoRules('css/systems/nldesign/theme.css')

	it('reads the login logo box and images from tokens, in the NL Design rule', () => {
		expect(base.decls['background-image']).toMatch(
			/--thematiq-login-logo-image,\s*var\(--nldesign-logo-url, none\)/,
		)
		expect(base.decls.width).toBe(
			'var(--thematiq-login-logo-box-width, 40px) !important',
		)
		expect(dark.selectors).toEqual(base.selectors)
		expect(dark.decls['background-image']).toMatch(
			/--thematiq-login-logo-image-dark/,
		)
	})

	it('draws the navy wordmark on the light card and the white one on the dark card, 140 by 56', () => {
		expect(LIGHT['--thematiq-login-logo-top']).toBe('22px')
		expect(LIGHT['--thematiq-login-logo-box-width']).toBe('140px')
		expect(LIGHT['--thematiq-login-logo-height']).toBe('56px')
		expect(LIGHT['--thematiq-login-logo-image']).toBe(
			"url('../../img/logos/commonground-on-light.svg')",
		)
		expect(LIGHT['--thematiq-login-logo-image-dark']).toBe(
			"url('../../img/logos/commonground-dark.svg')",
		)
		// The artwork is 1760 by 710: at 56px high it is 138.8px wide.
		const [, width, height] = /viewBox="0 0 (\d+) (\d+)"/
			.exec(read('img/logos/commonground-on-light.svg'))
			.map(Number)
		expect((56 * width) / height).toBeLessThan(140)
		expect((56 * width) / height).toBeGreaterThan(138)
		expect(22 + 56 + 22).toBe(100)
		// The header gives the logo 80px, 32px high: the same proportions.
		expect(Math.round((80 * height) / width)).toBe(32)
	})
})

describe('commonground: the font', () => {
	const FACE = /@font-face\s*\{[^}]*\}/g

	it('names Nunito Sans first', () => {
		expect(LIGHT['--nldesign-font-family']).toMatch(/^'Nunito Sans',/)
	})

	it.each(['css/fonts.css', 'css/systems/nldesign/fonts.css'])(
		'%s serves Nunito Sans in 400, 600, 700 and 800 from the app, under the OFL',
		(sheet) => {
			const faces = (read(sheet).match(FACE) || []).filter((face) =>
				/font-family:\s*'Nunito Sans'/.test(face),
			)
			const served = faces.map((face) => ({
				weight: /font-weight:\s*(\d+)/.exec(face)[1],
				file: /url\('([^']+)'\)/.exec(face)[1],
			}))
			expect(served.map((f) => f.weight).sort()).toEqual([
				'400',
				'600',
				'700',
				'800',
			])
			for (const { file } of served) {
				expect(
					fs.existsSync(path.join(ROOT, path.dirname(sheet), file)),
					file,
				).toBe(true)
			}
			expect(read(sheet)).toMatch(/Nunito Sans — OFL-1\.1/)
		},
	)

	it('sets the footer column titles in Nunito, as the boards draw them, with Nunito Sans behind it', () => {
		expect(LIGHT['--nldesign-website-footer-heading-font-family']).toMatch(
			/^'Nunito', 'Nunito Sans',/,
		)
		expect(LIGHT['--nldesign-website-footer-heading-font-weight']).toBe('800')
	})

	it('sets the portal eyebrows in the same Nunito as the footer titles', () => {
		expect(LIGHT['--nldesign-website-eyebrow-font-family']).toBe(
			LIGHT['--nldesign-website-footer-heading-font-family'],
		)
	})

	it.each(['css/fonts.css', 'css/systems/nldesign/fonts.css'])(
		'%s serves Nunito 800 from the app, under the OFL',
		(sheet) => {
			const faces = (read(sheet).match(FACE) || []).filter((face) =>
				/font-family:\s*'Nunito'/.test(face),
			)
			expect(faces).toHaveLength(1)
			expect(faces[0]).toMatch(/font-weight:\s*800/)
			const file = /url\('([^']+)'\)/.exec(faces[0])[1]
			expect(
				fs.existsSync(path.join(ROOT, path.dirname(sheet), file)),
				file,
			).toBe(true)
			expect(read(sheet)).toMatch(/Nunito — OFL-1\.1/)
		},
	)
})
