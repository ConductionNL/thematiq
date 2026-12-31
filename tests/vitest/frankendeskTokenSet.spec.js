/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * La Frankendesk, resolved the way a page loads it (thematiq#1021).
 *
 * `frankendesk` runs on the `lasuite` design system. A page with it active
 * loads the lasuite bundle in the order design-systems.json declares
 * (fonts, defaults, brand-override, bridge, element-overrides), then
 * css/tokens/frankendesk.css, then LogoLayerService's inline logo layer, then
 * css/token-overrides/frankendesk.css, then the generated
 * css/tokens/dark/frankendesk.css. These tests read those real files in that
 * order and resolve every value through the cascade:
 *
 *   - the set declares only deltas on its parent (`extends` in token-sets.json)
 *     and the page resolves every parent token through the chain,
 *     and agrees with the colours the bundle's own bridge derives from the
 *     Cunningham ramp, with one documented departure (the font stack);
 *   - its logo reaches the header: the file exists, the token file points at
 *     it, and the header rule resolves to it with no mask over it;
 *   - every foreground the set names reaches WCAG AA on the surface it sits on,
 *     in light mode and in both dark scopes (the OS-preference media block and
 *     the explicit `data-themes` block).
 *
 * The dark contrast tests were red on development: the footer had inverted to
 * #cbcbd6 under a #9e9e9e label (1.67:1), the hero title sat on its fill at
 * 1.01:1 and the links on the page at 3.00:1. The rest is a new guard.
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const SET_ID = 'frankendesk'
const MANIFEST = JSON.parse(read('token-sets.json'))
const ENTRY = MANIFEST.find((e) => e.id === SET_ID)
const PARENT = MANIFEST.find((e) => e.id === ENTRY.extends)
const BUNDLE = JSON.parse(read('design-systems.json')).find(
	(d) => d.id === ENTRY.design_system,
)

/** The v2 record (design-system screens-src/frankendesk/tokens/frankendesk-v2.css). */
const TRICOLORE = {
	'--nldesign-color-primary': '#000091',
	'--nldesign-color-primary-hover': '#1212ff',
	'--nldesign-color-primary-light': '#f5f5fe',
	'--nldesign-color-primary-light-hover': '#ececfe',
	'--nldesign-color-link': '#000091',
	'--nldesign-color-text': '#161616',
	'--nldesign-color-text-muted': '#666666',
	'--nldesign-color-border': '#dddddd',
	'--nldesign-color-border-dark': '#3a3a3a',
	'--nldesign-color-background-hover': '#eeeeee',
	'--nldesign-color-error': '#ce0500',
	'--nldesign-color-warning': '#b34000',
	'--nldesign-color-success': '#18753c',
	'--nldesign-color-info': '#0063cb',
	'--nldesign-color-focus': '#0a76f6',
	'--frankendesk-accent': '#e1000f',
	'--frankendesk-accent-text': '#c9191e',
	'--frankendesk-ground': '#f6f6f6',
}

/**
 * Custom properties declared on a top-level `:root` rule; a later one wins.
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
 * The two scopes of a generated dark file.
 *
 * @param {string} css The generated dark stylesheet.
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
			rule.parent.type === 'root'
			&& rule.selector.includes('data-themes*=dark')
		if (!inMedia && !isExplicit) {
			return
		}
		rule.walkDecls(/^--/, (d) => {
			;(inMedia ? media : explicit)[d.prop] = d.value.trim()
		})
	})
	return { media, explicit }
}

/**
 * The declarations of the first rule in a stylesheet whose selector list
 * contains `selector`, comments removed and `!important` dropped.
 *
 * @param {string} css The stylesheet.
 * @param {string} selector One selector of the list.
 * @return {Record<string, string>} Property to value.
 */
function ruleFor(css, selector) {
	let found = null
	postcss.parse(css).walkRules((rule) => {
		if (
			found === null
			&& rule.selectors.map((s) => s.trim()).includes(selector)
		) {
			found = {}
			rule.walkDecls((d) => {
				found[d.prop] = d.value.trim()
			})
		}
	})
	if (found === null) {
		throw new Error(`no ${selector} rule`)
	}
	return found
}

/**
 * Resolve a value's var() chain against a token map, as the cascade does. An
 * unknown variable takes its fallback; without one the test fails loudly.
 *
 * @param {string} value The declared value.
 * @param {Record<string, string>} tokens The token map.
 * @param {number} depth Recursion guard.
 * @return {string} The resolved value, whitespace collapsed.
 */
function resolve(value, tokens, depth = 0) {
	if (depth > 30) {
		throw new Error('var() chain too deep: ' + value)
	}
	const at = value.indexOf('var(')
	if (at === -1) {
		return value.replace(/\s+/g, ' ').trim()
	}
	let level = 1
	let k = at + 4
	let comma = -1
	while (k < value.length && level > 0) {
		if (value[k] === '(') {
			level++
		} else if (value[k] === ')') {
			level--
		} else if (value[k] === ',' && level === 1 && comma === -1) {
			comma = k
		}
		k++
	}
	const name = value.slice(at + 4, comma === -1 ? k - 1 : comma).trim()
	let replacement
	if (tokens[name] !== undefined) {
		replacement = resolve(tokens[name], tokens, depth + 1)
	} else if (comma !== -1) {
		replacement = resolve(value.slice(comma + 1, k - 1), tokens, depth + 1)
	} else {
		throw new Error('unresolved token ' + name)
	}
	return resolve(
		value.slice(0, at) + replacement + value.slice(k),
		tokens,
		depth + 1,
	)
}

/**
 * Parse a hex (3, 6 or 8 digits), rgb() or rgba() colour.
 *
 * @param {string} value The colour.
 * @return {number[]} [r, g, b, a].
 */
function rgba(value) {
	const v = value.trim()
	const hex = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i)
	if (hex) {
		let h = hex[1]
		if (h.length === 3) {
			h = [...h].map((c) => c + c).join('')
		}
		const n = (i) => parseInt(h.slice(i, i + 2), 16)
		return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1]
	}
	const fn = v.match(/^rgba?\(([^)]*)\)$/i)
	if (fn) {
		const p = fn[1]
			.split(/[\s,/]+/)
			.filter(Boolean)
			.map(Number)
		return [p[0], p[1], p[2], p[3] ?? 1]
	}
	throw new Error(`not a colour: "${value}"`)
}

/**
 * A colour painted over an opaque ground.
 *
 * @param {string} top The (possibly translucent) colour.
 * @param {string} ground The opaque colour under it.
 * @return {number[]} The painted [r, g, b].
 */
function over(top, ground) {
	const [r, g, b, a] = rgba(top)
	const under = rgba(ground)
	return [r, g, b].map((c, i) => c * a + under[i] * (1 - a))
}

/**
 * WCAG relative luminance.
 *
 * @param {number[]} rgb The colour.
 * @return {number} The luminance.
 */
function luminance(rgb) {
	const [r, g, b] = rgb.slice(0, 3).map((c) => {
		const s = c / 255
		return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
	})
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * WCAG contrast of a foreground painted on a background.
 *
 * @param {string} fg The foreground (may be translucent).
 * @param {string} bg The background.
 * @return {number} The ratio.
 */
function contrast(fg, bg) {
	const [hi, lo] = [luminance(over(fg, bg)), luminance(rgba(bg))].sort(
		(x, y) => y - x,
	)
	return (hi + 0.05) / (lo + 0.05)
}

const SET_CSS = read(`css/tokens/${SET_ID}.css`)
const PARENT_TOKENS = rootTokens(read(`css/tokens/${PARENT.id}.css`))
/** What the set's own file declares: its deltas on the parent. */
const OWN = rootTokens(SET_CSS)
/** What the page resolves: the parent's tokens, the set's own on top (TokenSetLayers). */
const SET = { ...PARENT_TOKENS, ...OWN }

/** The bundle's own :root layers, in the declared load order. */
const BUNDLE_TOKENS = Object.assign(
	{},
	...BUNDLE.stylesheets.map((s) => rootTokens(read(`css/${s}.css`))),
)

/**
 * LogoLayerService's inline layer for a set that ships `img/logos/<id>.svg`:
 * the absolute logo url plus the three header-logo variables, read from the
 * service's own source so a change there reaches this test.
 */
const LOGO_SERVICE = read('lib/Service/LogoLayerService.php')
const HEADER_LOGO_VARIABLES = (() => {
	const m = LOGO_SERVICE.match(
		/HEADER_LOGO_VARIABLES\s*=\s*((?:'[^']*'\s*\.?\s*)+);/,
	)
	if (!m) {
		throw new Error('HEADER_LOGO_VARIABLES not found in LogoLayerService')
	}
	const css = [...m[1].matchAll(/'([^']*)'/g)].map((x) => x[1]).join('')
	const vars = {}
	for (const decl of css.split(';')) {
		const [name, ...rest] = decl.split(':')
		if (name.trim().startsWith('--')) {
			vars[name.trim()] = rest.join(':').trim()
		}
	}
	return vars
})()
const LOGO_URL = `url(/custom_apps/thematiq/img/logos/${SET_ID}.svg)`
const LOGO_LAYER = { '--nldesign-logo-url': LOGO_URL, ...HEADER_LOGO_VARIABLES }

/** What a page with the set active resolves on `:root` in light mode. */
const LIGHT = {
	// The page itself: the manifest's background, which is also what the dark
	// generator falls back to when a set declares none.
	'--nldesign-color-background': ENTRY.theming.background_color,
	...BUNDLE_TOKENS,
	...SET,
	...LOGO_LAYER,
}
const DARK_FILE = darkScopes(read(`css/tokens/dark/${SET_ID}.css`))
const SCOPES = [
	['light', LIGHT],
	['dark (OS preference)', { ...LIGHT, ...DARK_FILE.media }],
	['dark (explicit choice)', { ...LIGHT, ...DARK_FILE.explicit }],
]

/**
 * Every foreground the set names, on the surface it sits on. All are text, so
 * all take the 4.5:1 of normal-size text; the footer's 13px headings and legal
 * line leave no room for the large-text 3:1.
 */
const TEXT_PAIRS = [
	['--nldesign-color-text', '--nldesign-color-background'],
	['--nldesign-color-link', '--nldesign-color-background'],
	['--nldesign-color-link-hover', '--nldesign-color-background'],
	['--nldesign-color-primary-text', '--nldesign-color-primary'],
	['--nldesign-color-header-text', '--nldesign-color-header-background'],
	['--nldesign-nav-link-color', '--nldesign-color-nav-background'],
	['--nldesign-hero-title-color', '--nldesign-color-primary'],
	['--nldesign-hero-body-color', '--nldesign-color-primary'],
	['--frankendesk-card-heading-color', '--frankendesk-card-background'],
	['--frankendesk-card-body-color', '--frankendesk-card-background'],
	['--nldesign-color-footer-text', '--nldesign-color-footer-background'],
	['--frankendesk-footer-wordmark-color', '--nldesign-color-footer-background'],
	['--frankendesk-footer-brand-color', '--nldesign-color-footer-background'],
	['--frankendesk-footer-heading-color', '--nldesign-color-footer-background'],
	['--frankendesk-footer-link-color', '--nldesign-color-footer-background'],
	['--frankendesk-footer-legal-color', '--nldesign-color-footer-background'],
	['--frankendesk-footer-legal-link-color', '--nldesign-color-footer-background'],
	['--frankendesk-footer-social-color', '--nldesign-color-footer-background'],
]

describe('La Frankendesk is the lasuite structure in the tricolore palette', () => {
	it('names lasuite as its parent and runs on the same design system', () => {
		expect(ENTRY.extends).toBe('lasuite')
		expect(ENTRY.design_system).toBe('lasuite')
		expect(PARENT.design_system).toBe(ENTRY.design_system)
		expect(BUNDLE, 'design-systems.json ships lasuite').toBeTruthy()
	})

	it('declares only deltas: no token repeats its parent at the parent value', () => {
		// `extends` loads tokens/lasuite first, so a repeated parent value is
		// noise that hides what the set actually changes.
		// The header and navigation fills stay declared: the converter repair
		// reads the set's own file and derives the header text from them.
		const KEPT = [
			'--nldesign-color-header-background',
			'--nldesign-color-nav-background',
		]
		const repeated = Object.entries(OWN)
			.filter(([name]) => !KEPT.includes(name))
			.filter(
				([name, value]) =>
					PARENT_TOKENS[name]?.toLowerCase() === value.toLowerCase(),
			)
			.map(([name]) => name)
		expect(repeated).toEqual([])
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-set-carries-every-lasuite-token
	it('resolves every token of its parent, from the chain or in its own colours', () => {
		const missing = Object.keys(PARENT_TOKENS).filter(
			(name) => SET[name] === undefined,
		)
		expect(missing).toEqual([])
	})

	it('wears the tricolore record', () => {
		const off = Object.entries(TRICOLORE)
			.filter(([name, hex]) => SET[name]?.toLowerCase() !== hex)
			.map(([name, hex]) => `${name}: record ${hex}, set ${SET[name]}`)
		expect(off).toEqual([])
		expect(ENTRY.theming.primary_color.toLowerCase()).toBe('#000091')
		expect(ENTRY.theming.background_color.toLowerCase()).toBe('#f6f6f6')
	})

	it('redirects the lasuite ramp so the bundle bridge derives the tricolore', () => {
		// bridge.css paints Nextcloud's --color-primary* from the brand ramp
		// with !important; the set redirects the ramp, so the bridge's own
		// mappings resolve to the set's colours.
		const page = { ...BUNDLE_TOKENS, ...SET }
		const disagree = Object.keys(BUNDLE_TOKENS)
			.filter((name) =>
				/^--nldesign-color-(primary|text|header|nav|border|link)/.test(name),
			)
			.filter((name) => SET[name] !== undefined)
			// The bridge reads the dark border from the muted step (gray-500);
			// the record draws it in the text grey #3a3a3a, which the set
			// declares itself and which wins because the set loads later.
			.filter((name) => name !== '--nldesign-color-border-dark')
			.map((name) => [name, resolve(BUNDLE_TOKENS[name], page)])
			.filter(
				([name, bridge]) => bridge.toLowerCase() !== SET[name].toLowerCase(),
			)
			.map(([name, bridge]) => `${name}: bridge ${bridge}, set ${SET[name]}`)
		expect(disagree).toEqual([])
		expect(resolve('var(--lasuite-color-brand-650)', page)).toBe('#000091')
		expect(resolve('var(--lasuite-color-brand-550)', page)).toBe('#000091')
	})

	it('sets every corner square', () => {
		for (const name of Object.keys(SET).filter((n) =>
			/^--nldesign-border-radius/.test(n),
		)) {
			expect(SET[name], name).toBe('0')
		}
		expect(SET['--lasuite-border-radius']).toBe('0')
	})

	it('sets body copy in self-hosted Public Sans and never names Marianne', () => {
		for (const name of [
			'--nldesign-font-family',
			'--nldesign-body-font-family',
			'--lasuite-font-family',
		]) {
			expect(SET[name].split(',')[0].trim()).toBe("'Public Sans'")
			expect(SET[name]).not.toMatch(/marianne/i)
		}
		const override = read(`css/token-overrides/${SET_ID}.css`)
		for (const weight of [400, 500, 700]) {
			const file = `css/fonts/public-sans-latin-${weight}-normal.woff2`
			expect(fs.existsSync(path.join(ROOT, file)), file).toBe(true)
			expect(override).toContain(
				`../fonts/public-sans-latin-${weight}-normal.woff2`,
			)
		}
	})

	it('declares the portal surfaces the spec names (card radius, card body colour, footer)', () => {
		// The spec scenario "The delta declares the portal surfaces".
		expect(SET['--frankendesk-card-radius']).toBe('0')
		expect(SET['--frankendesk-card-body-color'].toLowerCase()).toBe('#666666')
		expect(SET['--nldesign-color-footer-background'].toLowerCase()).toBe(
			'#161616',
		)
	})

	it('paints a white header and a dark footer in light mode', () => {
		expect(
			luminance(rgba(SET['--nldesign-color-header-background'])),
		).toBeGreaterThan(0.9)
		expect(
			luminance(rgba(SET['--nldesign-color-footer-background'])),
		).toBeLessThan(0.05)
	})
})

describe('the La Frankendesk logo reaches the header', () => {
	it('ships the file the manifest names, listed in img/ICONS.md', () => {
		expect(ENTRY.theming.logo).toBe(`img/logos/${SET_ID}.svg`)
		const svg = read(ENTRY.theming.logo)
		expect(svg).toMatch(/^<svg[\s>]/)
		expect(read('img/ICONS.md')).toMatch(new RegExp(`^- ${SET_ID}$`, 'm'))
	})

	it('points --nldesign-logo-url at that file, relative to css/tokens/', () => {
		const m = SET['--nldesign-logo-url'].match(/^url\(['"]?([^'")]+)['"]?\)$/)
		expect(m).toBeTruthy()
		const target = path.normalize(path.join('css/tokens', m[1]))
		expect(target).toBe(path.normalize(ENTRY.theming.logo))
	})

	it('is the file LogoLayerService looks for first', () => {
		expect(LOGO_SERVICE).toContain("'img/logos/' . $name . '.' . $extension")
		expect(LOGO_SERVICE).toMatch(/\['svg',/)
	})

	it.each([
		[
			'the shared lasuite element overrides',
			'css/systems/lasuite/element-overrides.css',
		],
		[
			'its own token override, which loads after them',
			`css/token-overrides/${SET_ID}.css`,
		],
	])('shows the logo unmasked through %s', (_label, file) => {
		const rule = ruleFor(read(file), '#header .logo')
		const strip = (v) => v.replace(/\s*!important\s*$/, '')
		expect(resolve(strip(rule['background-image']), LIGHT)).toBe(LOGO_URL)
		expect(resolve(strip(rule.mask), LIGHT)).toBe('none')
		expect(resolve(strip(rule['-webkit-mask']), LIGHT)).toBe('none')
		expect(resolve(strip(rule['background-color']), LIGHT)).toBe('transparent')
	})
})

describe('the La Frankendesk dark logo (thematiq#1021)', () => {
	// v2 "tricolore": the light logo's wordmark is bleu France #000091, which
	// vanishes on the dark bar (#1e1e1e). The dark logo is the board's white
	// variant (logo-wit): a white wordmark, the frames in their dark tones.
	const DARK_HEADER = '#1e1e1e'
	const LIGHT_INK_BOARD = '#000091'
	const svgColours = (svg, attr = '(?:fill|stroke)') =>
		[...svg.matchAll(new RegExp(`${attr}="(#[0-9a-f]{3,8})"`, 'gi'))].map((m) =>
			m[1].toLowerCase(),
		)
	const stripComments = (svg) => svg.replace(/<!--[\s\S]*?-->/g, '')

	it('names a dark logo in the manifest, shipped and listed in img/ICONS.md', () => {
		expect(ENTRY.theming.logo_dark).toBe(`img/logos/${SET_ID}-dark.svg`)
		expect(read(ENTRY.theming.logo_dark)).toMatch(/^<svg[\s>]/)
		expect(read('img/ICONS.md')).toMatch(new RegExp(`^- ${SET_ID}-dark$`, 'm'))
	})

	it('draws every ink of the dark logo at 3:1 or more on the dark header and the dark login page', () => {
		// #1e1e1e is the dark card colour, drawn as the inner frame's ground;
		// it is a cut-out, not an ink. #161616 is the stitch and the bolts'
		// edge, drawn ON the rouge frame and the gold bolts, never on the page.
		const DARK_PAGE = '#161616'
		const CUT = '#1e1e1e'
		const STITCH = '#161616'
		const light = svgColours(read(ENTRY.theming.logo), 'fill')
		const dark = svgColours(read(ENTRY.theming.logo_dark))
		expect(light).toContain(LIGHT_INK_BOARD)
		expect(svgColours(read(ENTRY.theming.logo_dark), 'fill')).not.toContain(
			LIGHT_INK_BOARD,
		)
		expect(svgColours(read(ENTRY.theming.logo_dark), 'fill')).not.toContain(
			STITCH,
		)
		const inks = [...new Set(dark)].filter(
			(colour) => colour !== CUT && colour !== STITCH,
		)
		expect(inks.length).toBeGreaterThan(0)
		for (const ink of inks) {
			expect(
				contrast(ink, DARK_HEADER),
				ink + ' on the header',
			).toBeGreaterThanOrEqual(3)
			expect(
				contrast(ink, DARK_PAGE),
				ink + ' on the page',
			).toBeGreaterThanOrEqual(3)
		}
		expect(stripComments(read(ENTRY.theming.logo_dark))).toMatch(
			/aria-label="La Frankendesk"/,
		)
	})

	// The dark file spells the path as the light file does, relative to
	// css/tokens/, not to its own css/tokens/dark/: a relative url() in an
	// unregistered custom property resolves where the var() is used, so the
	// two must agree or the dark logo lands one directory too high.
	it('is declared by both scopes of the generated dark variant', () => {
		for (const scope of [DARK_FILE.media, DARK_FILE.explicit]) {
			const m = (scope['--nldesign-logo-url'] ?? '').match(
				/^url\(['"]?([^'")]+)['"]?\)$/,
			)
			expect(m, 'the dark file declares --nldesign-logo-url').toBeTruthy()
			expect(path.normalize(path.join('css/tokens', m[1]))).toBe(
				path.normalize(ENTRY.theming.logo_dark),
			)
		}
	})

	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-dark-logo-reads-on-dark
	it('draws every fill but the cut-out at 3:1 or more on #141414, #1e1e1e and #161616', () => {
		// The spec's three dark grounds: the dark page, the dark bar and card,
		// and the DSFR dark ground. #1e1e1e is the inner frame's cut-out, the
		// ground showing through, so it is not an ink to measure.
		const fills = [
			...new Set(svgColours(read(ENTRY.theming.logo_dark), 'fill')),
		].filter((colour) => colour !== '#1e1e1e')
		expect(fills.length).toBeGreaterThan(0)
		for (const ground of ['#141414', '#1e1e1e', '#161616']) {
			for (const fill of fills) {
				expect(
					contrast(fill, ground),
					`${fill} on ${ground}`,
				).toBeGreaterThanOrEqual(3)
			}
		}
	})

	it('follows the <set>-dark name LogoLayerService looks for, for every set', () => {
		for (const set of MANIFEST.filter((e) => e.theming?.logo_dark)) {
			expect(set.theming.logo_dark).toBe(`img/logos/${set.id}-dark.svg`)
		}
	})
})

describe('La Frankendesk reaches WCAG AA', () => {
	// @spec openspec/specs/frankendesk-token-set/spec.md#scenario-the-surfaces-reach-aa-in-light-and-dark
	it('declares the same dark values in both dark scopes', () => {
		expect(DARK_FILE.media).toEqual(DARK_FILE.explicit)
		expect(Object.keys(DARK_FILE.media).length).toBeGreaterThan(0)
	})

	for (const [scope, tokens] of SCOPES) {
		it.each(TEXT_PAIRS)(`${scope}: %s on %s clears 4.5:1`, (fg, bg) => {
			const f = resolve(`var(${fg})`, tokens)
			const b = resolve(`var(${bg})`, tokens)
			const ratio = contrast(f, b)
			expect(
				ratio,
				`${f} on ${b} = ${ratio.toFixed(2)}:1`,
			).toBeGreaterThanOrEqual(4.5)
		})
	}

	it('keeps the footer a dark band in dark mode instead of inverting it', () => {
		for (const [, tokens] of SCOPES.slice(1)) {
			const footer = resolve('var(--nldesign-color-footer-background)', tokens)
			expect(luminance(rgba(footer))).toBeLessThan(0.05)
		}
	})
})
