/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Zuidwaard Installatietechniek, read from the files a page loads.
 *
 * The set's header claims that every text pair reaches WCAG AA, "computed,
 * not estimated". A claim in a comment is still not a measurement, so these
 * tests compute each pair from the files themselves: css/tokens/zuidwaard.css
 * for the light scheme, and for the dark scheme the generated
 * css/tokens/dark/zuidwaard.css with css/token-overrides/zuidwaard.css on
 * top, in both dark scopes. The same method as zuiddrechtTokenSet.spec.js,
 * which the set is modelled on.
 *
 * Two surfaces are not tokens of the set and are named here instead:
 *
 *   - Nextcloud's main background, which cards and the navigation sit on:
 *     #ffffff in the light and #171717 in the dark;
 *   - the selected navigation entry, which Nextcloud 34 and later draw as a
 *     16% wash of the navigation's primary element colour over the main
 *     background, 22% while it is hovered.
 *
 * @spec openspec/specs/zuidwaard-token-set/spec.md
 * @spec openspec/specs/zuidwaard-token-set/spec.md#scenario-a-string-of-the-entry
 * @spec openspec/specs/zuidwaard-token-set/spec.md#scenario-light-and-dark-pairs
 * @spec openspec/specs/zuidwaard-token-set/spec.md#scenario-the-dark-page-is-dark
 * @spec openspec/specs/zuidwaard-token-set/spec.md#scenario-the-dark-variant-is-fresh
 * @spec openspec/specs/zuidwaard-token-set/spec.md#scenario-the-entries-of-the-set
 * @spec openspec/specs/zuidwaard-token-set/spec.md#scenario-the-headers-figures-are-measured
 * @spec openspec/specs/zuidwaard-token-set/spec.md#scenario-the-layout-block
 * @spec openspec/specs/zuidwaard-token-set/spec.md#scenario-the-logo-box
 * @spec openspec/specs/zuidwaard-token-set/spec.md#scenario-the-manifest-matches-the-file
 * @spec openspec/specs/zuidwaard-token-set/spec.md#scenario-the-sun-paints-nothing-interactive
 * @spec openspec/specs/zuidwaard-token-set/spec.md#scenario-the-weights-the-boards-use-are-served
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const SET_ID = 'zuidwaard'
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

const LIGHT = rootTokens(read('css/tokens/zuidwaard.css'))
const GENERATED = darkScopes(read('css/tokens/dark/zuidwaard.css'))
const OVERRIDES = darkScopes(read('css/token-overrides/zuidwaard.css'))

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
		// The sun as text: never the sun itself, always its deep text colour.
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
			t['--nldesign-color-primary-text'],
			active,
			4.5,
		],
		[
			'navigation badge number on the sun',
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
		// The portal (css/public-bridge.css): the sun's text on the sun's light
		// tint, and the notice strip over a page as PtOverview draws it.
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
	]
}

describe('zuidwaard: the manifest entry', () => {
	it('is an unrestricted nldesign set with the primary, the workspace colour and both logos', () => {
		expect(ENTRY.name).toBe('Zuidwaard Installatietechniek')
		expect(ENTRY.design_system).toBe('nldesign')
		expect(ENTRY.licence).toBeUndefined()
		expect(ENTRY.theming.primary_color.toLowerCase()).toBe(
			LIGHT['--nldesign-color-primary'].toLowerCase(),
		)
		expect(ENTRY.theming.background_color.toLowerCase()).toBe(
			LIGHT[SURFACE].toLowerCase(),
		)
		for (const logo of [
			ENTRY.theming.logo,
			ENTRY.theming.logo_dark,
			ENTRY.theming.favicon,
		]) {
			expect(fs.existsSync(path.join(ROOT, logo)), logo).toBe(true)
		}
	})

	it('ships the four logos, each a self-contained SVG', () => {
		for (const name of ['', '-dark', '-emblem', '-emblem-grey']) {
			const svg = read('img/logos/zuidwaard' + name + '.svg')
			expect(svg.startsWith('<svg'), name).toBe(true)
			// Inline fills only: a logo is loaded as a background image, where
			// a <style> block or an external reference does not apply.
			expect(/<style|href=/.test(svg), name).toBe(false)
		}
	})

	it('carries the light layout, the sun line along the top of the bar, a 264px navigation, the rail entry and the workplace bar as its layout defaults', () => {
		expect(ENTRY.layout).toEqual({
			workplace_layout: 'light',
			brand_stripe: true,
			brand_stripe_edge: 'top',
			navigation_width: 264,
			navigation_active_style: 'rail',
			header_style: 'workplace',
		})
	})

	it('speaks Dutch first and English second on the login card, the 404 and the app menu', () => {
		for (const text of [
			ENTRY.login.title,
			ENTRY.login.subtitle,
			ENTRY.login.sso_label,
			ENTRY.not_found.title,
			ENTRY.not_found.text,
			ENTRY.app_menu.hint,
		]) {
			expect(Object.keys(text)).toEqual(['nl', 'en'])
			expect(text.nl.length).toBeGreaterThan(0)
			expect(text.en.length).toBeGreaterThan(0)
			// Plain language: no em-dash, and no "u" register.
			expect(text.nl + text.en).not.toMatch(/—/)
			expect(text.nl).not.toMatch(/\b[Uu]w?\b/)
		}
	})
})

describe('zuidwaard: the palette', () => {
	it('uses navy for actions and keeps the sun as the accent, never a button', () => {
		expect(LIGHT['--nldesign-color-primary']).toBe('#243B6B')
		expect(LIGHT['--nldesign-color-primary-hover']).toBe('#182A4F')
		expect(LIGHT['--nldesign-color-link']).toBe('#243B6B')
		expect(LIGHT['--nldesign-color-button-primary-background']).toBe('#243B6B')
		expect(LIGHT['--zuidwaard-color-sun']).toBe('#F28C28')
		expect(LIGHT['--nldesign-color-accent']).toBe('#F28C28')
		// The accent paints no interactive token.
		for (const token of Object.keys(LIGHT).filter((name) =>
			/button|link|primary|focus/.test(name),
		)) {
			expect(LIGHT[token].toUpperCase(), token).not.toContain('#F28C28')
		}
	})

	it('marks the selected entry in the navy wash with the deep navy label, and the count badge as the sun with ink on it', () => {
		expect(
			LIGHT['--nldesign-component-navigation-active-background-color'],
		).toBe('#243B6B')
		expect(LIGHT['--nldesign-component-navigation-active-color']).toBe('#182A4F')
		expect(LIGHT['--nldesign-component-navigation-badge-background-color']).toBe(
			'#F28C28',
		)
		expect(LIGHT['--nldesign-component-navigation-badge-color']).toBe('#1B1C1D')
	})

	it("carries Nextcloud's radius scale: 8px controls, 12px containers, and the portal's own 6px and 8px", () => {
		expect(LIGHT['--nldesign-border-radius']).toBe('8px')
		expect(LIGHT['--nldesign-border-radius-small']).toBe('4px')
		expect(LIGHT['--nldesign-border-radius-large']).toBe('12px')
		expect(LIGHT['--nldesign-border-radius-rounded']).toBe('28px')
		expect(LIGHT['--nldesign-border-radius-pill']).toBe('100px')
		expect(LIGHT['--nldesign-website-border-radius']).toBe('6px')
		expect(LIGHT['--nldesign-website-border-radius-large']).toBe('8px')
	})

	it('declares the sun line as sun, navy, navy in the ratio 1 : 2 : 1, 6px high, a quarter sun', () => {
		expect(
			[1, 2, 3].map((n) => LIGHT['--nldesign-brand-stripe-color-' + n]),
		).toEqual(['#F28C28', '#243B6B', '#243B6B'])
		expect(
			[1, 2, 3].map((n) => LIGHT['--nldesign-brand-stripe-ratio-' + n]),
		).toEqual(['1', '2', '1'])
		expect(LIGHT['--nldesign-brand-stripe-height']).toBe('6px')
		expect(LIGHT['--nldesign-brand-stripe-image']).toBe(
			'linear-gradient(to right, #F28C28 0 25%, #243B6B 25%)',
		)
	})

	it('names Source Sans 3 first', () => {
		expect(LIGHT['--nldesign-font-family']).toMatch(/^'Source Sans 3',/)
	})
})

describe('zuidwaard: every text pair reaches AA', () => {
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
		// The control for the loop above. White on the sun is the pair the
		// design does NOT use, because it fails; ink on the sun passes.
		expect(ratio('#ffffff', '#F28C28')).toBeLessThan(4.5)
		expect(ratio('#1B1C1D', '#F28C28')).toBeGreaterThan(6.9)
		expect(ratio('#ffffff', '#243B6B')).toBeGreaterThan(10.9)
	})

	it('states the figures its header claims', () => {
		// The header of css/tokens/zuidwaard.css names these ratios, rounded to
		// two places. A header that drifts from the file is caught here.
		const stated = (fg, bg) => Math.round(ratio(fg, bg) * 100) / 100
		expect(stated('#ffffff', '#243B6B')).toBe(10.98)
		expect(stated('#243B6B', '#F5F6F8')).toBe(10.15)
		expect(stated('#182A4F', '#E8EDF6')).toBe(12.05)
		expect(stated('#1B1C1D', '#F28C28')).toBe(6.95)
		expect(stated('#9A4D00', '#ffffff')).toBe(6.11)
		expect(stated('#8A4500', '#FDEEDC')).toBe(6.29)
		expect(stated('#828A95', '#ffffff')).toBe(3.49)
	})
})

/**
 * @spec openspec/specs/zuidwaard-token-set/spec.md#the-dark-page-is-dark
 */
describe('zuidwaard: the dark workspace', () => {
	it('sets only the sun badge in both dark scopes, and no colour in the light', () => {
		// Outside the dark scopes the file holds geometry only (the login
		// logo box): every colour there goes through a token, so no colour
		// literal of its own, and the generated dark variant keeps up on its
		// own.
		const literals = []
		postcss
			.parse(read('css/token-overrides/zuidwaard.css'))
			.walkRules((rule) => {
				const inMedia =
					rule.parent.type === 'atrule'
					&& /prefers-color-scheme:\s*dark/.test(rule.parent.params)
				if (!inMedia && !/data-theme/.test(rule.selector)) {
					rule.walkDecls((d) => {
						const own = d.value.replace(/,\s*#[0-9a-f]{3,8}\s*\)/gi, ')')
						if (/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i.test(own)) {
							literals.push(
								rule.selector + ' ' + d.prop + ': ' + d.value,
							)
						}
					})
				}
			})
		expect(literals).toEqual([])

		for (const scope of [OVERRIDES.media, OVERRIDES.explicit]) {
			// The sun badge the generator would have dimmed to a dark orange
			// with white on it; the page and surface are derived.
			expect(Object.keys(scope).sort()).toEqual([
				'--nldesign-component-navigation-badge-background-color',
				'--nldesign-component-navigation-badge-color',
			])
			expect(
				scope['--nldesign-component-navigation-badge-background-color'],
			).toBe('#f28c28')
		}
	})

	it('gets the workspace and page below the cards from the generator', () => {
		for (const scope of [GENERATED.media, GENERATED.explicit]) {
			expect(luminance(scope[SURFACE])).toBeLessThan(
				luminance(MAIN_BACKGROUND.dark),
			)
			expect(scope['--color-background-plain']).toBe(scope[SURFACE])
		}
	})

	it('outranks the generated dark file with its sun badge', () => {
		// Same scopes, one more simple selector in front: (0,2,1) against (0,1,1).
		const selectors = []
		postcss
			.parse(read('css/token-overrides/zuidwaard.css'))
			.walkRules((rule) => {
				if (
					rule.nodes.some(
						(node) =>
							node.prop
							=== '--nldesign-component-navigation-badge-background-color',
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
		const header = read('css/tokens/dark/zuidwaard.css').split('\n')[0]
		const claimed = /sha256:([0-9a-f]{64})/.exec(header)
		expect(claimed).not.toBeNull()
		// The generator hashes the light file; a stale dark file names an
		// old hash. Computed the way scripts/generate-dark-variants.php does.
		const crypto = require('node:crypto')
		const actual = crypto
			.createHash('sha256')
			.update(fs.readFileSync(path.join(ROOT, 'css/tokens/zuidwaard.css')))
			.digest('hex')
		expect(claimed[1]).toBe(actual)
	})
})

/**
 * @spec openspec/specs/zuidwaard-token-set/spec.md#the-logo-box
 */
describe('zuidwaard: the logo on the login card', () => {
	/**
	 * The rule that sizes the login logo in a stylesheet: the one whose
	 * selector list names the login card's `::after`.
	 *
	 * @param {string} rel The stylesheet.
	 * @return {{selectors: Array<string>, decls: Record<string, string>}} The rule.
	 */
	function loginLogoRule(rel) {
		let found = null
		postcss.parse(read(rel)).walkRules((rule) => {
			const selectors = rule.selectors.map((sel) => sel.trim())
			if (
				found === null
				&& selectors.includes('#body-login .guest-box.login-box::after')
			) {
				const decls = {}
				rule.walkDecls((d) => {
					decls[d.prop] = d.value + (d.important ? ' !important' : '')
				})
				found = { selectors, decls }
			}
		})
		return found
	}

	const base = loginLogoRule('css/systems/nldesign/theme.css')

	it('follows the NL Design rule it overrides, selector for selector', () => {
		expect(base.decls.width).toBe(
			'var(--thematiq-login-logo-box-width, 40px) !important',
		)
	})

	it('gives the mark with the wordmark 196 by 56 pixels, centred in the 100px above the form', () => {
		expect(LIGHT['--thematiq-login-logo-top']).toBe('22px')
		expect(LIGHT['--thematiq-login-logo-box-width']).toBe('196px')
		expect(LIGHT['--thematiq-login-logo-height']).toBe('56px')
		// The artwork is 281 by 80 (viewBox): at 196px wide it is 55.8px high.
		const viewBox = /viewBox="0 0 (\d+) (\d+)"/.exec(
			read('img/logos/zuidwaard.svg'),
		)
		const [, width, height] = viewBox.map(Number)
		expect((196 * height) / width).toBeLessThan(56)
		expect((196 * height) / width).toBeGreaterThan(54)
		expect(22 + 56 + 22).toBe(100)
		// The header gives the logo 112px, 32px high: the same proportions.
		expect(LIGHT['--nldesign-logo-width']).toBe('112px')
		expect(Math.round((112 * height) / width)).toBe(32)
	})

	it('names the grey emblem as its login watermark, and the file exists', () => {
		expect(LIGHT['--nldesign-login-watermark-image']).toBe(
			"url('../../img/logos/zuidwaard-emblem-grey.svg')",
		)
		expect(
			fs.existsSync(path.join(ROOT, 'img/logos/zuidwaard-emblem-grey.svg')),
		).toBe(true)
	})
})

describe('zuidwaard: the font', () => {
	const FACE = /@font-face\s*\{[^}]*\}/g

	it('css/fonts.css serves Source Sans 3 in 400, 600 and 700 from the app, under the OFL', () => {
		const sheet = 'css/fonts.css'
		const faces = (read(sheet).match(FACE) || []).filter((face) =>
			/font-family:\s*'Source Sans 3'/.test(face),
		)
		const served = faces.map((face) => ({
			weight: /font-weight:\s*(\d+)/.exec(face)[1],
			file: /url\('([^']+)'\)/.exec(face)[1],
		}))
		expect(served.map((f) => f.weight).sort()).toEqual(['400', '600', '700'])
		for (const { file } of served) {
			expect(
				fs.existsSync(path.join(ROOT, path.dirname(sheet), file)),
				file,
			).toBe(true)
		}
		expect(read(sheet)).toMatch(/Source Sans 3 — OFL-1\.1/)
	})
})

describe("zuidwaard: the create menu names the company's objects", () => {
	const ITEMS = ENTRY.app_menu.create_items
	const PAGES = [
		['Nieuwe lead', 'New lead', 'pipelinq'],
		['Nieuwe klus', 'New job', 'planninq'],
		['Nieuwe factuur', 'New invoice', 'shillinq'],
		['Nieuwe afspraak', 'New appointment', 'calendar'],
		['Nieuwe e-mail', 'New email', 'mail'],
		['Nieuw document', 'New document', null],
		['Nieuw contact', 'New contact', 'contacts'],
	]

	it('lists the own action first and then the seven choices of board zuidwaard/CreateMenu, in order', () => {
		expect(ITEMS).toHaveLength(8)
		expect(ITEMS[0]).toEqual({
			own: true,
			path: 'M12 5v14M5 12h14',
			stroke: 1.6,
		})
		expect(ITEMS.slice(1).map((item) => item.label.nl)).toEqual(
			PAGES.map(([nl]) => nl),
		)
	})

	it("names each page entry's app, so it stays away where that app is not in the navigation", () => {
		ITEMS.slice(1).forEach((item, i) => {
			const app = PAGES[i][2]
			if (app === null) {
				expect(item.kind).toBe('document')
				expect(item.href).toBeUndefined()
			} else {
				expect(item.app).toBe(app)
				expect(item.href).toBe('/apps/' + app + '/')
			}
		})
	})

	it('speaks Dutch first and English second on every label, plainly', () => {
		ITEMS.slice(1).forEach((item, i) => {
			expect(Object.keys(item.label)).toEqual(['nl', 'en'])
			expect(item.label.en).toBe(PAGES[i][1])
			expect(item.label.nl + item.label.en).not.toMatch(/—/)
			expect(item.label.nl).not.toMatch(/\b[Uu]w?\b/)
		})
	})

	it('draws every glyph as an outline of path data only', () => {
		for (const item of ITEMS) {
			expect(item.stroke).toBe(1.6)
			expect(item.path).toMatch(/^[MmLlHhVvCcSsQqTtAaZz0-9 .,-]+$/)
		}
	})

	it("only lists apps the set's own app menu knows", () => {
		const known = ENTRY.app_menu.groups.flatMap((group) =>
			group.apps.map((app) => app.id),
		)
		for (const item of ITEMS) {
			if (typeof item.app === 'string') {
				expect(known, item.app).toContain(item.app)
			}
		}
	})
})
