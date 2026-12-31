/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Proxy Services, read from the files a page loads.
 *
 * The set's header claims that every text pair reaches WCAG AA. These tests
 * compute each pair from the files themselves: css/tokens/proxyservices.css
 * for the light scheme, and for the dark scheme the generated
 * css/tokens/dark/proxyservices.css with css/token-overrides/proxyservices.css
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
 * @spec openspec/specs/proxyservices-token-set/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const SET_ID = 'proxyservices'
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

const LIGHT = rootTokens(read('css/tokens/proxyservices.css'))
const GENERATED = darkScopes(read('css/tokens/dark/proxyservices.css'))
const OVERRIDES = darkScopes(read('css/token-overrides/proxyservices.css'))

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

/** The brand fill that never paints text, a link, a primary or the focus. */
const ORANGE = '#FA3200'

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

describe('proxyservices: the manifest entry', () => {
	it('is a restricted nldesign set held by Proxy Services, with the black primary, the ground and three logos', () => {
		expect(ENTRY.name).toBe('Proxy Services')
		expect(ENTRY.design_system).toBe('nldesign')
		expect(ENTRY.licence).toEqual({
			id: 'LicenseRef-proxyservices-house-style',
			package: 'proxy.nl (no published package)',
			version: '',
			holder: 'Proxy Services B.V.',
			restricted: true,
		})
		expect(
			fs.existsSync(path.join(ROOT, 'css/tokens/proxyservices.LICENSE.md')),
		).toBe(true)
		expect(ENTRY.theming.primary_color.toLowerCase()).toBe(
			LIGHT['--nldesign-color-primary'].toLowerCase(),
		)
		expect(ENTRY.theming.background_color.toLowerCase()).toBe(
			LIGHT[SURFACE].toLowerCase(),
		)
		expect(ENTRY.theming).toMatchObject({
			logo: 'img/logos/proxyservices.svg',
			logo_dark: 'img/logos/proxyservices-dark.svg',
			favicon: 'img/logos/proxyservices-emblem.svg',
		})
	})

	it('ships the four logos, each a self-contained SVG in the brand colours', () => {
		for (const name of ['', '-dark', '-emblem', '-emblem-grey']) {
			const svg = read('img/logos/proxyservices' + name + '.svg')
			expect(svg.startsWith('<svg'), name).toBe(true)
			// Inline fills only: a logo is loaded as a background image, where
			// a <style> block or an external reference does not apply.
			expect(/<style|href=/.test(svg), name).toBe(false)
			if (name !== '-emblem-grey') {
				expect(svg, name).toContain('fill="#FA3200"')
			}
		}
		// The wordmark is Proxy black for the white bar, white for the dark.
		expect(read('img/logos/proxyservices.svg')).toContain('fill="#1E1E1E"')
		expect(read('img/logos/proxyservices-dark.svg')).toContain('fill="#FFFFFF"')
		expect(read('img/logos/proxyservices-dark.svg')).not.toContain('#1E1E1E')
		expect(read('img/logos/proxyservices-emblem-grey.svg')).not.toContain(ORANGE)
	})

	it('wears the light workplace with the flame line under the bar, a 264px navigation and the rail entry', () => {
		expect(ENTRY.layout).toEqual({
			workplace_layout: 'light',
			header_style: 'workplace',
			brand_stripe: true,
			navigation_width: 264,
			navigation_active_style: 'rail',
		})
	})

	it('speaks Dutch first and English second on the login card, plainly', () => {
		const strings = Object.values(ENTRY.login)
		expect(strings.length).toBeGreaterThan(0)
		for (const text of strings) {
			expect(Object.keys(text)).toEqual(['nl', 'en'])
			expect(text.nl.length).toBeGreaterThan(0)
			expect(text.en.length).toBeGreaterThan(0)
			expect(text.nl + text.en).not.toMatch(/—/)
			expect(text.nl).not.toMatch(/\b[Uu]w?\b/)
		}
	})
})

describe('proxyservices: the palette', () => {
	it('uses Proxy black for actions, links and the focus, and a white bar', () => {
		expect(LIGHT['--nldesign-color-primary']).toBe('#1e1e1e')
		expect(LIGHT['--nldesign-color-primary-hover']).toBe('#0e2431')
		expect(LIGHT['--nldesign-color-link']).toBe('#1e1e1e')
		expect(LIGHT['--nldesign-color-link-hover']).toBe('#b82500')
		expect(LIGHT['--nldesign-color-focus-ring']).toBe('#1e1e1e')
		expect(LIGHT['--nldesign-color-header-background']).toBe('#ffffff')
		expect(LIGHT['--nldesign-color-header-text']).toBe('#232323')
	})

	it('writes black #000000 on every orange, never white or Proxy black, and never writes the orange as text', () => {
		expect(LIGHT['--nldesign-color-button-primary-background']).toBe('#fa3200')
		expect(LIGHT['--nldesign-color-button-primary-text']).toBe('#000000')
		expect(LIGHT['--nldesign-color-accent']).toBe('#fa3200')
		expect(LIGHT['--nldesign-color-accent-text']).toBe('#000000')
		expect(LIGHT['--nldesign-component-navigation-badge-background-color']).toBe(
			'#fa3200',
		)
		expect(LIGHT['--nldesign-component-navigation-badge-color']).toBe('#000000')
		expect(LIGHT['--nldesign-hero-action-color']).toBe('#000000')
		for (const token of Object.keys(LIGHT).filter(
			(name) =>
				/link|primary|focus/.test(name)
				&& !/button-primary-(background|border)/.test(name),
		)) {
			expect(LIGHT[token].toUpperCase(), token).not.toContain(ORANGE)
		}
		for (const token of Object.keys(LIGHT).filter(
			(name) =>
				/-(text|color)$/.test(name)
				&& !/stripe|border|accent$|background-color$/.test(name),
		)) {
			expect(LIGHT[token].toUpperCase(), token).not.toBe(ORANGE)
		}
		// The control: what proxy.nl avoids, measured.
		expect(ratio('#ffffff', '#fa3200')).toBeLessThan(4.5)
		expect(ratio('#1e1e1e', '#fa3200')).toBeLessThan(4.5)
		expect(ratio('#000000', '#fa3200')).toBeGreaterThan(5.5)
	})

	it('marks the selected entry on the grey with a straight 3px black rail', () => {
		expect(LIGHT['--nldesign-color-primary-light']).toBe('#efefef')
		expect(LIGHT['--nldesign-component-navigation-active-color']).toBe('#232323')
		expect(LIGHT['--thematiq-navigation-rail-width']).toBe('3px')
		expect(LIGHT['--thematiq-navigation-rail-radius']).toBe('0px')
		expect(LIGHT['--thematiq-navigation-rail-weight']).toBe('600')
	})

	it('is square everywhere but the pill', () => {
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
		expect(LIGHT['--nldesign-border-radius-pill']).toBe('999px')
	})

	it('declares the flame line as 72px orange, then black, 3px high', () => {
		expect(
			[1, 2, 3].map((n) => LIGHT['--nldesign-brand-stripe-color-' + n]),
		).toEqual(['#fa3200', '#1e1e1e', '#1e1e1e'])
		expect(LIGHT['--nldesign-brand-stripe-height']).toBe('3px')
		expect(LIGHT['--nldesign-brand-stripe-image']).toBe(
			'linear-gradient(to right, #fa3200 0 72px, #1e1e1e 72px)',
		)
	})

	it('names the grey flame as its login watermark and the black wordmark as its logo', () => {
		expect(LIGHT['--nldesign-login-watermark-image']).toBe(
			"url('../../img/logos/proxyservices-emblem-grey.svg')",
		)
		expect(LIGHT['--nldesign-logo-url']).toBe(
			"url('../../img/logos/proxyservices.svg')",
		)
	})
})

describe('proxyservices: every text pair reaches AA', () => {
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

	it('measures the accent text on the orange itself in the light', () => {
		expect(
			ratio(
				LIGHT['--nldesign-color-accent-text'],
				LIGHT['--nldesign-color-accent'],
			),
		).toBeGreaterThanOrEqual(4.5)
	})

	it('states the figures its header claims', () => {
		const stated = (fg, bg) => Math.round(ratio(fg, bg) * 100) / 100
		expect(stated('#ffffff', '#1e1e1e')).toBe(16.67)
		expect(stated('#ffffff', '#0e2431')).toBe(15.97)
		expect(stated('#1e1e1e', '#f5f5f5')).toBe(15.29)
		expect(stated('#1e1e1e', '#efefef')).toBe(14.5)
		expect(stated('#000000', '#fa3200')).toBe(5.52)
		expect(stated('#b82500', '#ffffff')).toBe(6.36)
		expect(stated('#b82500', '#f5f5f5')).toBe(5.83)
		expect(stated('#b82500', '#fff1ec')).toBe(5.77)
		expect(stated('#333333', '#ffffff')).toBe(12.63)
		expect(stated('#333333', '#f5f5f5')).toBe(11.59)
		expect(stated('#62717a', '#ffffff')).toBe(5.05)
		expect(stated('#62717a', '#f5f5f5')).toBe(4.63)
		expect(stated('#a30000', '#ffffff')).toBe(8.21)
		expect(stated('#7a4f00', '#f5f5f5')).toBe(6.54)
		expect(stated('#1e6b2a', '#f5f5f5')).toBe(6.03)
		expect(stated('#185a8a', '#f5f5f5')).toBe(6.72)
		expect(stated('#1e6b2a', '#e7f3ea')).toBe(5.77)
		expect(stated('#7a4f00', '#fff4de')).toBe(6.53)
		expect(stated('#a30000', '#fcedec')).toBe(7.22)
		expect(stated('#185a8a', '#e3eef7')).toBe(6.22)
		expect(stated('#333333', '#e8e8e8')).toBe(10.31)
		expect(stated('#6f7a84', '#ffffff')).toBe(4.38)
	})
})

describe('proxyservices: the dark scheme', () => {
	it('declares no colour outside a dark scope', () => {
		const literals = []
		postcss
			.parse(read('css/token-overrides/proxyservices.css'))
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

	it('keeps the orange with black on it in both dark scopes', () => {
		for (const scope of [OVERRIDES.media, OVERRIDES.explicit]) {
			expect(
				scope['--nldesign-component-navigation-badge-background-color'],
			).toBe('#fa3200')
			expect(scope['--nldesign-component-navigation-badge-color']).toBe(
				'#000000',
			)
		}
	})

	it('is generated from the current light file', () => {
		const header = read('css/tokens/dark/proxyservices.css').split('\n')[0]
		const claimed = /sha256:([0-9a-f]{64})/.exec(header)
		expect(claimed).not.toBeNull()
		const crypto = require('node:crypto')
		const actual = crypto
			.createHash('sha256')
			.update(fs.readFileSync(path.join(ROOT, 'css/tokens/proxyservices.css')))
			.digest('hex')
		expect(claimed[1]).toBe(actual)
	})
})

describe('proxyservices: the logo on the login card', () => {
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

	it('sizes the black wordmark on the light card and draws the white one on the dark card, 200 by 56', () => {
		expect(LIGHT['--thematiq-login-logo-top']).toBe('22px')
		expect(LIGHT['--thematiq-login-logo-box-width']).toBe('200px')
		expect(LIGHT['--thematiq-login-logo-height']).toBe('56px')
		expect(LIGHT['--thematiq-login-logo-image-dark']).toBe(
			"url('../../img/logos/proxyservices-dark.svg')",
		)
		// The artwork is 1000 by 281: at 56px high it is 199.3px wide.
		const [, width, height] = /viewBox="0 0 (\d+) (\d+)"/
			.exec(read('img/logos/proxyservices.svg'))
			.map(Number)
		expect((56 * width) / height).toBeLessThan(200)
		expect((56 * width) / height).toBeGreaterThan(199)
		// The header gives the logo 114px, 32px high: the same proportions.
		expect(Math.round((114 * height) / width)).toBe(32)
	})
})

describe('proxyservices: the font', () => {
	const FACE = /@font-face\s*\{[^}]*\}/g

	it('names Poppins first', () => {
		expect(LIGHT['--nldesign-font-family']).toMatch(/^'Poppins',/)
	})

	it.each(['css/fonts.css', 'css/systems/nldesign/fonts.css'])(
		'%s serves Poppins in 400, 500 and 600 from the app, under the OFL',
		(sheet) => {
			const faces = (read(sheet).match(FACE) || []).filter((face) =>
				/font-family:\s*'Poppins'/.test(face),
			)
			const served = faces.map((face) => ({
				weight: /font-weight:\s*(\d+)/.exec(face)[1],
				file: /url\('([^']+)'\)/.exec(face)[1],
			}))
			expect(served.map((f) => f.weight).sort()).toEqual(['400', '500', '600'])
			for (const { file } of served) {
				expect(
					fs.existsSync(path.join(ROOT, path.dirname(sheet), file)),
					file,
				).toBe(true)
			}
			expect(read(sheet)).toMatch(/Poppins — OFL-1\.1/)
		},
	)
})

describe('proxyservices: the sign-in button (board SignIn)', () => {
	for (const [scheme, { tokens }] of Object.entries(SCHEMES)) {
		it('is the orange with black on it in the ' + scheme + ' scheme', () => {
			const background =
				tokens['--nldesign-component-login-button-background-color']
			const text = tokens['--nldesign-component-login-button-color']
			expect(background).toBe('#fa3200')
			expect(text).toBe('#000000')
			expect(ratio(text, background)).toBeGreaterThanOrEqual(4.5)
			const hover =
				tokens['--nldesign-component-login-button-hover-background-color']
			expect(hover).toBe('#ffffff')
			expect(ratio(text, hover)).toBeGreaterThanOrEqual(4.5)
		})
	}

	// @spec openspec/specs/proxyservices-token-set/spec.md#scenario-a-primary-button-in-an-app
	it('leaves Nextcloud primary elsewhere Proxy black', () => {
		expect(LIGHT['--nldesign-color-primary']).toBe('#1e1e1e')
		expect(LIGHT['--nldesign-color-primary-text']).toBe('#ffffff')
	})
})
