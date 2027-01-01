/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The two conditional stylesheets behind the layout options.
 *
 * css/workplace-layout.css gives any theme a light top bar. It may be turned
 * on for a set that was drawn with a coloured one, in the light and in the
 * dark, so it must take its colours from the scheme and write none itself.
 *
 * css/brand-stripe.css draws three bands from tokens. The stops are computed
 * in CSS from unitless ratios; the test resolves the same arithmetic from the
 * stylesheet's own expressions, with Zuiddrecht's tokens and with none.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 * @spec openspec/specs/brand-stripe/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

/**
 * Every rule of a stylesheet as `{selectors, decls}`.
 *
 * @param {string} rel The stylesheet, relative to the repository.
 * @return {Array<{selectors: Array<string>, decls: Record<string, string>}>} The rules.
 */
function rulesOf(rel) {
	const rules = []
	postcss.parse(read(rel)).walkRules((rule) => {
		const decls = {}
		rule.walkDecls((d) => {
			decls[d.prop] = (d.value + (d.important ? ' !important' : '')).replace(
				/\s+/g,
				' ',
			)
		})
		rules.push({ selectors: rule.selectors.map((s) => s.trim()), decls })
	})
	return rules
}

/**
 * Resolve `var()` and `calc()` in a value the way a browser would, for the
 * unitless arithmetic the stripe uses.
 *
 * @param {string} value The declared value.
 * @param {Record<string, string>} vars The custom properties in scope.
 * @return {string} The value with every `var()` substituted.
 */
function substitute(value, vars) {
	let out = value
	for (let pass = 0; pass < 20 && out.includes('var('); pass++) {
		out = out.replace(
			/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g,
			(_, name, fallback) => {
				if (vars[name] !== undefined) {
					return vars[name]
				}
				if (fallback === undefined) {
					throw new Error('unresolved ' + name)
				}
				return fallback.trim()
			},
		)
	}
	return out
}

/**
 * Evaluate a `calc()` expression that ends in `* 100%`, as a percentage.
 *
 * @param {string} expression The substituted value.
 * @return {number} The percentage.
 */
function percentage(expression) {
	const arithmetic = expression.replace(/calc/g, '').replace(/100%/, '100')
	if (/^[\d\s+\-*/().]+$/.test(arithmetic) === false) {
		throw new Error('not arithmetic: ' + arithmetic)
	}
	return Number(Function('"use strict"; return (' + arithmetic + ')')())
}

describe('workplace layout: the light top bar', () => {
	const rules = rulesOf('css/workplace-layout.css')

	it('starts with the rule on the top bar, which leaves the login page alone, then the login watermark', () => {
		expect(rules[1].selectors).toEqual(['body#body-login::before'])
		for (const selector of rules[0].selectors) {
			expect(selector).toMatch(
				/^:where\(body:not\(#body-login\)\) (header)?#header$/,
			)
		}
	})

	it('writes no colour literal anywhere in the sheet', () => {
		// The sheet may be turned on for any set, in the light and in the dark,
		// so every colour comes from the scheme or from a token.
		for (const rule of rules) {
			for (const [prop, value] of Object.entries(rule.decls)) {
				expect(
					/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(value),
					rule.selectors.join(', ') + ' { ' + prop + ': ' + value + ' }',
				).toBe(false)
			}
		}
	})

	it("paints the bar with the scheme's main background and writes no colour of its own", () => {
		const decls = rules[0].decls
		expect(decls['background-color']).toBe(
			'var(--nldesign-component-header-background-color, var(--color-main-background)) !important',
		)
		for (const [prop, value] of Object.entries(decls)) {
			expect(
				/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(value),
				prop + ': ' + value,
			).toBe(false)
		}
	})

	it('hands every header variable a design system reads the main text and background', () => {
		const decls = rules[0].decls
		// Nextcloud's own header rules.
		expect(decls['--color-background-plain-text']).toBe(
			'var(--nldesign-component-header-color, var(--color-main-text))',
		)
		expect(decls['--background-image-invert-if-bright']).toBe(
			'var(--background-invert-if-bright)',
		)
		// The NL Design sheets.
		expect(decls['--nldesign-color-header-background']).toBe(
			'var(--color-main-background)',
		)
		expect(decls['--nldesign-color-header-text']).toBe('var(--color-main-text)')
		expect(decls['--nldesign-header-icon-filter']).toBe(
			'var(--background-invert-if-bright)',
		)
	})

	it('reads only header tokens the NL Design sheets really read', () => {
		// The control for the test above: a token nothing reads would make the
		// redeclaration decoration.
		const sheets = ['theme.css', 'element-overrides.css']
			.map((file) => read('css/systems/nldesign/' + file))
			.join('\n')
		for (const token of [
			'--nldesign-color-header-background',
			'--nldesign-color-header-text',
			'--nldesign-header-icon-filter',
		]) {
			expect(
				sheets.includes('var(' + token)
					|| sheets.includes(token + ',')
					|| sheets.includes(token + ')'),
				token,
			).toBe(true)
		}
	})
})

describe('workplace layout: the login watermark', () => {
	const watermark = rulesOf('css/workplace-layout.css')[1].decls

	// @spec openspec/specs/workplace-layout/spec.md#scenario-a-set-without-a-watermark-draws-nothing
	it('draws nothing for a set that names no image', () => {
		expect(watermark['background-image']).toBe(
			'var(--nldesign-login-watermark-image, none)',
		)
	})

	it('is faint, fixed in the bottom corner, and takes no pointer events', () => {
		expect(watermark.content).toBe("''")
		expect(watermark.opacity).toBe(
			'var(--nldesign-login-watermark-opacity, 0.07)',
		)
		expect(watermark.position).toBe('fixed')
		expect(watermark['inset-inline-end']).toBeDefined()
		expect(watermark.bottom).toBeDefined()
		expect(watermark['pointer-events']).toBe('none')
	})

	it('is drawn as NcLogin draws it: 720px high, 90px and 120px past the corner', () => {
		// 720 / 90 / 120 on a 1440 by 900 window: the height is min(720px, 80vmin),
		// the offsets are 12.5% and 16.67% of it.
		expect(watermark['--thematiq-watermark-height']).toContain(
			'min(720px, 80vmin)',
		)
		expect(watermark.height).toBe('var(--thematiq-watermark-height)')
		expect(watermark['inset-inline-end']).toBe(
			'calc(var(--thematiq-watermark-height) * -0.125)',
		)
		expect(watermark.bottom).toBe(
			'calc(var(--thematiq-watermark-height) * -0.1667)',
		)
	})

	it('is named by Baarn, Common Ground, Conduction 2026, Office EU, Proxy Services, Zuiddrecht, its four demo schools and Zuidwaard only among the shipped sets', () => {
		const dir = path.join(ROOT, 'css/tokens')
		const namers = fs
			.readdirSync(dir)
			.filter((file) => file.endsWith('.css'))
			.filter((file) =>
				fs
					.readFileSync(path.join(dir, file), 'utf8')
					.includes('--nldesign-login-watermark-image'),
			)
		expect(namers.sort()).toEqual([
			'baarn.css',
			'commonground.css',
			'conduction-new.css',
			'esdoornveen.css',
			'officeeu.css',
			'proxyservices.css',
			'vaartveld.css',
			'warmtepompacademie.css',
			'wilgenboom.css',
			'zeeland.css',
			'zuiddrecht.css',
			'zuidwaard.css',
		])
	})
})

/**
 * Every stylesheet a design system ships, as `[name, rules]`.
 *
 * @return {Array<[string, Array<{selectors: Array<string>, decls: Record<string, string>}>]>} The sheets.
 */
function systemSheets() {
	const sheets = []
	const systems = path.join(ROOT, 'css/systems')
	for (const system of fs.readdirSync(systems)) {
		for (const file of fs.readdirSync(path.join(systems, system))) {
			if (file.endsWith('.css') === true) {
				const name = system + '/' + file
				sheets.push([name, rulesOf('css/systems/' + name)])
			}
		}
	}
	return sheets
}

/**
 * Specificity of a selector as [ids, classes, elements]. `:where()` counts
 * for nothing.
 *
 * @param {string} selector A selector.
 * @return {Array<number>} The three counts.
 */
function specificity(selector) {
	const bare = selector.replace(/:where\([^()]*(?:\([^()]*\)[^()]*)*\)/g, '')
	const ids = (bare.match(/#[\w-]+/g) || []).length
	const classes = (bare.match(/\.[\w-]+|\[[^\]]*\]/g) || []).length
	const elements = (bare.match(/(^|[\s>+~])[a-z][\w-]*|::[\w-]+/g) || []).length
	return [ids, classes, elements]
}

describe('brand stripe', () => {
	const rules = rulesOf('css/brand-stripe.css')
	const stripe = rules[0].decls
	const HEADER = ':where(body:not(#body-login)) #header::after'
	const LOGIN = "#body-login div[class*='login-box__wrapper']::before"

	// @spec openspec/specs/brand-stripe/spec.md#scenario-a-set-names-none
	it('is one shared rule for the top bar and the login card, plus where each one sits', () => {
		expect(rules.length).toBe(4)
		expect([...rules[0].selectors].sort()).toEqual([LOGIN, HEADER].sort())
		expect(rules[1]).toEqual({ selectors: [HEADER], decls: { bottom: '0' } })
		expect(rules[2]).toEqual({
			selectors: [LOGIN],
			decls: {
				top: '0',
				height: 'var(--nldesign-login-brand-stripe-height, var(--nldesign-brand-stripe-height, 4px))',
				'background-image':
					'var(--nldesign-login-brand-stripe-image, var(--thematiq-stripe-image))',
			},
		})
		expect(stripe['background-image']).toBe('var(--thematiq-stripe-image)')
		expect(stripe['pointer-events']).toBe('none')
		expect(stripe.position).toBe('absolute')
		expect(stripe.height).toBe('var(--nldesign-brand-stripe-height, 4px)')
	})

	it('hands the same tokens to the component library, with the same fallbacks', () => {
		// CnBrandStripe in nextcloud-vue reads `--cn-brand-stripe-*` and knows
		// no theme. Without this rule a portal header drew one primary band
		// next to a top bar in three.
		expect(rules[3].selectors).toEqual([':root'])
		const handed = rules[3].decls
		for (const n of [1, 2, 3]) {
			expect(handed['--cn-brand-stripe-ratio-' + n]).toBe(
				'var(--nldesign-brand-stripe-ratio-' + n + ', 1)',
			)
			expect(handed['--cn-brand-stripe-color-' + n]).toContain(
				'--nldesign-brand-stripe-color-' + n,
			)
		}
		expect(handed['--cn-brand-stripe-height']).toBe(stripe.height)
		// The motif and its dark-band variant, with no fallback, so a set that
		// names no image keeps the component's three bands
		// (openspec/changes/brand-motif-on-portals).
		expect(handed['--cn-brand-stripe-image']).toBe(
			'var(--nldesign-brand-stripe-image)',
		)
		expect(handed['--cn-brand-stripe-image-inverse'].replace(/\s+/g, ' ')).toBe(
			'var(--nldesign-brand-stripe-image-inverse, var(--nldesign-brand-stripe-image))',
		)
		expect(Object.keys(handed).length).toBe(9)
	})

	it('is really drawn: content and display are declared, and important', () => {
		// The defect this guards: the stripe once declared a plain
		// `content: ''`. The NL Design and La Suite sheets switch the header's
		// pseudo-elements off with `!important`, so the stripe computed its
		// height and its gradient and was never rendered.
		expect(stripe.content).toBe("'' !important")
		expect(stripe.display).toBe('block !important')
	})

	it('outranks every design system rule that switches the header pseudo-element off', () => {
		const resets = []
		for (const [name, sheet] of systemSheets()) {
			for (const rule of sheet) {
				if (/none/.test(rule.decls.content || '') === false) {
					continue
				}
				for (const selector of rule.selectors) {
					if (/#header::after$/.test(selector)) {
						resets.push({ from: name, selector })
					}
				}
			}
		}

		// The control: the resets exist. Without them this test proves nothing.
		expect(resets.map((reset) => reset.from).sort()).toEqual([
			'lasuite/element-overrides.css',
			'nldesign/element-overrides.css',
		])
		// Equal specificity is enough: this sheet loads after theirs.
		expect(specificity(HEADER)).toEqual([1, 0, 1])
		for (const reset of resets) {
			expect(specificity(reset.selector), reset.selector).toEqual([1, 0, 1])
		}
	})

	it('uses a login pseudo-element no design system stylesheet claims', () => {
		// The login card's own two pseudo-elements carry the ribbon and the
		// logo, so the stripe uses the inner wrapper's `::before`.
		const claimed = []
		for (const [name, sheet] of systemSheets()) {
			for (const rule of sheet) {
				if (
					rule.selectors.some((selector) =>
						/login-box__wrapper[^\s]*::?(before|after)$/.test(selector),
					)
				) {
					claimed.push(name)
				}
			}
		}
		expect(claimed).toEqual([])
	})

	/**
	 * The two stops and the three colours, for a set's tokens.
	 *
	 * @param {Record<string, string>} tokens The set's stripe tokens.
	 * @return {{stops: Array<number>, colours: Array<string>, height: string}} What the stripe resolves to.
	 */
	function resolve(tokens) {
		const vars = { ...tokens }
		for (const [prop, value] of Object.entries(stripe)) {
			if (prop.startsWith('--thematiq-stripe-')) {
				vars[prop] = substitute(value, vars)
			}
		}
		return {
			stops: [
				percentage(vars['--thematiq-stripe-stop-1']),
				percentage(vars['--thematiq-stripe-stop-2']),
			],
			colours: [1, 2, 3].map((n) => vars['--thematiq-stripe-color-' + n]),
			height: substitute(stripe.height, vars),
		}
	}

	it('draws Zuiddrecht as red to 60%, blue to 90%, red to the end, 5px high', () => {
		const tokens = {}
		postcss
			.parse(read('css/tokens/zuiddrecht.css'))
			.walkDecls(/^--nldesign-brand-stripe-/, (d) => {
				tokens[d.prop] = d.value.trim()
			})
		expect(Object.keys(tokens).length).toBe(7)

		const resolved = resolve(tokens)
		expect(resolved.stops[0]).toBeCloseTo(60, 6)
		expect(resolved.stops[1]).toBeCloseTo(90, 6)
		expect(resolved.colours).toEqual(['#CC0000', '#3669A5', '#CC0000'])
		expect(resolved.height).toBe('5px')
	})

	it('draws three equal bands in the primary colours, 4px high, for a set with no stripe tokens', () => {
		const resolved = resolve({
			'--color-primary-element': 'PRIMARY',
			'--color-primary-element-hover': 'HOVER',
		})
		expect(resolved.stops[0]).toBeCloseTo(100 / 3, 6)
		expect(resolved.stops[1]).toBeCloseTo(200 / 3, 6)
		expect(resolved.colours).toEqual(['PRIMARY', 'HOVER', 'PRIMARY'])
		expect(resolved.height).toBe('4px')
	})

	it('gives each band a hard edge: both neighbours share the stop', () => {
		const gradient = stripe['--thematiq-stripe-image']
		expect(gradient).toContain(
			'var(--thematiq-stripe-color-1) 0 var(--thematiq-stripe-stop-1)',
		)
		expect(gradient).toContain(
			'var(--thematiq-stripe-color-2) var(--thematiq-stripe-stop-1) var(--thematiq-stripe-stop-2)',
		)
		expect(gradient).toContain(
			'var(--thematiq-stripe-color-3) var(--thematiq-stripe-stop-2) 100%',
		)
	})
})

describe('the brand stripe: a motif of its own', () => {
	/**
	 * @spec openspec/specs/school-token-sets/spec.md#requirement-a-set-may-draw-its-motif-in-the-brand-stripe
	 */
	it('draws a set image in place of the three bands, and the bands without one', () => {
		const sheet = postcss.parse(read('css/brand-stripe.css'))
		let image = null
		sheet.walkDecls('--thematiq-stripe-image', (d) => {
			image = d.value.replace(/\s+/g, ' ').trim()
		})
		expect(
			image.startsWith('var(--nldesign-brand-stripe-image, linear-gradient('),
		).toBe(true)
	})

	/**
	 * @spec openspec/changes/login-brand-stripe-own/specs/brand-stripe/spec.md
	 */
	// @spec openspec/specs/brand-stripe/spec.md#scenario-a-set-names-a-login-stripe
	it("lets the login card wear a stripe of its own, the bar's stripe without one", () => {
		const sheet = postcss.parse(read('css/brand-stripe.css'))
		const login = []
		sheet.walkRules((rule) => {
			if (
				rule.selector
				=== "#body-login div[class*='login-box__wrapper']::before"
			) {
				rule.walkDecls((d) => login.push([d.prop, d.value]))
			}
		})
		expect(Object.fromEntries(login)).toMatchObject({
			'background-image':
				'var(--nldesign-login-brand-stripe-image, var(--thematiq-stripe-image))',
			height: 'var(--nldesign-login-brand-stripe-height, var(--nldesign-brand-stripe-height, 4px))',
		})
		const baarn = read('css/tokens/baarn.css')
		expect(baarn).toContain(
			'--nldesign-login-brand-stripe-image: linear-gradient(90deg, #E0AD10 0 60%, #1A7ABF 60% 90%, #E0AD10 90%);',
		)
		expect(baarn).toContain('--nldesign-login-brand-stripe-height: 5px;')
	})
})

describe('the layout stylesheets are off unless asked for', () => {
	it('no design system lists them, so only the option loads them', () => {
		const systems = JSON.parse(read('design-systems.json'))
		const listed = systems.flatMap((system) =>
			(system.stylesheets || []).filter((sheet) =>
				/workplace-layout|brand-stripe|navigation-width|navigation-active-soft|navigation-active-rail|login-watermark-off/.test(
					sheet,
				),
			),
		)
		expect(listed).toEqual([])
	})

	it('only the Rijkshuisstijl, La Frankendesk, Conduction 2026, its Northwind demo, Zuiddrecht, its four demo schools, KVK, Baarn, Zuidwaard, Common Ground, Office EU and Proxy Services carry layout defaults among the shipped sets', () => {
		const carriers = JSON.parse(read('token-sets.json'))
			.filter((entry) => entry.layout !== undefined)
			.map((entry) => entry.id)
		expect(carriers).toEqual([
			'rijkshuisstijl',
			'frankendesk',
			'conduction-new',
			'northwind',
			'zuiddrecht',
			'wilgenboom',
			'vaartveld',
			'esdoornveen',
			'warmtepompacademie',
			'kvk',
			'baarn',
			'zeeland',
			'zuidwaard',
			'commonground',
			'officeeu',
			'proxyservices',
		])
	})
})

/**
 * The rules of a sheet whose selector list contains `needle`.
 *
 * @param {Array<{selectors: Array<string>, decls: Record<string, string>}>} rules The sheet.
 * @param {string} needle Part of a selector.
 * @return {Array<{selectors: Array<string>, decls: Record<string, string>}>} The matches.
 */
function withSelector(rules, needle) {
	// Prettier breaks a long selector over several lines; compare it flat.
	return rules.filter((rule) =>
		rule.selectors.some((selector) =>
			selector.replace(/\s+/g, ' ').includes(needle),
		),
	)
}

describe('workplace layout: the login page and the guest pages', () => {
	// @spec openspec/specs/workplace-layout/spec.md
	const rules = rulesOf('css/workplace-login.css')

	// @spec openspec/specs/workplace-layout/spec.md#scenario-the-403-page
	it("hides every guest page's big icon, so no empty white box sits above the title", () => {
		const [icon] = withSelector(rules, '.body-login-container > .icon-big')
		expect(icon.decls.display).toBe('none !important')
	})

	it("keeps the NL Design card background off a guest page's big icon", () => {
		const theme = rulesOf('css/systems/nldesign/theme.css')
		const [card] = withSelector(theme, '.body-login-container > div')
		expect(card.selectors.join()).toContain(
			'.body-login-container > div:not(.icon-big)',
		)
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-the-logo-moves-above-the-card
	it("shows Nextcloud's own guest logo above the card, 56px high, with the set's logo in it", () => {
		const [logo] = withSelector(rules, '#header.header-guest .logo')
		expect(logo.decls.display).toBe('block !important')
		expect(logo.decls.height).toBe('56px !important')
		expect(logo.decls['background-image']).toBe(
			'var(--nldesign-logo-url, var(--image-logo)) !important',
		)
		const [header] = withSelector(rules, 'body#body-login #header.header-guest')
		expect(header.decls.display).toBe('block !important')
	})

	it('gives the login logo its own wordmark-wide box, never a width taken from the header', () => {
		const [logo] = withSelector(rules, '#header.header-guest .logo')
		expect(logo.decls.width).toBe(
			'min(var(--thematiq-login-logo-width, 320px), calc(100vw - 32px)) !important',
		)
		expect(logo.decls['max-width']).toBe('none !important')
		expect(logo.decls['background-size']).toBe('contain !important')
		const header = rules.find(
			(rule) =>
				rule.selectors.join() === 'body#body-login #header.header-guest'
				&& rule.decls['align-self'] !== undefined,
		)
		expect(header.decls['align-self']).toBe('stretch !important')
		expect(header.decls.width).toBe('100% !important')
	})

	it("draws a guest page's card with the set's login radius", () => {
		const container = withSelector(
			rules,
			'.guest-content .body-login-container',
		).find((rule) => rule.decls['border-radius'] !== undefined)
		expect(container.decls['border-radius']).toBe(
			'var(--nldesign-component-login-box-border-radius, var(--border-radius-container-large)) !important',
		)
	})

	it('retires the in-card stamp and the room the NL Design sheet keeps for it', () => {
		const [stamp] = withSelector(rules, '.guest-box.login-box::after')
		expect(stamp.decls.display).toBe('none !important')
		// The lint strip (rijkshuisstijl) goes too, inside the card only.
		const [card] = rules.filter(
			(rule) =>
				rule.selectors.join() === 'body#body-login .guest-box.login-box',
		)
		expect(card.decls['--nldesign-size-lint']).toBe('0px')
		expect(card.decls['--nldesign-size-lint-height']).toBe('0px')
		const [wrapper] = withSelector(rules, "div[class*='login-box__wrapper']")
		expect(wrapper.decls['padding-top']).toBe(
			'var(--nldesign-brand-stripe-height, 0px) !important',
		)
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-the-card-is-a-workplace-card
	it('draws the card 420px wide with a hairline, the container radius and the card shadow colour', () => {
		const [card] = rules.filter(
			(rule) =>
				rule.selectors.join() === 'body#body-login .guest-box.login-box',
		)
		expect(card.decls.width).toBe('min(420px, 100%) !important')
		expect(card.decls.border).toBe(
			'1px solid var(--nldesign-component-login-box-border-color, var(--color-border)) !important',
		)
		expect(card.decls['border-radius']).toBe(
			'var(--nldesign-component-login-box-border-radius, var(--border-radius-container-large)) !important',
		)
		expect(card.decls['box-shadow']).toBe(
			'0 2px 12px var(--nldesign-login-card-shadow-color, var(--nldesign-component-content-card-shadow-color, transparent)) !important',
		)
	})

	it('titles the card at 24px and sizes the controls at 44px with a 1px edge', () => {
		const [title] = withSelector(rules, '.login-form__headline')
		expect(title.decls['font-size']).toBe('24px !important')
		const [body] = rules.filter(
			(rule) => rule.selectors.join() === 'body#body-login',
		)
		expect(body.decls['--default-clickable-area']).toBe('44px')
		const [input] = withSelector(rules, '.input-field__input')
		expect(input.decls['border-width']).toBe('1px !important')
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-the-label-reads-on-the-button
	it('paints the guest action button label with the login button label colour', () => {
		// The NL Design link rule `a:not(#header a)…` scores (1,2,4); these
		// selectors must outrank it or the label stays link-blue on blue.
		const [action] = withSelector(
			rules,
			'.body-login-container a.button.primary',
		)
		expect(action.decls.color).toBe(
			'var(--nldesign-component-login-button-color, var(--color-primary-element-text)) !important',
		)
		for (const selector of action.selectors) {
			const [ids, classes] = specificity(selector)
			expect(ids >= 1 && classes >= 3, selector).toBe(true)
		}
	})

	it('paints the two text actions under the form in the link colour, through the on-surface opt-out', () => {
		const [actions] = rules.filter(
			(rule) =>
				rule.decls['--nldesign-color-on-surface'] !== undefined
				&& rule.selectors.some((s) =>
					s.includes('.button-vue--vue-tertiary'),
				),
		)
		expect(actions.decls['--nldesign-color-on-surface']).toBe(
			'var(--nldesign-color-link, var(--color-primary-element))',
		)
		expect(actions.decls.color).toBe(
			'var(--nldesign-color-link, var(--color-primary-element)) !important',
		)
		// The control: the NL Design text rule really reads the opt-out.
		expect(read('css/systems/nldesign/element-overrides.css')).toContain(
			'var(--nldesign-color-on-surface, var(--nldesign-color-text)) !important',
		)
	})

	it('takes the plate from under the footer line and mutes it', () => {
		const [footer] = withSelector(rules, 'body#body-login footer.guest-box')
		expect(footer.decls.background).toBe('transparent !important')
		const [line] = withSelector(rules, 'footer.guest-box p.info a.entity-name')
		expect(line.decls.color).toBe(
			'var(--color-background-plain-text, var(--color-main-text)) !important',
		)
		for (const selector of line.selectors.filter((s) =>
			s.endsWith(' a.entity-name'),
		)) {
			const [ids, classes] = specificity(selector)
			expect(ids >= 1 && classes >= 3, selector).toBe(true)
		}
	})
})

describe('workplace layout: the top bar', () => {
	// @spec openspec/specs/workplace-layout/spec.md
	const rules = rulesOf('css/workplace-layout.css')

	it('is 68px high through the variable Nextcloud lays the page out from', () => {
		const [body] = rules.filter(
			(rule) => rule.selectors.join() === 'body:not(#body-login)',
		)
		expect(body.decls['--header-height']).toBe('68px')
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-the-bar-the-grid-button-and-the-search-field
	it('draws the app grid button as a 40px square on the workspace colour', () => {
		const [waffle] = withSelector(rules, '.app-menu__waffle')
		expect(waffle.decls['--button-size']).toBe('40px')
		expect(waffle.decls.width).toBe('40px !important')
		expect(waffle.decls.height).toBe('40px !important')
		expect(waffle.decls['border-radius']).toBe(
			'var(--border-radius-element) !important',
		)
		expect(waffle.decls['background-color']).toContain(
			'--nldesign-component-content-surface-background-color',
		)
	})

	it('draws the search field as a 44px pill on the workspace colour with a control edge and a muted regular label', () => {
		const [search] = withSelector(rules, '.unified-search__button')
		// A coloured bar moves these through --thematiq-bar-* (Office EU).
		expect(search.decls.height).toBe(
			'var(--thematiq-bar-field-height, 44px) !important',
		)
		expect(search.decls['border-radius']).toBe(
			'var(--thematiq-bar-field-radius, 22px) !important',
		)
		expect(search.decls.border).toBe(
			'1px solid var(--thematiq-bar-field-border, var(--color-border-maxcontrast)) !important',
		)
		expect(search.decls['font-weight']).toBe('400 !important')
		expect(search.decls.color).toBe(
			'var(--thematiq-bar-muted, var(--color-text-maxcontrast)) !important',
		)
	})

	it("keeps the dashboard's panel row transparent on the workspace", () => {
		const [row] = withSelector(rules, '#content.app-dashboard .panels')
		expect(row.decls.background).toBe('transparent !important')
	})
})

describe('workplace layout: the standard apps as cards on the surface', () => {
	// @spec openspec/specs/workplace-layout/spec.md
	const rules = rulesOf('css/workplace-layout.css')

	it("draws the dashboard's panels as cards with the card title size", () => {
		const [panel] = rules.filter(
			(rule) =>
				rule.selectors.join()
				=== ':where(body:not(#body-login)) #content.app-dashboard .panel',
		)
		expect(panel.decls['border-radius']).toBe(
			'var(--border-radius-container-large) !important',
		)
		expect(panel.decls.border).toBe('1px solid var(--color-border) !important')
		expect(panel.decls['box-shadow']).toContain(
			'--nldesign-component-content-card-shadow-color',
		)
		const [title] = withSelector(
			rules,
			'#content.app-dashboard .panel > .panel--header > h2',
		)
		expect(title.decls['font-size']).toBe(
			'var(--nldesign-component-heading-3-font-size) !important',
		)
	})

	it('draws the Files list as one card, its rows and README on the card, its header labels 14px muted', () => {
		const [list] = rules.filter(
			(rule) =>
				rule.selectors.join()
				=== ':where(body:not(#body-login)) #app-content-vue .files-list',
		)
		expect(list.decls.background).toBe('var(--color-main-background) !important')
		expect(list.decls.border).toBe('1px solid var(--color-border) !important')
		expect(list.decls['border-radius']).toBe(
			'var(--border-radius-container-large) !important',
		)
		const [rows] = withSelector(rules, '.files-list .files-list__thead')
		const headRows = withSelector(
			rules,
			'#app-content-vue .files-list .files-list__tfoot',
		)
		expect(headRows[0].decls['background-color']).toBe(
			'var(--color-main-background) !important',
		)
		const [labels] = withSelector(rules, '.files-list .files-list__thead th')
		expect(labels.decls['font-size']).toBe('14px !important')
		expect(labels.decls.color).toBe('var(--color-text-maxcontrast) !important')
		const [readme] = withSelector(
			rules,
			'.files-list #rich-workspace .text-editor__main',
		)
		expect(readme.decls['background-color']).toBe(
			'var(--color-main-background) !important',
		)
		expect(rows).toBeDefined()
	})

	it('draws the settings sections as cards and leaves the theme picker select to the Theming page (#2549)', () => {
		const [section] = withSelector(
			rules,
			'#content.app-settings #app-content-vue .section',
		)
		expect(section.decls.background).toBe(
			'var(--color-main-background) !important',
		)
		expect(section.decls.border).toBe('1px solid var(--color-border) !important')
		expect(section.decls['border-radius']).toBe(
			'var(--border-radius-container-large) !important',
		)
		expect(withSelector(rules, '#nldesign-token-set-select')).toEqual([])
	})
})

/**
 * The shared section of css/workplace-layout.css: what every app's standard
 * structures look like in the light layout, Files and Conduction's apps alike.
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-every-apps-navigation-is-drawn-as-the-boards-draw-it-req-tqss-001
 * @spec openspec/specs/workplace-layout/spec.md#requirement-every-apps-list-rows-are-drawn-as-the-boards-draw-them-req-tqss-002
 * @spec openspec/specs/workplace-layout/spec.md#requirement-every-apps-panels-buttons-and-empty-states-are-drawn-as-the-boards-draw-them-req-tqss-003
 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-navigation-rail-is-one-mechanism-req-tqss-004
 */
describe("workplace layout: every app's standard structures", () => {
	const SOURCE = read('css/workplace-layout.css')
	const START = SOURCE.indexOf("EVERY APP'S STANDARD STRUCTURES")
	const END = SOURCE.lastIndexOf(
		'/*',
		SOURCE.indexOf('The keyboard ring of the light workplace'),
	)
	const section = postcss.parse(SOURCE.slice(SOURCE.lastIndexOf('/*', START), END))
	const ROOT_START = ':where(body:not(#body-login)) :is(#content, #content-vue)'
	const POINTER_START = ':root[data-thematiq-pointer] ' + ROOT_START

	const splitList = (selector) => {
		const parts = []
		let depth = 0
		let current = ''
		for (const char of selector) {
			if (char === '(' || char === '[') depth++
			if (char === ')' || char === ']') depth--
			if (char === ',' && depth === 0) {
				parts.push(current.trim())
				current = ''
				continue
			}
			current += char
		}
		parts.push(current.trim())
		return parts.map((part) => part.replace(/\s+/g, ' '))
	}

	// A nested rule's selectors written out in full: `&` is its parent's selector (one each here).
	const fullSelectors = (rule) => {
		let parent = rule.parent
		while (parent && parent.type !== 'rule' && parent.type !== 'root') {
			parent = parent.parent
		}
		const own = splitList(rule.selector)
		if (!parent || parent.type === 'root') {
			return own
		}
		const outer = fullSelectors(parent)
		return own.flatMap((selector) =>
			outer.map((up) =>
				selector.includes('&')
					? selector.split('&').join(up)
					: up + ' ' + selector,
			),
		)
	}

	const rules = []
	section.walkRules((rule) => {
		if (
			rule.parent
			&& rule.parent.type === 'atrule'
			&& /keyframes$/.test(rule.parent.name)
		) {
			return
		}
		rule.full = fullSelectors(rule).map((selector) =>
			selector.replace(/\s+/g, ' '),
		)
		rules.push(rule)
	})
	const leaf = (pattern) =>
		rules.find((rule) => rule.full.some((selector) => pattern.test(selector)))

	it('is there, between the top bar and the keyboard ring', () => {
		expect(START).toBeGreaterThan(0)
		expect(END).toBeGreaterThan(START)
		expect(rules.length).toBeGreaterThan(20)
	})

	it('starts every rule at the content element and names no app', () => {
		const strays = []
		for (const rule of rules) {
			if (rule.selector.trim() === ':root') {
				continue
			}
			for (const selector of rule.full) {
				if (
					!selector.startsWith(ROOT_START)
					&& !selector.startsWith(POINTER_START)
				) {
					strays.push(selector)
				}
				if (
					/\.app-(?!navigation|sidebar|content|menu)[a-z]/.test(selector)
				) {
					strays.push(selector)
				}
			}
		}
		expect(strays).toEqual([])
	})

	it('writes no colour literal', () => {
		const literal = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i
		section.walkDecls((decl) => {
			expect(literal.test(decl.value), `${decl.prop}: ${decl.value}`).toBe(
				false,
			)
		})
	})

	it('sets the mark the script waits for on the root', () => {
		const root = rules.find((rule) => rule.selector.trim() === ':root')
		expect(root.toString()).toMatch(/--thematiq-light-layout: 1;/)
	})

	it('gives list rows geometry and colour only: no display, overflow or visibility', () => {
		const bad = []
		for (const rule of rules) {
			if (!/\.list-item/.test(rule.selector)) {
				continue
			}
			rule.walkDecls((decl) => {
				if (/^(display|overflow|visibility)$/.test(decl.prop)) {
					bad.push(rule.selector + ' { ' + decl.prop + ' }')
				}
			})
		}
		expect(bad).toEqual([])
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-dossiq-takes-the-shared-rows
	it('draws 34px navigation rows and the 20px sidebar title, and leaves the legacy navigation alone', () => {
		const row = leaf(
			/#content-vue\) #app-navigation-vue :is\(\.app-navigation-entry, \.app-navigation-entry-link\)$/,
		)
		expect(row.toString()).toMatch(/min-height: var\(--tq-row\) !important;/)
		const title = leaf(/#app-sidebar-vue \.app-sidebar-header__mainname$/)
		expect(title.toString()).toMatch(/font-size: 20px !important;/)
		expect(title.toString()).toMatch(/font-weight: 700 !important;/)
		expect(title.toString()).toMatch(/line-height: 26px !important;/)
		for (const rule of rules) {
			expect(rule.selector).not.toMatch(/#app-navigation(?![-\w])/)
		}
	})

	it('leaves the selected entry to the navigation entry style: no accent or navigation token redeclared', () => {
		section.walkDecls((decl) => {
			expect(decl.prop).not.toMatch(
				/^--nldesign-(color-accent|component-navigation)/,
			)
		})
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-contacts-list-rows
	it('draws list rows as one column with a hairline, the selected row in the light tint with a 3px primary edge', () => {
		const row = leaf(/#content-vue\) \.list-item$/)
		expect(row).toBeDefined()
		const own = {}
		row.each((node) => {
			if (node.type === 'decl')
				own[node.prop] = node.value + (node.important ? ' !important' : '')
		})
		expect(own['border-bottom']).toBe('1px solid var(--color-border)')
		expect(own['border-radius']).toBe('0 !important')

		const selected = leaf(
			/\.list-item__wrapper--active \.list-item, \.list-item--active\)$/,
		)
		expect(selected).toBeDefined()
		const marks = {}
		selected.each((node) => {
			if (node.type === 'decl')
				marks[node.prop] = node.value + (node.important ? ' !important' : '')
		})
		expect(marks['box-shadow']).toBe(
			'inset 3px 0 0 var(--color-primary-element)',
		)
		expect(marks['background-color']).toBe(
			'var(--color-primary-element-light) !important',
		)
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-a-help-link-in-settings-keeps-its-underline
	it('takes the underline off rows only, so a link in running text keeps it', () => {
		const off = []
		for (const rule of rules) {
			rule.each((node) => {
				if (
					node.type === 'decl'
					&& /^(--nldesign-component-link-text-decoration|text-decoration(-line)?)$/.test(
						node.prop,
					)
					&& /none/.test(node.value)
				) {
					off.push(rule.selector.replace(/\s+/g, ' '))
				}
			})
		}
		expect(off).toEqual([
			'& :is(#app-navigation-vue .app-navigation-entry, .list-item, tr, .card)',
		])
		// No rule of the settings sheet takes the underline off a link in a section's text.
		const settings = postcss.parse(read('css/workplace-apps/settings.css'))
		const settingsOff = []
		settings.walkDecls(/^text-decoration(-line)?$/, (decl) => {
			if (/none/.test(decl.value)) settingsOff.push(decl.parent.selector)
		})
		expect(settingsOff).toEqual([])
	})

	it('drops the ring of a heading an app focuses itself under the pointer only', () => {
		const pointer = rules.find((rule) =>
			rule.selector.includes(':root[data-thematiq-pointer]'),
		)
		expect(pointer.full).toContain(
			POINTER_START + ' #app-sidebar-vue .app-sidebar-header__mainname:focus',
		)
		expect(pointer.full).toContain(
			ROOT_START
				+ ' #app-sidebar-vue .app-sidebar-header__mainname:focus:not(:focus-visible)',
		)
		expect(pointer.toString()).toMatch(/outline: none !important/)
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-an-app-that-declares-nothing-never-folds
	it('carries the rail once: one registered property, folded rules under its style query, switched on only for an app that declares the fold', () => {
		const properties = []
		section.walkAtRules('property', (at) => properties.push(at.params))
		expect(properties).toEqual(['--thematiq-rail'])
		const queries = []
		section.walkAtRules('container', (at) =>
			queries.push(at.params.replace(/\s+/g, ' ')),
		)
		expect(queries).toContain('style(--thematiq-rail: 1)')
		const declared = []
		section.walkDecls('--thematiq-rail', (decl) => {
			const query = decl.parent.parent
			if (
				query?.type === 'atrule'
				&& query.params.replace(/\s+/g, ' ')
					=== 'style(--thematiq-nav-fold: sidebar)'
			) {
				declared.push(decl.parent.selector.replace(/\s+/g, ' '))
				expect(decl.value.trim()).toBe('1')
				return
			}
			expect(decl.value.trim(), 'only the unfolding sets it, to 0').toBe('0')
		})
		expect(declared).toEqual([
			':where(body:not(#body-login)) :is(#content, #content-vue):has(#app-sidebar-vue)',
		])
		expect(section.toString()).not.toMatch(/\.app-(mail|deck|calendar|files)\b/)
	})

	it('unfolds the rail at once for keyboard focus, with no timer in the way', () => {
		const rail = []
		const inRailQuery = (node) => {
			for (let up = node.parent; up; up = up.parent) {
				if (
					up.type === 'atrule'
					&& up.params.replace(/\s+/g, ' ') === 'style(--thematiq-rail: 1)'
				) {
					return true
				}
			}
			return false
		}
		section.walkRules((rule) => {
			if (rule.selector.includes(':focus-within') && inRailQuery(rule)) {
				rail.push(rule)
			}
		})
		expect(rail.length).toBeGreaterThan(0)
		rail.forEach((rule) => {
			const unfold = rule.nodes.filter(
				(node) => node.prop === '--thematiq-rail',
			)
			expect(unfold.map((node) => node.value.trim())).toEqual(['0'])
			expect(rule.toString()).not.toMatch(/animation|transition/)
		})
	})
})

describe('workplace layout: sidebar tabs with an icon grow with their content', () => {
	const grow = rulesOf('css/rich-text-contrast.css').find((r) =>
		r.selectors.some((s) =>
			s.includes(
				".app-sidebar-tabs__tab:has(> [class*='sidebarTabsButton__icon'])",
			),
		),
	)
	const selected = rulesOf('css/workplace-layout.css').find((r) =>
		r.selectors.some((s) =>
			s.includes(".app-sidebar-tabs__tab[aria-selected='true']"),
		),
	)
	// ids and classes (attributes, pseudo-classes) of a selector; :where() counts nothing
	const specificity = (sel) => {
		const s = sel.replace(/:where\([^)]*\)/g, '')
		const ids = (s.match(/#[\w-]+/g) ?? []).length
		const classes = (s.match(/\.[\w-]+|\[[^\]]+\]/g) ?? []).length
		return ids * 100 + classes
	}

	it('lets an icon-over-label tab take the height its content needs', () => {
		expect(grow).toBeDefined()
		expect(grow.decls.height).toBe('auto !important')
		expect(grow.decls['min-height']).toBe('36px !important')
	})

	it('keeps the 4px active bar below the label', () => {
		const padding = grow.decls.padding.replace(' !important', '').split(' ')
		// the library draws the bar 4px high at the tab's bottom edge
		expect(parseFloat(padding[2] ?? padding[0])).toBeGreaterThanOrEqual(8)
	})

	it("outranks the layout's fixed 37px of the selected tab, whatever the sheet order", () => {
		expect(selected.decls.height).toBe('37px !important')
		// the layout rule nests under :is(#content, #content-vue) and #app-sidebar-vue: two ids, two classes
		const layout = 2 * 100 + 2
		expect(specificity(grow.selectors[0])).toBeGreaterThan(layout)
	})
})
