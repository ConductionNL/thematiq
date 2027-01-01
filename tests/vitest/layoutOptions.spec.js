/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The newer layout options: the navigation width, the selected entry's soft
 * style, the brand stripe's placement and the login watermark switch
 * (openspec/changes/layout-options-navigation-stripe-watermark). Each is one
 * conditional stylesheet, off unless asked for; the tests below read the
 * files and hold each to what it may and may not do.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 * @spec openspec/specs/brand-stripe/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

/**
 * Every rule of a stylesheet: its selector and its declarations.
 *
 * @param {string} rel The path under the repository root.
 * @return {Array<{selector: string, decls: Record<string, {value: string, important: boolean}>}>} The rules.
 */
function rules(rel) {
	const found = []
	postcss.parse(read(rel)).walkRules((rule) => {
		const decls = {}
		rule.walkDecls((decl) => {
			decls[decl.prop] = {
				value: decl.value.replace(/\s+/g, ' ').trim(),
				important: decl.important === true,
			}
		})
		found.push({ selector: rule.selector.replace(/\s+/g, ' ').trim(), decls })
	})
	return found
}

/**
 * The selectors of a rule, one per line, trimmed.
 *
 * @param {string} selector The rule's selector list.
 * @return {string[]} The selectors.
 */
const split = (selector) => selector.split(',').map((s) => s.trim())

describe('navigation width', () => {
	const sheet = rules('css/navigation-width.css')

	it('carries no width of its own: every value reads the inline variable', () => {
		for (const rule of sheet) {
			for (const [prop, { value }] of Object.entries(rule.decls)) {
				expect(value, `${rule.selector} ${prop}`).toContain(
					'var(--thematiq-navigation-width)',
				)
				expect(value, `${rule.selector} ${prop}`).not.toMatch(/\d+px/)
			}
		}
	})

	it("hands the width to Nextcloud's variable, the thematiq global and the set token", () => {
		const root = sheet.find((rule) => rule.selector === ':root')
		expect(Object.keys(root.decls).sort()).toEqual([
			'--navigation-width',
			'--nldesign-nc-navigation-width',
			'--thematiq-global-navigation-width',
		])
	})

	it('says the width outright on the panel, with weight, as the component rule does', () => {
		const panel = sheet.find((rule) => 'width' in rule.decls)
		expect(split(panel.selector)).toEqual([
			'#app-navigation-vue:not(.app-navigation__content)',
			'.app-navigation',
		])
		for (const prop of ['width', 'min-width', 'flex']) {
			expect(panel.decls[prop].important, prop).toBe(true)
		}
	})

	it("leaves the panel's inner list alone, so it does not cover the panel's end border", () => {
		// Nextcloud 34 gives the panel's inner <nav> the id; sized to the full
		// width it overflows the 1px border-box edge and paints over it.
		document.body.innerHTML =
			'<div class="app-navigation"><nav id="app-navigation-vue" class="app-navigation__content"></nav></div>'
		const inner = document.getElementById('app-navigation-vue')
		const sized = sheet.filter((rule) => 'width' in rule.decls)
		for (const rule of sized) {
			expect(inner.matches(rule.selector), rule.selector).toBe(false)
		}
		expect(
			document.querySelector('.app-navigation').matches(sized[0].selector),
		).toBe(true)
	})
})

describe('the selected navigation entry: light tint with a straight rail', () => {
	const sheet = rules('css/navigation-active-rail.css')

	it('tints the entry with the primary tint unless the set names one, and draws the rail inset, square unless the set names a radius', () => {
		const entry = sheet.find(
			(rule) => 'background-color' in rule.decls && !/rtl/.test(rule.selector),
		)
		expect(entry.decls['background-color'].value).toBe(
			'var( --thematiq-navigation-rail-background, var(--nldesign-color-primary-light, var(--color-primary-element-light)) )',
		)
		expect(entry.decls['box-shadow'].value).toBe(
			'inset var(--thematiq-navigation-rail-width, 2px) 0 0 0 var(--nldesign-color-primary, var(--color-primary-element))',
		)
		expect(entry.decls['border-radius'].value).toBe(
			'var(--thematiq-navigation-rail-radius, 0)',
		)
	})

	it('mirrors the rail for right-to-left pages', () => {
		const rtl = sheet.find((rule) => /\[dir='rtl'\]/.test(rule.selector))
		expect(rtl.decls['box-shadow'].value).toMatch(/^inset calc\(-1 \* /)
	})

	it('labels it in the primary, in 700 unless the set names a weight', () => {
		const link = sheet.find((rule) => 'font-weight' in rule.decls)
		expect(link.decls['font-weight'].value).toBe(
			'var(--thematiq-navigation-rail-weight, 700)',
		)
		expect(link.decls.color.value).toBe(
			'var( --nldesign-component-navigation-active-color, var(--nldesign-color-primary, var(--color-primary-element)) )',
		)
	})

	it('writes no colour literal', () => {
		const withoutComments = read('css/navigation-active-rail.css').replace(
			/\/\*[\s\S]*?\*\//g,
			'',
		)
		expect(withoutComments).not.toMatch(/:\s*#[0-9a-f]{3,8}\b/i)
	})
})

describe('the selected navigation entry: soft tint with a bold label', () => {
	const sheet = rules('css/navigation-active-soft.css')

	it('tints the entry with the accent, else the primary tint, else Nextcloud', () => {
		const entry = sheet.find((rule) => 'background-color' in rule.decls)
		expect(entry.decls['background-color'].value).toBe(
			'var( --nldesign-color-accent-light, var(--nldesign-color-primary-light, var(--color-primary-element-light)) )',
		)
		expect(entry.decls['background-color'].important).toBe(true)
		for (const selector of split(entry.selector)) {
			expect(selector).toMatch(
				/\.app-navigation-entry:not\(\.app-navigation-entry--legacy\)\.active$/,
			)
		}
	})

	it('labels it in the accent text, else the active-entry token, else the primary, in 600', () => {
		const link = sheet.find((rule) => 'font-weight' in rule.decls)
		expect(link.decls['font-weight'].value).toBe('600')
		expect(link.decls.color.value).toBe(
			'var( --nldesign-color-accent-text, var( --nldesign-component-navigation-active-color, var(--nldesign-color-primary, var(--color-primary-element)) ) )',
		)
		for (const selector of split(link.selector)) {
			expect(selector).toMatch(
				/\.app-navigation-entry\.active \.app-navigation-entry-link$/,
			)
		}
	})

	it('writes no colour literal: the dark variant derives every colour from the tokens', () => {
		const withoutComments = read('css/navigation-active-soft.css').replace(
			/\/\*[\s\S]*?\*\//g,
			'',
		)
		expect(withoutComments).not.toMatch(/:\s*#[0-9a-f]{3,8}\b/i)
	})

	it('reaches AA for Zuiddrecht: the accent text on the accent tint, 7.22:1 by the set file', () => {
		const set = read('css/tokens/zuiddrecht.css')
		expect(set).toMatch(/--nldesign-color-accent-light: #FCEDEC/)
		expect(set).toMatch(/--nldesign-color-accent-text: #A30000/)
		expect(set).toMatch(/#A30000 on #FCEDEC 7\.22/)
	})
})

describe('the brand stripe placement', () => {
	const stripe = rules('css/brand-stripe.css')
	const shared = stripe.find((rule) => 'background-image' in rule.decls)
	const headerSelector = split(shared.selector).find((s) => s.includes('#header'))
	const loginSelector = split(shared.selector).find((s) =>
		s.includes('#body-login'),
	)

	it('the top bar only: takes the login card copy off, on the exact selector the shared rule uses', () => {
		const sheet = rules('css/brand-stripe-header-only.css')
		expect(sheet).toHaveLength(1)
		expect(sheet[0].selector).toBe(loginSelector)
		expect(sheet[0].decls.content).toEqual({ value: 'none', important: true })
		expect(sheet[0].decls.display).toEqual({ value: 'none', important: true })
	})

	it('the login card only: takes the top bar copy off, on the exact selector the shared rule uses', () => {
		const sheet = rules('css/brand-stripe-login-only.css')
		expect(sheet).toHaveLength(1)
		expect(sheet[0].selector).toBe(headerSelector)
		expect(sheet[0].decls.content).toEqual({ value: 'none', important: true })
		expect(sheet[0].decls.display).toEqual({ value: 'none', important: true })
	})

	it('the shared stripe rule is as it was: both places, one rule', () => {
		expect(split(shared.selector)).toHaveLength(2)
		expect(shared.decls.content).toEqual({ value: "''", important: true })
	})
})

describe('the brand stripe edge', () => {
	const stripe = rules('css/brand-stripe.css')
	const shared = stripe.find((rule) => 'background-image' in rule.decls)
	const headerSelector = split(shared.selector).find((s) => s.includes('#header'))
	const bottom = stripe.find(
		(rule) => rule.selector === headerSelector && 'bottom' in rule.decls,
	)

	it('the shared sheet draws the top bar copy along the bottom edge', () => {
		expect(bottom.decls.bottom).toEqual({ value: '0', important: false })
	})

	it('the top edge: moves the top bar copy up, on the selector that put it at the bottom', () => {
		const sheet = rules('css/brand-stripe-top.css')
		expect(sheet).toHaveLength(1)
		expect(sheet[0].selector).toBe(headerSelector)
		expect(sheet[0].decls.top).toEqual({ value: '0', important: false })
		expect(sheet[0].decls.bottom).toEqual({ value: 'auto', important: false })
	})

	it('the top edge leaves the login card alone', () => {
		expect(read('css/brand-stripe-top.css')).not.toMatch(/login-box/)
	})
})

describe('the workplace bar logo', () => {
	const brandEmblems = [
		'body:not(#body-login) #header .thematiq-brand__emblem',
		'body:not(#body-login) #header .cn-brand-bar__emblem',
	]

	// @spec openspec/specs/workplace-header-brand/spec.md#scenario-the-wordmark-sheet-draws-the-theming-header-logo
	it('the wordmark: hides both emblems and draws the theming header logo, never cropped', () => {
		const sheet = rules('css/header-bar-logo-wordmark.css')
		const hide = sheet.find((rule) => rule.selector.includes('__emblem'))
		brandEmblems.forEach((selector) => expect(hide.selector).toContain(selector))
		expect(hide.decls.display).toEqual({ value: 'none', important: true })
		const logo = sheet.find(
			(rule) =>
				rule.selector.includes('a.thematiq-brand::before')
				&& !rule.selector.includes('rtl'),
		)
		expect(logo.selector).toContain('.cn-brand-bar__brand::before')
		expect(logo.decls['background-image'].value).toMatch(
			/^var\(--image-logoheader, var\(--image-logo/,
		)
		expect(logo.decls['background-size'].value).toBe('contain')
		// The divider is the brand block's own, after the label (kvk/Header).
		expect(logo.decls['background-image'].value).not.toMatch(/linear-gradient/)
	})

	it('the wordmark sheet holds no colour literal', () => {
		expect(read('css/header-bar-logo-wordmark.css')).not.toMatch(
			/#[0-9a-f]{3,8}\b|rgba?\(/i,
		)
	})

	it('none: hides both emblems and draws nothing in their place', () => {
		const sheet = rules('css/header-bar-logo-none.css')
		expect(sheet).toHaveLength(1)
		brandEmblems.forEach((selector) =>
			expect(sheet[0].selector).toContain(selector),
		)
		expect(read('css/header-bar-logo-none.css')).not.toMatch(/::before/)
	})
})

describe('the login watermark switch', () => {
	it('off: takes the mark off the pseudo-element the layout sheet draws it on', () => {
		const layout = rules('css/workplace-layout.css')
		const mark = layout.find((rule) =>
			rule.selector.startsWith('body#body-login::before'),
		)
		const sheet = rules('css/login-watermark-off.css')
		expect(sheet).toHaveLength(1)
		expect(sheet[0].selector).toBe(mark.selector)
		expect(sheet[0].decls.content).toEqual({ value: 'none', important: true })
		expect(sheet[0].decls['background-image']).toEqual({
			value: 'none',
			important: true,
		})
	})
})

describe('the page watermark', () => {
	const sheet = rules('css/page-watermark.css')
	const marks = sheet.filter((rule) => rule.decls.position?.value === 'fixed')

	it('draws one fixed mark behind the content panel, never on the login page', () => {
		expect(marks).toHaveLength(1)
		expect(marks[0].selector).toContain('#app-content-vue::before')
		expect(marks[0].selector).toContain(':not(:has(#app-content-vue))::before')
		expect(marks[0].decls['z-index'].value).toBe('-1')
		expect(marks[0].decls['pointer-events'].value).toBe('none')
		for (const rule of sheet) {
			expect(rule.selector).toContain(':not(#body-login)')
		}
	})

	it('draws nothing unless the set names an image or a text', () => {
		expect(marks[0].decls['background-image'].value).toBe(
			'var(--thematiq-page-watermark-image, none)',
		)
		expect(marks[0].decls.content.value).toBe(
			"var(--thematiq-page-watermark-text, '') / ''",
		)
	})

	it('isolates the host, so the mark paints under every card in it', () => {
		const host = sheet.find((rule) => rule.decls.isolation !== undefined)
		expect(host.decls.isolation.value).toBe('isolate')
	})

	it('is hidden in the dark unless the set names an opacity, and on paper', () => {
		const css = read('css/page-watermark.css')
		expect(css).toMatch(
			/opacity: var\(--thematiq-page-watermark-opacity-dark, 0\)/,
		)
		expect(css).toMatch(/@media print/)
	})

	it('no design system lists the sheet, so only the option loads it', () => {
		const systems = JSON.parse(read('design-systems.json'))
		const listed = systems.flatMap((system) =>
			(system.stylesheets || []).filter((name) => /page-watermark/.test(name)),
		)
		expect(listed).toEqual([])
	})
})

describe('the newer layout stylesheets are off unless asked for', () => {
	it('no design system lists them, so only the option loads them', () => {
		const systems = JSON.parse(read('design-systems.json'))
		const listed = systems.flatMap((system) =>
			(system.stylesheets || []).filter((sheet) =>
				/navigation-width|navigation-active-soft|navigation-active-rail|brand-stripe-(header|login)-only|brand-stripe-top|login-watermark-off|header-workplace|header-hairline|header-bar-logo/.test(
					sheet,
				),
			),
		)
		expect(listed).toEqual([])
	})

	it('only the Rijkshuisstijl, La Frankendesk, Conduction 2026, Zuiddrecht, KVK, Baarn, Zeeland, Zuidwaard, Common Ground, Office EU and Proxy Services name a newer layout option among the shipped sets', () => {
		const sets = JSON.parse(read('token-sets.json'))
		const naming = sets
			.filter(
				(entry) =>
					entry.layout !== undefined
					&& (entry.layout.navigation_width !== undefined
						|| entry.layout.navigation_active_style !== undefined
						|| entry.layout.brand_stripe_placement !== undefined
						|| entry.layout.login_watermark !== undefined
						|| entry.layout.header_style !== undefined
						|| entry.layout.brand_stripe_edge !== undefined
						|| entry.layout.workplace_bar_logo !== undefined
						|| entry.layout.page_watermark !== undefined
						|| entry.layout.navigation_entry_style !== undefined
						|| entry.layout.navigation_settings_icon !== undefined
						|| entry.layout.surface_corners !== undefined),
			)
			.map((entry) => [entry.id, entry.layout])
		expect(naming).toEqual([
			[
				'rijkshuisstijl',
				{
					workplace_layout: 'light',
					header_style: 'workplace',
					navigation_entry_style: 'flat',
					navigation_settings_icon: 'filled',
				},
			],
			[
				'frankendesk',
				{
					workplace_layout: 'light',
					brand_stripe: false,
					navigation_width: 264,
					navigation_active_style: 'rail',
					header_style: 'hairline',
					page_watermark: '1',
					navigation_entry_style: 'flat',
					surface_corners: 'square',
					navigation_settings_icon: 'filled',
				},
			],
			[
				'conduction-new',
				{
					workplace_layout: 'light',
					navigation_width: 264,
					navigation_active_style: 'rail',
					header_style: 'workplace',
				},
			],
			[
				'zuiddrecht',
				{
					workplace_layout: 'light',
					brand_stripe: true,
					navigation_width: 264,
					navigation_active_style: 'soft',
					brand_stripe_placement: 'login',
					header_style: 'workplace',
					navigation_entry_style: 'flat',
					surface_corners: 'square',
				},
			],
			[
				'kvk',
				{
					workplace_layout: 'light',
					header_style: 'workplace',
					brand_stripe: true,
					brand_stripe_edge: 'top',
					workplace_bar_logo: 'wordmark',
					navigation_width: 264,
					page_watermark: '1',
					navigation_settings_icon: 'filled',
				},
			],
			[
				'baarn',
				{
					workplace_layout: 'light',
					brand_stripe: true,
					navigation_width: 264,
					navigation_active_style: 'soft',
					header_style: 'workplace',
					workplace_bar_logo: 'wordmark',
					navigation_entry_style: 'flat',
					surface_corners: 'square',
				},
			],
			[
				'zeeland',
				{
					workplace_layout: 'light',
					brand_stripe: true,
					brand_stripe_edge: 'bottom',
					navigation_width: 264,
					navigation_active_style: 'rail',
					header_style: 'workplace',
					workplace_bar_logo: 'wordmark',
				},
			],
			[
				'zuidwaard',
				{
					workplace_layout: 'light',
					brand_stripe: true,
					brand_stripe_edge: 'top',
					navigation_width: 264,
					navigation_active_style: 'rail',
					header_style: 'workplace',
				},
			],
			[
				'commonground',
				{
					brand_stripe: true,
					brand_stripe_edge: 'top',
					navigation_width: 264,
					navigation_active_style: 'rail',
				},
			],
			[
				'officeeu',
				{
					workplace_layout: 'light',
					brand_stripe: true,
					brand_stripe_edge: 'top',
					navigation_width: 264,
					navigation_active_style: 'rail',
					header_style: 'workplace',
				},
			],
			[
				'proxyservices',
				{
					workplace_layout: 'light',
					header_style: 'workplace',
					brand_stripe: true,
					navigation_width: 264,
					navigation_active_style: 'rail',
				},
			],
		])
	})
})

describe('the settings form and the inline styles share no id', () => {
	// The admin page carries the inline styles in its head. A form field with
	// the same id loses to the style: getElementById returns the <style>, the
	// form reads its value as "undefined", and no layout option saves.
	it('no id in the admin template is the id of an inline style', () => {
		const styleIds = [
			...read('lib/Service/LayoutOptionsService.php').matchAll(
				/const \w+_STYLE_ID = '([^']+)'/g,
			),
			...read('lib/Service/CssInjectionService.php').matchAll(
				/const \w+_STYLE_ID = '([^']+)'/g,
			),
		].map((m) => m[1])
		expect(styleIds).toContain('thematiq-navigation-width')

		const formIds = [
			...read('templates/settings/admin.php').matchAll(/\bid="([^"]+)"/g),
		].map((m) => m[1])
		expect(formIds.filter((id) => styleIds.includes(id))).toEqual([])
		expect(formIds).toContain('thematiq-navigation-width-input')
	})
})
