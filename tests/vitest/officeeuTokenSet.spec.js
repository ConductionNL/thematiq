/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Office EU, read from the files a page loads.
 *
 * The set's header claims that every text pair reaches WCAG AA. These tests
 * compute each pair from the files themselves: css/tokens/officeeu.css
 * for the light scheme, and for the dark scheme the generated
 * css/tokens/dark/officeeu.css with css/token-overrides/officeeu.css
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
 * @spec openspec/specs/officeeu-token-set/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const SET_ID = 'officeeu'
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

const LIGHT = rootTokens(read('css/tokens/officeeu.css'))
const GENERATED = darkScopes(read('css/tokens/dark/officeeu.css'))
const OVERRIDES = darkScopes(read('css/token-overrides/officeeu.css'))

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

/** The brand fills that never paint a link, a button, a primary or the focus. */
const FILLS = ['#FFE600', '#00979E']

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
		// The bright blue is never text here: on its tint it is the rail of
		// the selected entry, a UI edge (3:1, WCAG 1.4.11).
		[
			'primary rail on the primary-light wash',
			t['--nldesign-color-primary'],
			t['--nldesign-color-primary-light'],
			3,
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

describe('officeeu: the manifest entry', () => {
	it('is a restricted nldesign set held by EUfforic Europe, with the blue primary, the ground and three logos', () => {
		expect(ENTRY.name).toBe('Office EU')
		expect(ENTRY.design_system).toBe('nldesign')
		expect(ENTRY.licence).toEqual({
			id: 'LicenseRef-officeeu-house-style',
			package: 'office.eu (no published package)',
			version: '',
			holder: 'EUfforic Europe B.V.',
			restricted: true,
		})
		expect(
			fs.existsSync(path.join(ROOT, 'css/tokens/officeeu.LICENSE.md')),
		).toBe(true)
		expect(ENTRY.theming.primary_color.toLowerCase()).toBe(
			LIGHT['--nldesign-color-primary'].toLowerCase(),
		)
		expect(ENTRY.theming.background_color.toLowerCase()).toBe(
			LIGHT[SURFACE].toLowerCase(),
		)
		expect(ENTRY.theming).toMatchObject({
			logo: 'img/logos/officeeu.svg',
			logo_dark: 'img/logos/officeeu-dark.svg',
			favicon: 'img/logos/officeeu-emblem.svg',
		})
	})

	// @spec openspec/specs/officeeu-token-set/spec.md#scenario-the-logo-files
	it('ships the five logos, each a self-contained SVG in the brand colours', () => {
		for (const name of ['', '-dark', '-on-light', '-emblem', '-emblem-grey']) {
			const svg = read('img/logos/officeeu' + name + '.svg')
			expect(svg.startsWith('<svg'), name).toBe(true)
			// Inline fills only: a logo is loaded as a background image, where
			// a <style> block or an external reference does not apply.
			expect(/<style|href=/.test(svg), name).toBe(false)
		}
		// The white wordmark ends in the yellow tag, for the navy bar.
		for (const name of ['', '-dark']) {
			const svg = read('img/logos/officeeu' + name + '.svg')
			expect(svg, name).toContain('fill="#FFE600"')
			expect(svg, name).not.toContain('#020434')
		}
		// The navy wordmark, for the white login card.
		const onLight = read('img/logos/officeeu-on-light.svg')
		expect(onLight).toContain('fill="#020434"')
		expect(onLight).not.toMatch(/fill="(white|#FFFFFF)"/i)
		// The tag mark: navy and yellow; the grey mark has neither.
		expect(read('img/logos/officeeu-emblem.svg')).toContain('fill="#FFE600"')
		const grey = read('img/logos/officeeu-emblem-grey.svg')
		expect(grey).toContain('fill="#717680"')
		expect(grey).not.toMatch(/#FFE600|#020434/)
	})

	// @spec openspec/specs/officeeu-token-set/spec.md#scenario-the-layout-block
	it('carries the tag line along the top of the bar, a 264px navigation, the rail entry and the navy workplace header', () => {
		expect(ENTRY.layout).toEqual({
			workplace_layout: 'light',
			brand_stripe: true,
			brand_stripe_edge: 'top',
			navigation_width: 264,
			navigation_active_style: 'rail',
			header_style: 'workplace',
		})
	})

	// @spec openspec/specs/officeeu-token-set/spec.md#scenario-a-string-of-the-entry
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

describe('officeeu: the palette', () => {
	it('uses the blue for actions, navy for the bar and the headings, and the blue hover for links', () => {
		expect(LIGHT['--nldesign-color-primary']).toBe('#1570EF')
		expect(LIGHT['--nldesign-color-primary-hover']).toBe('#175CD3')
		expect(LIGHT['--nldesign-color-button-primary-background']).toBe('#1570EF')
		expect(LIGHT['--nldesign-color-focus-ring']).toBe('#1570EF')
		expect(LIGHT['--nldesign-color-header-background']).toBe('#020434')
		expect(LIGHT['--nldesign-color-header-text']).toBe('#ffffff')
		expect(LIGHT['--nldesign-component-heading-color']).toBe('#020434')
		expect(LIGHT['--nldesign-color-link']).toBe('#175CD3')
		expect(LIGHT['--nldesign-color-link-hover']).toBe('#020434')
	})

	// @spec openspec/specs/officeeu-token-set/spec.md#scenario-yellow-and-teal-paint-nothing-interactive
	it('keeps the yellow as the tag with navy on it, and neither yellow nor teal paints anything interactive', () => {
		expect(LIGHT['--nldesign-color-accent']).toBe('#FFE600')
		expect(LIGHT['--nldesign-color-accent-text']).toBe('#020434')
		expect(
			ratio(
				LIGHT['--nldesign-color-accent-text'],
				LIGHT['--nldesign-color-accent'],
			),
		).toBeGreaterThan(15)
		for (const token of Object.keys(LIGHT).filter((name) =>
			/button|link|primary|focus/.test(name),
		)) {
			for (const fill of FILLS) {
				expect(LIGHT[token].toUpperCase(), token).not.toContain(fill)
			}
		}
		// Teal is never a text colour.
		for (const token of Object.keys(LIGHT).filter(
			(name) =>
				/-(text|color)$/.test(name) && !/stripe|border|accent$/.test(name),
		)) {
			expect(LIGHT[token].toUpperCase(), token).not.toBe('#00979E')
		}
		expect(ratio('#ffffff', LIGHT['--officeeu-color-teal'])).toBeLessThan(4.5)
	})

	it('marks the selected entry with the blue rail and counts in the yellow tag with navy', () => {
		expect(
			LIGHT['--nldesign-component-navigation-active-background-color'],
		).toBe('#1570EF')
		expect(LIGHT['--nldesign-component-navigation-active-color']).toBe('#1849A9')
		expect(LIGHT['--nldesign-color-primary-light']).toBe('#EFF8FF')
		expect(LIGHT['--thematiq-navigation-rail-width']).toBe('4px')
		expect(LIGHT['--thematiq-navigation-rail-weight']).toBe('600')
		expect(LIGHT['--nldesign-component-navigation-badge-background-color']).toBe(
			'#FFE600',
		)
		expect(LIGHT['--nldesign-component-navigation-badge-color']).toBe('#020434')
	})

	it('has 8px corners on controls and 16px on containers, in the workplace and on the portal', () => {
		expect(LIGHT['--nldesign-border-radius']).toBe('8px')
		expect(LIGHT['--nldesign-border-radius-small']).toBe('6px')
		expect(LIGHT['--nldesign-border-radius-large']).toBe('16px')
		expect(LIGHT['--nldesign-border-radius-rounded']).toBe('24px')
		expect(LIGHT['--nldesign-website-border-radius']).toBe('8px')
		expect(LIGHT['--nldesign-website-border-radius-large']).toBe('16px')
	})

	it('declares the tag line as a navy line ending in a 96px yellow block, 4px high', () => {
		expect(
			[1, 2, 3].map((n) => LIGHT['--nldesign-brand-stripe-color-' + n]),
		).toEqual(['#020434', '#020434', '#FFE600'])
		expect(LIGHT['--nldesign-brand-stripe-height']).toBe('4px')
		expect(LIGHT['--nldesign-brand-stripe-image']).toBe(
			'linear-gradient(to right, #020434 0 calc(100% - 96px), #FFE600 calc(100% - 96px))',
		)
	})

	it('names the grey mark as its login watermark and the white wordmark as the bar logo', () => {
		expect(LIGHT['--nldesign-login-watermark-image']).toBe(
			"url('../../img/logos/officeeu-emblem-grey.svg')",
		)
		expect(LIGHT['--nldesign-logo-url']).toBe(
			"url('../../img/logos/officeeu.svg')",
		)
	})

	it('gives Files its tokens (design-system#1499): the hovered and selected rows, the list header, the hairline, the ink and the muted text', () => {
		expect(LIGHT['--nldesign-color-background-hover']).toBe('#EFF0F7')
		expect(LIGHT['--nldesign-color-primary-light']).toBe('#EFF8FF')
		expect(LIGHT['--nldesign-color-background-dark']).toBe('#FAFAFA')
		expect(LIGHT['--nldesign-color-border']).toBe('#E9EAEB')
		expect(LIGHT['--nldesign-color-border-dark']).toBe('#717680')
		expect(LIGHT['--nldesign-color-text']).toBe('#181D27')
		expect(LIGHT['--nldesign-color-text-muted']).toBe('#535862')
		expect(
			ratio(
				LIGHT['--nldesign-color-text-muted'],
				LIGHT['--nldesign-color-background-dark'],
			),
		).toBeGreaterThan(4.5)
		expect(
			ratio(
				LIGHT['--nldesign-color-text'],
				LIGHT['--nldesign-color-background-hover'],
			),
		).toBeGreaterThan(4.5)
		expect(
			ratio(
				LIGHT['--nldesign-color-text'],
				LIGHT['--nldesign-color-primary-light'],
			),
		).toBeGreaterThan(4.5)
	})
})

// @spec openspec/specs/officeeu-token-set/spec.md#scenario-light-and-dark-pairs
describe('officeeu: every text pair reaches AA', () => {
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
		expect(ratio('#ffffff', '#00979E')).toBeLessThan(3.6)
		expect(ratio('#1570EF', '#F9F9F9')).toBeLessThan(4.5)
		expect(ratio('#175CD3', '#CCE0FB')).toBeLessThan(4.5)
		expect(ratio('#020434', '#FFE600')).toBeGreaterThan(15)
	})

	// @spec openspec/specs/officeeu-token-set/spec.md#scenario-the-headers-figures-are-measured
	it('states the figures its header claims', () => {
		const stated = (fg, bg) => Math.round(ratio(fg, bg) * 100) / 100
		expect(stated('#ffffff', '#1570EF')).toBe(4.57)
		expect(stated('#ffffff', '#175CD3')).toBe(5.99)
		expect(stated('#175CD3', '#F9F9F9')).toBe(5.69)
		expect(stated('#175CD3', '#EFF8FF')).toBe(5.57)
		expect(stated('#175CD3', '#D1E9FF')).toBe(4.79)
		expect(stated('#1849A9', '#EFF8FF')).toBe(7.62)
		expect(stated('#ffffff', '#020434')).toBe(19.63)
		expect(stated('#020434', '#FFE600')).toBe(15.49)
		expect(stated('#020434', '#F9F9F9')).toBe(18.65)
		expect(stated('#181D27', '#ffffff')).toBe(16.88)
		expect(stated('#181D27', '#F9F9F9')).toBe(16.04)
		expect(stated('#2E2E39', '#ffffff')).toBe(13.41)
		expect(stated('#2E2E39', '#F9F9F9')).toBe(12.74)
		expect(stated('#535862', '#ffffff')).toBe(7.14)
		expect(stated('#535862', '#F9F9F9')).toBe(6.78)
		expect(stated('#BF000F', '#ffffff')).toBe(6.52)
		expect(stated('#BF000F', '#FEF3F2')).toBe(5.99)
		expect(stated('#B54708', '#F9F9F9')).toBe(5.15)
		expect(stated('#B54708', '#FFFAEB')).toBe(5.2)
		expect(stated('#008138', '#ffffff')).toBe(5)
		expect(stated('#008138', '#F9F9F9')).toBe(4.75)
		expect(stated('#008138', '#ECFDF3')).toBe(4.74)
		expect(stated('#2E2E39', '#F5F5F5')).toBe(12.3)
		expect(stated('#717680', '#ffffff')).toBe(4.56)
	})
})

describe('officeeu: the dark scheme', () => {
	// @spec openspec/specs/officeeu-token-set/spec.md#scenario-the-bar-stays-navy-in-the-dark
	it('keeps the bar on the dark navy with white on it in both dark scopes', () => {
		for (const scope of [OVERRIDES.media, OVERRIDES.explicit]) {
			expect(scope['--nldesign-color-header-background']).toBe('#0a0b2e')
			expect(scope['--nldesign-color-header-text']).toBe('#ffffff')
		}
	})

	it('declares no colour outside a dark scope', () => {
		const literals = []
		postcss.parse(read('css/token-overrides/officeeu.css')).walkRules((rule) => {
			const inMedia =
				rule.parent.type === 'atrule'
				&& /prefers-color-scheme:\s*dark/.test(rule.parent.params)
			if (!inMedia && !/data-theme/.test(rule.selector)) {
				rule.walkDecls((d) => {
					if (/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i.test(d.value)) {
						literals.push(rule.selector + ' ' + d.prop + ': ' + d.value)
					}
				})
			}
		})
		expect(literals).toEqual([])
	})

	it('outranks the generated dark file, which loads after it', () => {
		const selectors = []
		postcss.parse(read('css/token-overrides/officeeu.css')).walkRules((rule) => {
			if (
				rule.nodes.some(
					(node) => node.prop === '--nldesign-color-header-background',
				)
			) {
				selectors.push(
					...rule.selectors.map((sel) => sel.replace(/\s+/g, ' ').trim()),
				)
			}
		})
		expect(selectors.length).toBe(3)
		expect(selectors.every((sel) => sel.startsWith(':root body'))).toBe(true)
	})

	// @spec openspec/specs/officeeu-token-set/spec.md#scenario-the-dark-variant-is-fresh
	it('is generated from the current light file', () => {
		const header = read('css/tokens/dark/officeeu.css').split('\n')[0]
		const claimed = /sha256:([0-9a-f]{64})/.exec(header)
		expect(claimed).not.toBeNull()
		const crypto = require('node:crypto')
		const actual = crypto
			.createHash('sha256')
			.update(fs.readFileSync(path.join(ROOT, 'css/tokens/officeeu.css')))
			.digest('hex')
		expect(claimed[1]).toBe(actual)
	})
})

describe('officeeu: Files as the boards draw it', () => {
	const rules = []
	postcss.parse(read('css/token-overrides/officeeu.css')).walkRules((rule) => {
		if (rule.selectors.some((sel) => sel.includes('.app-files'))) {
			rules.push(rule)
		}
	})
	const declared = (needle, prop) =>
		rules
			.filter((rule) => rule.selectors.some((sel) => sel.includes(needle)))
			.flatMap((rule) => rule.nodes.filter((node) => node.prop === prop))
			.map((node) => node.value)

	// @spec openspec/specs/officeeu-token-set/spec.md#scenario-the-files-rules
	it('scopes every Files rule to the Files app', () => {
		expect(rules.length).toBeGreaterThan(0)
		for (const rule of rules) {
			for (const sel of rule.selectors) {
				// Nextcloud 35 roots Files at #content-vue; older servers at #content.
				expect(
					sel.startsWith(':is(#content, #content-vue).app-files '),
					sel,
				).toBe(true)
			}
		}
	})

	it('draws 54px rows and the blue rail on the open and the checked row', () => {
		expect(declared('.files-list', '--row-height')).toEqual(['54px'])
		expect(declared('.files-list__row--active', 'box-shadow')).toEqual([
			'inset 4px 0 0 var(--color-primary-element)',
		])
		expect(declared('input:checked', 'box-shadow')).toEqual([
			'inset 4px 0 0 var(--color-primary-element)',
		])
	})

	it('leaves out the Files views the board does not draw: Tags and the folder tree, nothing else', () => {
		const hidden = rules
			.filter((rule) =>
				rule.nodes.some(
					(node) => node.prop === 'display' && node.value === 'none',
				),
			)
			.flatMap((rule) => rule.selectors)
			.map((sel) => sel.match(/data-cy-files-navigation-item='([^']+)'/))
			.filter(Boolean)
			.map((match) => match[1])
		expect(hidden.sort()).toEqual(['folders', 'tags'])
	})

	it('draws the filters as 36px outlined controls, an open filter on the blue tint, no tint keyed on aria-pressed', () => {
		const filters = "[data-test-id='files-list-filters'] .button-vue"
		expect(declared(filters, 'height')).toEqual(['36px'])
		expect(declared(filters, 'border')).toEqual([
			'1px solid var(--officeeu-color-field)',
		])
		expect(declared(filters, 'border-radius')).toEqual(['8px'])
		expect(declared("[aria-expanded='true']", 'background-color')).toEqual([
			'var(--officeeu-color-blue-tint)',
		])
		expect(declared("[aria-pressed='true']", 'background-color')).toEqual([])
	})

	it('draws the view toggle as an icon button without an edge (FilesTable .oe-ib)', () => {
		expect(declared('.files-list__header-grid-button', 'border-color')).toEqual([
			'transparent',
		])
		expect(
			declared('.files-list__header-grid-button', 'background-color'),
		).toContain('transparent')
		expect(declared('.files-list__header-grid-button', 'border')).toEqual([])
	})

	it('draws the selection actions as 34px blue text buttons (FilesTable .oe-btn-3)', () => {
		const batch = '.files-list__row-actions-batch .button-vue--vue-secondary'
		expect(declared(batch, 'height')).toEqual(['34px'])
		expect(declared(batch, 'font-size')).toEqual(['13px'])
		expect(declared(batch, 'border-color')).toEqual(['transparent'])
		expect(declared(batch, 'color')[0]).toMatch(/--officeeu-files-link/)
	})

	// @spec openspec/specs/officeeu-token-set/spec.md#scenario-files-on-the-officeeu-set-with-the-recommendations-app-enabled
	it('leaves out the recommendations strip above the Files list, no other list header', () => {
		const hidden = rules
			.filter((rule) =>
				rule.nodes.some(
					(node) => node.prop === 'display' && node.value === 'none',
				),
			)
			.flatMap((rule) => rule.selectors)
			.map((sel) => sel.match(/\.files-list__header-([a-z-]+)/))
			.filter(Boolean)
			.map((match) => match[1])
		expect(hidden).toEqual(['recommendations'])
	})

	it('marks a search hit with the yellow tag and navy text, 15.49:1', () => {
		expect(declared('mark', 'background-color')).toEqual([
			'var(--officeeu-color-yellow)',
		])
		expect(declared('mark', 'color')).toEqual(['var(--officeeu-color-navy)'])
		expect(
			ratio(LIGHT['--officeeu-color-navy'], LIGHT['--officeeu-color-yellow']),
		).toBeGreaterThan(15)
	})

	it('lays the list card on the #fafafa ground, #06060f in the dark (Files.buildmap row 13)', () => {
		expect(declared('#app-content-vue', 'background-color')).toEqual([
			'var(--nldesign-color-background-dark)',
		])
		expect(LIGHT['--nldesign-color-background-dark'].toLowerCase()).toBe(
			'#fafafa',
		)
		for (const scope of [OVERRIDES.media, OVERRIDES.explicit]) {
			expect(scope['--nldesign-color-background-dark']).toBe('#06060f')
		}
	})

	it('keeps the dark primary button on the brand blue, white label 4.57:1 (FilesListDark Nieuw)', () => {
		for (const scope of [OVERRIDES.media, OVERRIDES.explicit]) {
			expect(
				scope['--nldesign-component-button-primary-action-background-color'],
			).toBe('#1570ef')
			expect(
				scope[
					'--nldesign-component-button-primary-action-hover-background-color'
				],
			).toBe('#175cd3')
			const label = scope['--nldesign-component-button-primary-action-color']
			expect(ratio(label, '#1570ef')).toBeGreaterThanOrEqual(4.5)
			expect(ratio(label, '#175cd3')).toBeGreaterThanOrEqual(4.5)
		}
	})

	// FilesEmpty: Files.buildmap.md drops the dashed drop frame; the glyph is
	// bare blue and the title 600 navy (white in dark).
	it('draws the empty folder without a dashed frame', () => {
		expect(declared('.empty-content', 'border')).toEqual([])
		expect(declared('.empty-content', 'border-radius')).toEqual([])
	})

	it('draws the empty folder glyph bare in blue over a 600 title', () => {
		const tokens = read('css/tokens/officeeu.css')
		expect(tokens).toContain('--thematiq-files-empty-icon-ground: transparent;')
		expect(tokens).toContain('--thematiq-files-empty-icon-ink: #1570EF;')
		expect(tokens).toContain('--thematiq-files-empty-name-weight: 600;')
		const override = read('css/token-overrides/officeeu.css')
		expect(
			override.match(/--thematiq-files-empty-name-ink: #ffffff;/g),
		).toHaveLength(2)
	})
})

describe('officeeu: product squares and sign-in fields', () => {
	const css = read('css/token-overrides/officeeu.css')

	it('matches product squares by name extension as well as by mime type', () => {
		for (const ext of ['docx', 'xlsx', 'pptx', 'png']) {
			expect(css).toContain(
				`[data-cy-files-list-row-name$='.${ext}' i] .files-list__row-icon`,
			)
		}
	})

	it('draws the product square with its glyph for office, pdf and text rows, by name', () => {
		for (const ext of ['pdf', 'md', 'txt']) {
			expect(css).toContain(
				`[data-cy-files-list-row-name$='.${ext}' i] .files-list__row-icon`,
			)
		}
		const office = []
		const grid = []
		postcss.parse(css).walkRules((rule) => {
			if (
				rule.nodes.some(
					(node) => node.prop === '--officeeu-preview-visibility',
				)
			) {
				;(rule.selector.includes('.files-list--grid') ? grid : office).push(
					rule.selector,
				)
			}
		})
		// docs, sheet, slides, pdf, text: the preview goes; images keep theirs
		// in the list, and only the grid hides an image's preview.
		expect(office).toHaveLength(5)
		expect(office.join('\n')).not.toContain(".png' i]")
		expect(grid).toHaveLength(1)
		expect(grid[0]).toContain(".png' i]")
		expect(grid[0]).toContain("[data-cy-files-list-row-mime^='image/']")
		expect(css).toContain(
			'visibility: var(--officeeu-preview-visibility, visible)',
		)
		expect(css).not.toContain('--officeeu-preview-opacity')
		expect(css).toContain('mask: var(--officeeu-glyph, none)')
		expect(css).toContain(
			'.files-list--grid .files-list__row .files-list__row-icon::before',
		)
	})

	it('draws a folder shared with a person as the plain folder, keeping the other overlays', () => {
		const hidden = []
		postcss.parse(css).walkRules((rule) => {
			if (
				rule.selector.includes('.files-list__row-icon-overlay')
				&& rule.nodes.some(
					(node) => node.prop === 'display' && node.value === 'none',
				)
			) {
				hidden.push(rule.selector)
			}
		})
		expect(hidden).toHaveLength(1)
		expect(hidden[0]).toContain(
			'> .files-list__row-icon-overlay.account-plus-icon',
		)
		expect(hidden[0]).toContain(':has(.folder-icon)')
	})

	it('keeps the product ground on rows that load a preview image', () => {
		expect(css).not.toContain('.files-list__row-icon:not(:has(img))')
	})

	it('draws one border on a sign-in field and a ring that touches it', () => {
		const rules = []
		postcss.parse(css).walkRules((rule) => {
			if (
				rule.selectors.some((sel) =>
					sel.startsWith('body#body-login .input-field'),
				)
			) {
				rules.push(rule)
			}
		})
		const decl = (needle, prop) =>
			rules
				.filter((r) => r.selectors.some((sel) => sel.endsWith(needle)))
				.flatMap((r) => r.nodes.filter((n) => n.prop === prop))
				.map((n) => n.value)
		expect(decl('.input-field__main-wrapper:focus-within', 'outline')).toEqual([
			'0',
		])
		expect(decl('.input-field__input:focus', 'outline')).toEqual([
			'1px solid var(--officeeu-color-blue)',
		])
		expect(decl('.input-field__input:focus', 'box-shadow')).toEqual(['none'])
	})
})

describe('officeeu: the logo on the login card', () => {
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

	// @spec openspec/specs/officeeu-token-set/spec.md#scenario-the-login-card-logo
	it('draws the navy wordmark on the light card and the white one on the dark card, 187 by 56', () => {
		expect(LIGHT['--thematiq-login-logo-top']).toBe('22px')
		expect(LIGHT['--thematiq-login-logo-box-width']).toBe('187px')
		expect(LIGHT['--thematiq-login-logo-height']).toBe('56px')
		expect(LIGHT['--thematiq-login-logo-image']).toBe(
			"url('../../img/logos/officeeu-on-light.svg')",
		)
		expect(LIGHT['--thematiq-login-logo-image-dark']).toBe(
			"url('../../img/logos/officeeu-dark.svg')",
		)
		// The artwork is 107 by 32: at 56px high it is 187.25px wide.
		const [, width, height] = /viewBox="0 0 (\d+) (\d+)"/
			.exec(read('img/logos/officeeu-on-light.svg'))
			.map(Number)
		expect(Math.round((56 * width) / height)).toBe(187)
		expect(22 + 56 + 22).toBe(100)
		// The header gives the logo 107px, 32px high: the same proportions.
		expect(Math.round((107 * height) / width)).toBe(32)
	})
})

describe('officeeu: the font', () => {
	const FACE = /@font-face\s*\{[^}]*\}/g

	it('names Montserrat first', () => {
		expect(LIGHT['--nldesign-font-family']).toMatch(/^'Montserrat',/)
	})

	// @spec openspec/specs/officeeu-token-set/spec.md#scenario-the-weights-are-served
	it.each(['css/fonts.css', 'css/systems/nldesign/fonts.css'])(
		'%s serves Montserrat in 400, 500, 600 and 700 from the app, under the OFL',
		(sheet) => {
			const faces = (read(sheet).match(FACE) || []).filter((face) =>
				/font-family:\s*'Montserrat'/.test(face),
			)
			const served = faces.map((face) => ({
				weight: /font-weight:\s*(\d+)/.exec(face)[1],
				file: /url\('([^']+)'\)/.exec(face)[1],
			}))
			expect(served.map((f) => f.weight).sort()).toEqual([
				'400',
				'500',
				'600',
				'700',
			])
			for (const { file } of served) {
				expect(
					fs.existsSync(path.join(ROOT, path.dirname(sheet), file)),
					file,
				).toBe(true)
			}
			expect(read(sheet)).toMatch(/Montserrat — OFL-1\.1/)
		},
	)
})
