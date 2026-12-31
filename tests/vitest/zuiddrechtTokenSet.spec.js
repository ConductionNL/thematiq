/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Gemeente Zuiddrecht, read from the files a page loads.
 *
 * The set's header claims that every text pair reaches WCAG AA. A claim in a
 * comment is not a measurement, so these tests compute each pair from the
 * files themselves: css/tokens/zuiddrecht.css for the light scheme, and for
 * the dark scheme the generated css/tokens/dark/zuiddrecht.css with
 * css/token-overrides/zuiddrecht.css on top, in both dark scopes.
 *
 * Two surfaces are not tokens of the set and are named here instead:
 *
 *   - Nextcloud's main background, which cards and the navigation sit on:
 *     #ffffff in the light and #171717 in the dark;
 *   - the selected navigation entry, which Nextcloud 34 and later draw as a
 *     16% wash of the navigation's primary element colour over the main
 *     background, 22% while it is hovered.
 *
 * @spec openspec/specs/zuiddrecht-token-set/spec.md
 * @spec openspec/specs/zuiddrecht-token-set/spec.md#scenario-a-weight-the-design-uses-is-served
 * @spec openspec/specs/zuiddrecht-token-set/spec.md#scenario-cards-on-the-case-page-and-the-start-page
 * @spec openspec/specs/zuiddrecht-token-set/spec.md#scenario-dark-pairs
 * @spec openspec/specs/zuiddrecht-token-set/spec.md#scenario-light-pairs
 * @spec openspec/specs/zuiddrecht-token-set/spec.md#scenario-the-dark-page-is-dark
 * @spec openspec/specs/zuiddrecht-token-set/spec.md#scenario-the-department-pages-colleagues
 * @spec openspec/specs/zuiddrecht-token-set/spec.md#scenario-the-department-pages-team-tiles
 * @spec openspec/specs/zuiddrecht-token-set/spec.md#scenario-the-login-logo-is-200-pixels-wide
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const SET_ID = 'zuiddrecht'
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

const LIGHT = rootTokens(read('css/tokens/zuiddrecht.css'))
const GENERATED = darkScopes(read('css/tokens/dark/zuiddrecht.css'))
const OVERRIDES = darkScopes(read('css/token-overrides/zuiddrecht.css'))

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
		// The public site (openspec/changes/zuiddrecht-site-page-title-notice-surface):
		// the ink on a plain notice, and what the grey band and a boxed
		// table's header row carry: text, muted text and links.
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

describe('zuiddrecht: the manifest entry', () => {
	it('is an nldesign set with the primary, the workspace colour and both logos', () => {
		expect(ENTRY.name).toBe('Gemeente Zuiddrecht')
		expect(ENTRY.design_system).toBe('nldesign')
		expect(ENTRY.theming.primary_color.toLowerCase()).toBe(
			LIGHT['--nldesign-color-primary'].toLowerCase(),
		)
		expect(ENTRY.theming.background_color.toLowerCase()).toBe(
			LIGHT[SURFACE].toLowerCase(),
		)
		for (const logo of [ENTRY.theming.logo, ENTRY.theming.logo_dark]) {
			expect(fs.existsSync(path.join(ROOT, logo)), logo).toBe(true)
		}
	})

	it('ships the four logos, each a self-contained SVG', () => {
		for (const name of ['', '-dark', '-emblem', '-emblem-grey']) {
			const svg = read('img/logos/zuiddrecht' + name + '.svg')
			expect(svg.startsWith('<svg'), name).toBe(true)
			// Inline fills only: a logo is loaded as a background image, where
			// a <style> block or an external reference does not apply.
			expect(/<style|href=/.test(svg), name).toBe(false)
		}
	})

	it('carries the light layout, the stripe on the login card, a 264px navigation, the soft entry and the workplace bar as its layout defaults', () => {
		expect(ENTRY.layout).toEqual({
			workplace_layout: 'light',
			brand_stripe: true,
			navigation_width: 264,
			navigation_active_style: 'soft',
			brand_stripe_placement: 'login',
			header_style: 'workplace',
			navigation_entry_style: 'flat',
			surface_corners: 'square',
		})
	})
})

describe('zuiddrecht: the palette', () => {
	it('uses blue for actions and keeps red as the accent', () => {
		expect(LIGHT['--nldesign-color-primary']).toBe('#3669A5')
		expect(LIGHT['--nldesign-color-primary-hover']).toBe('#234A78')
		expect(LIGHT['--nldesign-color-link']).toBe('#3669A5')
		expect(LIGHT['--nldesign-color-button-primary-background']).toBe('#3669A5')
		expect(LIGHT['--zuiddrecht-color-red']).toBe('#CC0000')
		expect(
			LIGHT['--nldesign-component-navigation-active-background-color'],
		).toBe('#CC0000')
	})

	it('draws the navigation count in the light primary, not the alert red', () => {
		expect(LIGHT['--nldesign-component-navigation-badge-background-color']).toBe(
			'#EAF0F7',
		)
		expect(LIGHT['--nldesign-component-navigation-badge-color']).toBe('#234A78')
	})

	it("draws a neutral status pill in the boards' grey tint with grey text, readable, through the status-badge scope", () => {
		expect(
			LIGHT['--nldesign-component-status-badge-neutral-background-color'],
		).toBe('#F0F1F3')
		expect(LIGHT['--nldesign-component-status-badge-neutral-color']).toBe(
			'#3D4047',
		)
		expect(ratio('#3D4047', '#F0F1F3')).toBeGreaterThanOrEqual(4.5)

		// The badge scope reads exactly these two tokens for the pill's fill
		// and text, and keeps its own fallback when a set declares neither.
		const scope = read('css/component-scopes.css')
		expect(scope).toMatch(
			/--color-background-dark:\s*var\(\s*--nldesign-component-status-badge-neutral-background-color,\s*var\(--thematiq-global-color-background-dark\)/,
		)
		expect(scope).toMatch(
			/--color-main-text:\s*var\(\s*--nldesign-component-status-badge-neutral-color,\s*var\(--thematiq-global-color-main-text\)/,
		)
	})

	it("draws a site card's line in the boards' grey, and a dark one in both dark scopes", () => {
		expect(LIGHT['--nldesign-website-card-border-color']).toBe('#D3D8DF')
		for (const scope of [GENERATED.media, GENERATED.explicit]) {
			expect(scope['--nldesign-website-card-border-color']).toBeDefined()
			expect(scope['--nldesign-website-card-border-color']).not.toBe('#D3D8DF')
		}
	})

	it("carries Nextcloud's radius scale: 8px controls, 12px containers", () => {
		expect(LIGHT['--nldesign-border-radius']).toBe('8px')
		expect(LIGHT['--nldesign-border-radius-small']).toBe('4px')
		expect(LIGHT['--nldesign-border-radius-large']).toBe('12px')
		expect(LIGHT['--nldesign-border-radius-rounded']).toBe('28px')
		expect(LIGHT['--nldesign-border-radius-pill']).toBe('100px')
	})

	it('declares the stripe as red, blue, red in the ratio 6 : 3 : 1, 5px high', () => {
		expect(
			[1, 2, 3].map((n) => LIGHT['--nldesign-brand-stripe-color-' + n]),
		).toEqual(['#CC0000', '#3669A5', '#CC0000'])
		expect(
			[1, 2, 3].map((n) => LIGHT['--nldesign-brand-stripe-ratio-' + n]),
		).toEqual(['6', '3', '1'])
		expect(LIGHT['--nldesign-brand-stripe-height']).toBe('5px')
	})
})

describe('zuiddrecht: every text pair reaches AA', () => {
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
		// The control for the loop above. The red accent on the pale red tint
		// is a pair the design does NOT use for text, because it fails.
		expect(ratio('#CC0000', '#F7D6D6')).toBeLessThan(4.5)
		expect(ratio('#ffffff', '#3669A5')).toBeGreaterThan(5.6)
	})
})

describe('zuiddrecht: the dark workspace', () => {
	it('sets only the status tints in both dark scopes, and no colour in the light', () => {
		// Outside the dark scopes the file holds geometry and type only (the
		// login logo box, the workplace boards' measures): every colour there
		// goes through a token, so no colour literal of its own, and the
		// generated dark variant keeps up on its own.
		const literals = []
		postcss
			.parse(read('css/token-overrides/zuiddrecht.css'))
			.walkRules((rule) => {
				const inMedia =
					rule.parent.type === 'atrule'
					&& /prefers-color-scheme:\s*dark/.test(rule.parent.params)
				if (!inMedia && !/data-theme/.test(rule.selector)) {
					rule.walkDecls((d) => {
						// A literal as the last-resort fallback of a token is fine.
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
			// Page, surface and status tints all come from the generated file
			// (withDarkWorkspace, withStatusTints): no dark scope is left here.
			expect(Object.keys(scope)).toEqual([])
		}
	})

	it('gets the workspace below the cards from the generator', () => {
		for (const scope of [GENERATED.media, GENERATED.explicit]) {
			expect(luminance(scope[SURFACE])).toBeLessThan(
				luminance(MAIN_BACKGROUND.dark),
			)
			expect(scope['--color-background-plain']).toBe(scope[SURFACE])
			expect(scope['--color-background-plain-text']).toBe(
				'var(--color-main-text)',
			)
		}
	})

	it('gets the status tints from the generator, at AA for the badge text', () => {
		// dossiq's badge text is the hue mixed 65% into the ink (statusHueTints.spec.js).
		const mix = (hue, ink) =>
			'#'
			+ channels(hue)
				.map((v, i) => Math.round(v * 0.65 + channels(ink)[i] * 0.35))
				.map((v) => v.toString(16).padStart(2, '0'))
				.join('')
		for (const scope of [GENERATED.media, GENERATED.explicit]) {
			for (const [hue, value] of [
				['purple', '#762f8e'],
				['teal', '#1d5e66'],
			]) {
				const tint = scope[`--nl-color-${hue}-light`]
				expect(tint, hue).toMatch(/^#[0-9a-f]{6}$/i)
				expect(
					ratio(mix(value, scope['--nldesign-color-text']), tint),
					hue,
				).toBeGreaterThanOrEqual(4.5)
			}
		}
	})
})

describe('zuiddrecht: the logo on the login card', () => {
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
		// Same selectors and the same importance, in a file that loads later:
		// that is what makes the override win, and a selector the base rule
		// gains later shows up here.
		expect(base.decls.width).toBe(
			'var(--thematiq-login-logo-box-width, 40px) !important',
		)
	})

	it('gives the wordmark 200 by 44 pixels, centred in the 100px above the form', () => {
		expect(LIGHT['--thematiq-login-logo-top']).toBe('28px')
		expect(LIGHT['--thematiq-login-logo-box-width']).toBe('200px')
		expect(LIGHT['--thematiq-login-logo-height']).toBe('44px')
		// 4545 by 970 artwork at 200px wide is 42.7px high, so 44px holds it.
		expect((200 * 970) / 4545).toBeLessThan(44)
		expect(28 + 44 + 28).toBe(100)
	})

	it('names the grey emblem as its login watermark, and the file exists', () => {
		expect(LIGHT['--nldesign-login-watermark-image']).toBe(
			"url('../../img/logos/zuiddrecht-emblem-grey.svg')",
		)
		expect(
			fs.existsSync(path.join(ROOT, 'img/logos/zuiddrecht-emblem-grey.svg')),
		).toBe(true)
	})
})

describe('zuiddrecht: the font', () => {
	const FACE = /@font-face\s*\{[^}]*\}/g

	for (const sheet of ['css/fonts.css', 'css/systems/nldesign/fonts.css']) {
		it(
			sheet + ' serves Fira Sans in 400, 500, 600 and 700, normal and italic',
			() => {
				const dir = path.dirname(sheet)
				const faces = (read(sheet).match(FACE) || []).filter((face) =>
					face.includes("'Fira Sans'"),
				)
				const served = new Set()
				for (const face of faces) {
					const weight = /font-weight:\s*(\d+)/.exec(face)[1]
					const style = /font-style:\s*(\w+)/.exec(face)[1]
					for (const url of face.matchAll(/url\('([^']+)'\)/g)) {
						expect(
							fs.existsSync(path.join(ROOT, dir, url[1])),
							url[1],
						).toBe(true)
					}
					served.add(weight + ' ' + style)
				}

				expect([...served].sort()).toEqual(
					['400', '500', '600', '700']
						.flatMap((weight) => [
							weight + ' italic',
							weight + ' normal',
						])
						.sort(),
				)
			},
		)
	}

	it('is the family the set names first', () => {
		expect(LIGHT['--nldesign-font-family'].startsWith("'Fira Sans'")).toBe(true)
	})
})

describe('zuiddrecht: what the layout options carry, and the day-close link', () => {
	const override = read('css/token-overrides/zuiddrecht.css')
	const declarations = []
	postcss.parse(override).walkDecls((d) => {
		declarations.push({
			selector: d.parent.selector || '',
			prop: d.prop,
			value: d.value + (d.important ? ' !important' : ''),
		})
	})

	it('leaves the 264px navigation and the soft entry to the layout options', () => {
		// The set's `layout` block names both, so with nothing stored the page
		// loads navigation-width.css and navigation-active-soft.css
		// (LayoutOptionsServiceTest::testZuiddrechtWearsTheNewerDefaults). A
		// literal here would overrule an administrator who picks another.
		expect(declarations.filter((d) => /\b264px\b/.test(d.value))).toEqual([])
		expect(declarations.filter((d) => /navigation-width/.test(d.prop))).toEqual(
			[],
		)
		expect(
			declarations.filter((d) =>
				// An entry that is NOT selected (the hover wash) is not the selected style.
				/app-navigation-entry[^,]*(?<!:not\()\.active/.test(d.selector),
			),
		).toEqual([])
	})

	it('draws the navigation card link as a link: link colour, underlined', () => {
		const rule = (prop) =>
			declarations.find(
				(d) =>
					/#content #app-navigation-vue \.cn-app-nav__card-link$/.test(
						d.selector.replace(/\s+/g, ' ').trim(),
					) && d.prop === prop,
			)?.value
		expect(rule('color')).toBe('var(--nldesign-color-link) !important')
		expect(rule('text-decoration')).toBe('underline !important')
	})
})

describe('zuiddrecht: square surfaces (every demo style, 5 Dec 2026)', () => {
	it('draws cards, panels, tabs and containers square and leaves dialogs and controls alone', () => {
		const found = {}
		// The shared square sheet (surface_corners: square) plus the set's own values.
		for (const file of [
			'css/surface-corners-square.css',
			'css/token-overrides/zuiddrecht.css',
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

	// Measured live 6 Dec 2026: the cards stayed 12px, because the NL Design
	// theme sets --border-radius-large on `body[data-themes]` from the token and
	// the board look declares its card radius on `.cn-look-board`.
	it('reaches the cards past the NL Design theme and the board look', () => {
		const bySelector = {}
		postcss
			.parse(read('css/token-overrides/zuiddrecht.css'))
			.walkRules((rule) => {
				rule.walkDecls((decl) => {
					bySelector[rule.selector] = {
						...(bySelector[rule.selector] || {}),
						[decl.prop]: decl.important
							? `${decl.value} !important`
							: decl.value,
					}
				})
			})
		expect(bySelector.body['--nldesign-border-radius-large']).toBe('0px')
		// The board look, dialog and walkthrough rules come from the shared square
		// sheet behind this flag (tests/vitest/boardCardSquare.spec.js).
		expect(bySelector.body['--thematiq-board-card-square']).toBe('1')
		expect(bySelector).not.toHaveProperty('body .cn-look-board')
		const banner = Object.keys(bySelector).find((sel) =>
			sel.includes('.launchpad-widget--banner'),
		)
		expect(bySelector[banner]).toEqual({ 'border-radius': '0 !important' })
	})
})

describe('zuiddrecht: an app tile is a tile like its launcher tiles (board LpDepartment)', () => {
	it('opts in to the shared fills-its-cell rule and carries no rule of its own', () => {
		const sheet = read('css/token-overrides/zuiddrecht.css')
		expect(sheet).toMatch(/--thematiq-app-tile-fills-cell:\s*1;/)
		expect(sheet).not.toContain('.cn-app-tile')
		const shared = read('css/component-scopes.css')
		expect(shared).toMatch(
			/@container style\(--thematiq-app-tile-fills-cell: 1\) \{[^}]*width: 100%;[^}]*height: 100%;[^}]*aspect-ratio: auto;/,
		)
	})
})

describe('zuiddrecht: round people initials and status marks (boards LpDepartment, LpToday, LpIntranet)', () => {
	it("leaves a people list's initials badge and status dot round, as the library draws them", () => {
		const radius = []
		postcss
			.parse(read('css/token-overrides/zuiddrecht.css'))
			.walkRules((rule) => {
				if (
					/\.cn-people-widget__(list-initials|status--dot)/.test(
						rule.selector,
					)
				) {
					rule.walkDecls('border-radius', (decl) =>
						radius.push(decl.value),
					)
				}
			})
		expect(radius).toEqual([])
	})
})

describe('zuiddrecht: the app navigation reaches past the shell canon (board DqSidebar)', () => {
	// Measured live 6 Dec 2026 with compdiff DqSidebar: the shell canon
	// (workplace-layout.css) loads after this sheet and set labels 400, the
	// create button 34px, the footer entries 34px/14px and the captions
	// maxcontrast grey at the same specificity. Each rule here carries :root.
	const rules = []
	postcss.parse(read('css/token-overrides/zuiddrecht.css')).walkRules((rule) => {
		const decls = {}
		rule.walkDecls((decl) => {
			decls[decl.prop] = decl.important
				? `${decl.value} !important`
				: decl.value
		})
		rules.push({ selector: rule.selector.replace(/\s+/g, ' '), decls })
	})
	const find = (...parts) =>
		rules.find(
			(r) =>
				r.selector.startsWith(':root')
				&& parts.every((p) => r.selector.includes(p)),
		)

	it('sets the entry labels 500', () => {
		const r = find(
			'.app-navigation-entry-wrapper',
			'.app-navigation-entry__name',
		)
		expect(
			r && !r.selector.includes('footer') ? r.decls['font-weight'] : null,
		).toBe('500')
	})

	it('keeps the create button 42px', () => {
		const r = find('.cn-app-nav__primary-action', '.button-vue')
		expect(r.decls.height).toBe('42px !important')
		expect(r.decls['min-height']).toBe('42px !important')
	})

	it('draws the footer entries 40px in 15px regular through the shared flag', () => {
		const css = read('css/token-overrides/zuiddrecht.css')
		expect(css).toMatch(/--thematiq-nav-footer-sized:\s*1;/)
	})

	it('paints the captions in the set muted grey', () => {
		const caption = rules.find(
			(r) =>
				r.selector.includes('.app-navigation-caption__name')
				&& r.decls['--thematiq-nav-caption-color'],
		)
		expect(caption.decls['--thematiq-nav-caption-color']).toMatch(
			/--nldesign-color-text-muted/s,
		)
	})
})

describe('zuiddrecht: the ink and border steps the boards need', () => {
	it('draws a late deadline in the deeper error ink, and keeps the red for buttons and badges', () => {
		expect(LIGHT['--nldesign-color-error-text']).toBe('#A30000')
		expect(LIGHT['--nldesign-color-error']).toBe('#CC0000')
		// The ink reads as text on the page ground, which the red does not.
		expect(ratio('#A30000', MAIN_BACKGROUND.light)).toBeGreaterThanOrEqual(4.5)
		expect(
			ratio('#A30000', LIGHT['--zuiddrecht-color-surface']),
		).toBeGreaterThanOrEqual(4.5)

		// Nextcloud's error text reads the ink first and the red second.
		expect(read('css/systems/nldesign/overrides.css')).toMatch(
			/--color-text-error:\s*var\(\s*--nldesign-color-error-text,\s*var\(--nldesign-color-error\)/,
		)
	})

	it('draws the save-view text in the primary-light step, 7:1 on the light primary and its hover', () => {
		const text = LIGHT['--nldesign-color-primary-light-text']
		expect(text).toBe('#234A78')
		expect(
			ratio(text, LIGHT['--nldesign-color-primary-light-hover']),
		).toBeGreaterThanOrEqual(7)
		expect(
			ratio(text, LIGHT['--nldesign-color-primary-light']),
		).toBeGreaterThanOrEqual(7)
	})

	it('keeps the control border at 3:1 on every ground a control sits on', () => {
		const border = LIGHT['--nldesign-color-border-dark']
		expect(border).toBe('#828A95')
		for (const [ground, colour] of [
			['white', '#ffffff'],
			['the page ground', LIGHT['--zuiddrecht-color-surface']],
			['the bulk band', LIGHT['--nldesign-color-primary-light']],
			['the switch ground', '#ECEEF1'],
		]) {
			expect(ratio(border, colour), ground).toBeGreaterThanOrEqual(3)
		}
		expect(ratio(border, LIGHT['--zuiddrecht-color-surface'])).toBeCloseTo(
			3.23,
			1,
		)
	})
})
