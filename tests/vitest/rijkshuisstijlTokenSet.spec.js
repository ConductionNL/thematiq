/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Rijkshuisstijl, read from the files a page loads.
 *
 * The generated set derives every line from the primary. The set's own
 * override layer (css/token-overrides/rijkshuisstijl.css) gives each role the
 * value the NL Design System source gives it, from steps of the Rijksoverheid
 * palette (docs/reference/token-set-notes/rijkshuisstijl.md). The layer may
 * choose which step paints a role; it may not invent a colour.
 *
 * @spec openspec/specs/rijkshuisstijl-case-page-ground-and-card-rules/spec.md#scenario-the-ground-side-column-and-card-rule
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-a-button-a-field-a-card-and-a-badge
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-a-rows-next-action-reads-as-a-link
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-a-text-fields-edge-is-the-accent
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-counts
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-dark-pairs
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-every-colour-is-a-step-of-the-set
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-no-ribbon-tokens-in-the-header
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-one-bar
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-band-and-ground-rules
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-bar-parts
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-card-rules
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-container-radius-rules
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-greeting-line-and-case-row-rules
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-head-card-rules
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-header
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-icon-colour-rule
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-login-page
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-ministrys-navigation
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-ministrys-navigation-box
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-navigation-rules
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-note-exists
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-page-title-and-table-card-rules
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-pager-rule
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-ribbon-tokens-on-the-login-page
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-section-card-rules
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-start-page-runs-flush-under-the-bar
 * @spec openspec/specs/rijkshuisstijl-token-set/spec.md#scenario-the-table-head-and-cell-rules
 * @spec openspec/specs/rijkshuisstijl-start-page-lists-and-link-cards/spec.md#scenario-lists-link-cards-and-news-cards
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const set = read('css/tokens/rijkshuisstijl.css')
const overrides = read('css/token-overrides/rijkshuisstijl.css')
/** Every token of the generated set, colours lower-cased (`--rijkshuisstijl-color-rood-500` → `#d52b1e`, `--rijkshuisstijl-border-radius-sm` → `2px`). */
const ramp = new Map(
	[...set.matchAll(/(--rijkshuisstijl-[\w-]+):\s*([^;]+);/g)].map((m) => [
		m[1],
		m[2].trim().toLowerCase(),
	]),
)
const upstream = new Set(
	[...ramp.values()].filter((value) => /^#[0-9a-f]{6}$/.test(value)),
)

/** The declarations of one block, `var()` references resolved against the set's ramp. */
function declarations(css) {
	const out = {}
	for (const m of css.matchAll(/(--(?:nldesign|utrecht)-[\w-]+):\s*([^;]+);/g)) {
		const value = m[2].trim()
		const ref = value.match(/^var\((--rijkshuisstijl-[\w-]+)\)$/)
		out[m[1]] = ref ? (ramp.get(ref[1]) ?? value) : value
	}
	return out
}

/**
 * Every rule of the layer as `{ selector, body }`, comments stripped, the
 * `@media` wrapper ignored (its inner rules are read like the others).
 */
const rules = [
	...overrides
		.replace(/\/\*[\s\S]*?\*\//g, '')
		.matchAll(/([^{}]+?)\s*\{([^{}]*)\}/g),
]
	.map((m) => ({ selector: m[1].replace(/\s+/g, ' ').trim(), body: m[2] }))
	.filter((rule) => !rule.selector.startsWith('@media') || rule.body.trim() !== '')
const isLogin = (rule) => /body#body-login|body\.guest/.test(rule.selector)
const isDark = (rule) =>
	/data-theme-dark|data-themes\*='dark'|:not\(\[data-theme-light\]\)/.test(
		rule.selector,
	)
const isLogoBox = (rule) => rule.selector.includes('#header.header-guest .logo')
/** A rule that sets an NL Design token (the lint scopes), as opposed to the login board's layout rules. */
const setsNldesign = (rule) => /--nldesign-[\w-]+\s*:/.test(rule.body)

describe('the Rijkshuisstijl override layer', () => {
	const root = rules.find((rule) => rule.selector === ':root')
	const light = declarations(root.body)
	const darkScopes = rules.filter((rule) => isDark(rule) && !isLogin(rule))
	const dark = declarations(darkScopes.map((rule) => rule.body).join('\n'))
	const loginLight = rules.filter(
		(rule) =>
			isLogin(rule) && !isDark(rule) && !isLogoBox(rule) && setsNldesign(rule),
	)
	const loginDark = rules.filter(
		(rule) => isLogin(rule) && isDark(rule) && setsNldesign(rule),
	)

	it("draws every colour from a step of the set's own ramps", () => {
		const colours = [...overrides.matchAll(/#[0-9a-f]{6}\b/gi)].map((m) =>
			m[0].toLowerCase(),
		)
		expect(colours.length).toBeGreaterThan(5)
		expect(colours.filter((colour) => !upstream.has(colour))).toEqual([])
		for (const ref of overrides.matchAll(/var\((--rijkshuisstijl-[\w-]+)\)/g)) {
			expect(set, `${ref[1]} is a token of the set`).toContain(`${ref[1]}:`)
		}
	})

	it('draws the lines in cool grey, the field edge in the accent and the secondary text in the subtle step', () => {
		expect(light['--nldesign-color-border']).toBe(
			ramp.get('--rijkshuisstijl-color-cool-grey-300'),
		)
		expect(light['--nldesign-color-border-dark']).toBe(
			ramp.get('--rijkshuisstijl-color-lintblauw-500'),
		)
		expect(light['--nldesign-color-text-muted']).toBe(
			ramp.get('--rijkshuisstijl-color-cool-grey-700'),
		)
		expect(light['--nldesign-color-background-darker']).toBe(
			ramp.get('--rijkshuisstijl-color-cool-grey-200'),
		)
		expect(light['--nldesign-color-primary-light']).toBe(
			ramp.get('--rijkshuisstijl-color-lintblauw-50'),
		)
		expect(light['--nldesign-color-error']).toBe(
			ramp.get('--rijkshuisstijl-color-rood-500'),
		)
	})

	it('hangs no lint in the header: the ribbon tokens stay at the nldesign defaults on :root and in both dark scopes', () => {
		expect(darkScopes).toHaveLength(2)
		for (const block of [light, dark]) {
			expect(block).not.toHaveProperty('--nldesign-color-logo-background')
			expect(block).not.toHaveProperty('--nldesign-size-lint')
			expect(block).not.toHaveProperty('--nldesign-size-lint-height')
			expect(block).not.toHaveProperty('--nldesign-logo-filter')
		}
	})

	it("hangs the lint on the login page and the guest pages only: the source's 48 by 96 in lintblauw 500, the map in wit at its foot", () => {
		expect(loginLight).toHaveLength(1)
		const [scope] = loginLight
		expect(scope.selector).toContain(':root body#body-login')
		expect(scope.selector).toContain(':root body.guest')
		const login = declarations(scope.body)
		expect(login['--nldesign-color-logo-background']).toBe(
			ramp.get('--rijkshuisstijl-color-lintblauw-500'),
		)
		expect(login['--nldesign-size-lint']).toBe('48px')
		expect(login['--nldesign-size-lint-height']).toBe('96px')
		expect(login['--nldesign-logo-filter']).toBe('brightness(0) invert(1)')
		// Nothing else moves on the login page: the lint is the only difference.
		expect(Object.keys(login).sort()).toEqual([
			'--nldesign-color-logo-background',
			'--nldesign-logo-filter',
			'--nldesign-size-lint',
			'--nldesign-size-lint-height',
		])
	})

	it("makes the light layout's guest logo the lint, the map masked in the primary's text colour", () => {
		const boxes = rules.filter(isLogoBox)
		expect(boxes).toHaveLength(2)
		const [box, mark] = boxes
		expect(box.selector).toContain(
			':root body#body-login #header.header-guest .logo:not([hidden])',
		)
		expect(box.body).toMatch(/width:\s*var\(--nldesign-size-lint\)\s*!important/)
		expect(box.body).toMatch(
			/height:\s*var\(--nldesign-size-lint-height\)\s*!important/,
		)
		expect(box.body).toMatch(
			/background-color:\s*var\(--nldesign-color-logo-background\)\s*!important/,
		)
		expect(box.body).toMatch(/background-image:\s*none\s*!important/)
		expect(mark.selector).toContain('.logo:not([hidden])::after')
		expect(mark.body).toMatch(/mask:\s*var\(--nldesign-logo-url\)/)
		expect(mark.body).toMatch(
			/background-color:\s*var\(--nldesign-color-primary-text\)/,
		)
		// The stamp of the NL Design sheet and the mask both read the set's logo file: the map, not the crown.
		const logo = read('img/logos/rijkshuisstijl.svg')
		expect(logo).toContain('nederland-map')
		expect(logo).toContain('EUPL-1.2')
		expect(logo).not.toMatch(/beeldmerk — source: rijksoverheid\.nl/)
		expect(logo).toContain('fill="#154273"')
	})

	it("keeps every corner square, the source's border-radius none", () => {
		const none = ramp.get('--rijkshuisstijl-border-radius-none')
		expect(none).toBe('0px')
		expect(light['--nldesign-border-radius-small']).toBe(none)
		expect(light['--nldesign-border-radius']).toBe(none)
		expect(light['--nldesign-border-radius-large']).toBe(none)
		// The Utrecht bridge reads these first; the generated set gives them 4px.
		for (const component of [
			'button',
			'textbox',
			'textarea',
			'select',
			'listbox',
			'alert',
			'status-badge',
			'data-badge',
		]) {
			expect(light[`--utrecht-${component}-border-radius`]).toBe(none)
		}
	})

	it('reaches AA in the light', () => {
		const white = '#ffffff'
		const ground = ramp.get('--rijkshuisstijl-color-cool-grey-100')
		expect(
			contrast(light['--nldesign-color-text-muted'], white),
		).toBeGreaterThanOrEqual(4.5)
		expect(
			contrast(light['--nldesign-color-text-muted'], ground),
		).toBeGreaterThanOrEqual(4.5)
		expect(
			contrast(light['--nldesign-color-error'], white),
		).toBeGreaterThanOrEqual(4.5)
		expect(
			contrast('#154273', light['--nldesign-color-primary-light']),
		).toBeGreaterThanOrEqual(4.5)
		expect(
			contrast(light['--nldesign-color-border-dark'], white),
		).toBeGreaterThanOrEqual(3)
	})

	it("gives every overridden colour the source's dark twin, AA on the source's dark ground", () => {
		const background = dark['--nldesign-color-background']
		expect(background, "the dark ground is the source's dark wit").toBe(
			ramp.get('--rijkshuisstijl-color-dark-wit'),
		)
		for (const name of [
			'--nldesign-color-text',
			'--nldesign-color-primary',
			'--nldesign-color-primary-text',
			'--nldesign-color-link',
			'--nldesign-color-border',
			'--nldesign-color-border-dark',
			'--nldesign-color-text-muted',
			'--nldesign-color-background-darker',
			'--nldesign-color-placeholder-dark',
			'--nldesign-color-error',
			'--nldesign-color-error-hover',
		]) {
			expect(dark[name], `${name} has a dark value`).toMatch(/^#[0-9a-f]{6}$/)
		}
		expect(dark['--nldesign-color-primary']).toBe(
			ramp.get('--rijkshuisstijl-color-dark-lintblauw-500'),
		)
		expect(dark['--nldesign-color-link']).toBe(
			ramp.get('--rijkshuisstijl-color-dark-donkerblauw-500'),
		)
		expect(dark['--nldesign-color-text']).toBe(
			ramp.get('--rijkshuisstijl-color-dark-cool-grey-900'),
		)
		for (const name of [
			'--nldesign-color-text',
			'--nldesign-color-text-muted',
			'--nldesign-color-link',
			'--nldesign-color-primary',
			'--nldesign-color-error',
		]) {
			expect(
				contrast(dark[name], background),
				`${name} on the dark ground`,
			).toBeGreaterThanOrEqual(4.5)
		}
		expect(
			contrast(
				dark['--nldesign-color-primary-text'],
				dark['--nldesign-color-primary'],
			),
		).toBeGreaterThanOrEqual(4.5)
		expect(
			contrast(dark['--nldesign-color-border-dark'], background),
		).toBeGreaterThanOrEqual(3)
		// Both dark scopes carry the same values.
		expect(declarations(darkScopes[0].body)).toEqual(
			declarations(darkScopes[1].body),
		)
	})

	it('hangs the login lint in the dark in dark lintblauw 500 with the map in the dark wit, in both dark scopes', () => {
		expect(loginDark).toHaveLength(2)
		for (const scope of loginDark) {
			expect(scope.selector).toContain('body#body-login')
			expect(scope.selector).toContain('body.guest')
			const login = declarations(scope.body)
			expect(login['--nldesign-color-logo-background']).toBe(
				ramp.get('--rijkshuisstijl-color-dark-lintblauw-500'),
			)
			expect(login['--nldesign-logo-filter']).toBe('brightness(0)')
			expect(Object.keys(login).sort()).toEqual([
				'--nldesign-color-logo-background',
				'--nldesign-logo-filter',
			])
		}
		expect(declarations(loginDark[0].body)).toEqual(
			declarations(loginDark[1].body),
		)
		// The dark wit on the dark lint: the map stays legible.
		expect(
			contrast(
				dark['--nldesign-color-primary-text'],
				ramp.get('--rijkshuisstijl-color-dark-lintblauw-500'),
			),
		).toBeGreaterThanOrEqual(4.5)
	})

	it('draws the SignIn board on the light workplace: lint and caption in one grid, a flat square panel, no colour of its own', () => {
		const vars = rules.find((rule) => rule.selector === ':root body#body-login')
		expect(vars.body).toContain(
			'--thematiq-login-brand-color: var(--nldesign-color-primary)',
		)
		expect(vars.body).toContain(
			'--thematiq-login-aside-ground: var(--rijkshuisstijl-color-cool-grey-100)',
		)
		expect(vars.body).toContain('--thematiq-login-aside-radius: 0')
		expect(vars.body).toContain('--thematiq-login-feature-radius: 0')
		const grid = rules.find(
			(rule) =>
				rule.selector
				=== ':root body#body-login[data-thematiq-login-aside] #header.header-guest[data-thematiq-login-brand]',
		)
		expect(grid.body).toContain(
			'grid-template-columns: 1fr var(--nldesign-size-lint) 1fr',
		)
		expect(grid.body).toContain(
			"grid-template-areas: '. image .' '. image caption'",
		)
		// 60px from the lint's foot to the heading, over the workplace layout's 36px.
		expect(grid.body).toContain('margin-bottom: 60px !important')
		expect(
			rules.filter(
				(rule) =>
					/margin-bottom: \d+px !important/.test(rule.body)
					&& rule.selector.includes('[data-thematiq-login-brand]')
					&& !rule.selector.includes(' .'),
			),
		).toHaveLength(1)
		// The caption in lintblauw, over the shared `#header *` header text.
		const words = rules.find((rule) =>
			rule.selector.endsWith('.thematiq-login-brand > *'),
		)
		expect(words.body).toContain(
			'color: var(--thematiq-login-brand-color) !important',
		)
		const caption = rules.find((rule) =>
			rule.selector.endsWith('.thematiq-login-brand'),
		)
		expect(caption.body).toContain('grid-area: caption')
		const board = rules.filter(
			(rule) =>
				/thematiq-login|data-thematiq-login/.test(rule.selector)
				|| /--thematiq-login/.test(rule.body),
		)
		expect(board.length).toBeGreaterThan(5)
		for (const rule of board) {
			expect(rule.body).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i)
		}
		const darkGround = rules.filter(
			(rule) =>
				isLogin(rule)
				&& isDark(rule)
				&& rule.body.includes('--thematiq-login-aside-ground'),
		)
		expect(darkGround).toHaveLength(2)
	})

	it('draws the SignInDark board: a dark panel ground, cards in the dark wit with a hairline, no filled feature card', () => {
		const dark = rules.filter(
			(rule) =>
				isDark(rule)
				&& rule.body.includes('--nldesign-color-background-darker'),
		)
		expect(dark).toHaveLength(2)
		for (const rule of dark) {
			expect(rule.body).toContain('--nldesign-color-background-dark: #090b0e')
		}
		const cards = rules.find(
			(rule) =>
				isDark(rule)
				&& rule.selector.includes(
					':is(.thematiq-login-aside__figure, .thematiq-login-aside__feature)',
				),
		)
		expect(cards.body).toContain('background: var(--nldesign-color-background)')
		expect(cards.body).toContain(
			'border: 1px solid var(--nldesign-color-border)',
		)
		const accents = rules.find(
			(rule) =>
				isDark(rule)
				&& rule.selector.includes(
					':is(.thematiq-login-aside__value, .thematiq-login-aside__title)',
				),
		)
		expect(accents.body).toContain('color: var(--nldesign-color-primary)')
	})

	it('draws the Header board as one workplace bar: square controls, a lintblauw rule, the written create button, no colour of its own', () => {
		const entry = JSON.parse(read('token-sets.json')).find(
			(set) => set.id === 'rijkshuisstijl',
		)
		expect(entry.layout).toEqual({
			workplace_layout: 'light',
			header_style: 'workplace',
			navigation_entry_style: 'flat',
			navigation_settings_icon: 'filled',
		})
		const flags = rules.find((rule) => rule.selector === 'html')
		expect(flags.body).toContain('--thematiq-quick-add-labelled: 1')
		expect(flags.body).toContain('--thematiq-bell-count: 1')
		expect(flags.body).toContain('--thematiq-bell-badge-fixed: 1')
		expect(flags.body).toContain('--thematiq-bell-size: 24px')
		const bar = rules.find(
			(rule) => rule.selector === ':root body:not(#body-login) #header',
		)
		// The board's rule is a 2px band under the 72px row, not a border: !important beats the shared hairline.
		expect(bar.body).toContain('border-bottom: 0 !important')
		expect(bar.body).toContain('padding-block-end: 2px !important')
		expect(bar.body).toMatch(
			/linear-gradient\(var\(--rijkshuisstijl-color-lintblauw-300\), var\(--rijkshuisstijl-color-lintblauw-300\)\) bottom \/ 100% 2px no-repeat/,
		)
		// The bell and the contacts: 48px tall, the 24px icon in the primary.
		const tools = rules.find((rule) =>
			rule.selector.endsWith(
				'#header :is(#notifications, #contactsmenu) .header-menu__trigger',
			),
		)
		expect(tools.body).toContain('height: 48px !important')
		expect(tools.body).toContain(
			'color: var(--nldesign-color-primary) !important',
		)
		const toolIcons = rules.find((rule) =>
			rule.selector.endsWith(
				'#header :is(.notifications-button__icon, .contactsmenu__trigger-icon)',
			),
		)
		expect(toolIcons.body).toContain('width: 24px !important')
		// From 1280px the field takes the board's 247px where there is room and gives way to the pins.
		const search = rules.filter((rule) =>
			rule.selector.endsWith('#header .unified-search-menu'),
		)
		expect(
			search.some(
				(rule) =>
					rule.body.includes('flex: 1 1 247px')
					&& rule.body.includes('max-width: 247px')
					&& rule.body.includes('min-width: 170px'),
			),
		).toBe(true)
		// The pins never shrink, so the five pins stay on the bar's one row.
		const pins = rules.find((rule) =>
			rule.selector.endsWith('#header .thematiq-app-pins'),
		)
		expect(pins.body).toContain('flex: none')
		// The board's field: the 20px magnifier 12px in (1px edge + 11px), the 17px text at 40px.
		const box = rules.find(
			(rule) =>
				rule.selector
				=== ':root body:not(#body-login) #header :is(.unified-search-input__button, .unified-search-input__field)',
		)
		expect(box.body).toContain('font-size: 17px !important')
		// The box itself is the shared rule's, from the set's tokens.
		const tokens = rules.find((rule) => rule.selector === ':root')
		expect(tokens.body).toContain('--thematiq-search-height: 44px')
		expect(tokens.body).toContain('--thematiq-search-radius: 0')
		const field = rules.find(
			(rule) =>
				rule.selector
				=== ':root body:not(#body-login) #header .unified-search-input__button',
		)
		expect(field.body).toContain('padding-inline: 11px 12px !important')
		expect(field.body).toContain('gap: 8px !important')
		const icon = rules.find(
			(rule) =>
				rule.selector
				=== ':root body:not(#body-login) #header .unified-search-input__icon',
		)
		expect(icon.body).toContain('width: 20px !important')
		// The label's size is the shared rule's, from the token.
		expect(tokens.body).toContain('--thematiq-bar-search-size: 17px')
		// The map beside the organisation: the set ships it as its emblem, which the brand block draws.
		const emblem = read('img/logos/rijkshuisstijl-emblem.svg')
		expect(emblem).toContain('viewBox="0 0 48 57"')
		expect(emblem).toContain('aria-hidden="true"')
		expect(emblem.match(/<path[^>]*d="([^"]+)"/)[1]).toBe(
			read('img/logos/rijkshuisstijl.svg').match(/<path[^>]*d="([^"]+)"/)[1],
		)
		const header = rules.filter(
			(rule) => rule.selector.includes('#header') && !isLogin(rule),
		)
		expect(header.length).toBeGreaterThan(10)
		for (const rule of header) {
			expect(rule.body, rule.selector).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i)
			// The person's initials sit on a disc on the board; every control is square.
			// The bell's count is the board's round pill too (rijkshuisstijl/Header).
			if (
				!rule.selector.includes('__avatar')
				&& !rule.selector.includes('#notifications')
			) {
				expect(rule.body, rule.selector).not.toMatch(
					/border-radius:\s*[1-9]/,
				)
			}
		}
		// The drawn map only while the block has no emblem: never two maps.
		const brand = rules.find((rule) =>
			rule.selector.endsWith(
				'#header a.thematiq-brand:not(:has(.thematiq-brand__emblem))::before',
			),
		)
		expect(brand.body).toContain('var(--nldesign-logo-url, none)')
	})

	it('draws the Sidebar board: a 264px panel, 54px rows in the link blue, the open row bold without a fill, square create button, no colour of its own', () => {
		const nav = rules.filter((rule) =>
			rule.selector.includes('#app-navigation-vue'),
		)
		expect(nav.length).toBeGreaterThan(10)
		for (const rule of nav) {
			expect(rule.body, rule.selector).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i)
		}
		const panel = nav.find((rule) =>
			rule.selector.endsWith(
				'#app-navigation-vue:not(.app-navigation__content)',
			),
		)
		expect(panel.body).toContain('width: 264px !important')
		// Row height and the square corner are the shared entry rules, by token.
		expect(overrides).toContain('--thematiq-nav-entry-fixed: 1')
		expect(overrides).toContain('--thematiq-nav-entry-square: 1')
		expect(overrides).toContain('--thematiq-nav-entry-height: 54px')
		const idle = nav.find((rule) =>
			rule.selector.includes('.app-navigation-entry:not(.active)'),
		)
		expect(idle.body).toContain(
			'color: var(--rijkshuisstijl-color-foreground-link) !important',
		)
		const open = nav.find((rule) =>
			rule.selector.endsWith(
				'#app-navigation-vue .app-navigation-entry.active',
			),
		)
		expect(open.body).toContain('background-color: transparent !important')
		const create = nav.find((rule) =>
			rule.selector.endsWith('.cn-app-nav__primary-action .button-vue'),
		)
		expect(create.body).toContain('border-radius: 0 !important')
		expect(create.body).toContain('height: 48px !important')
	})

	it('draws a navigation count as a 24px pill on the primary, the attention count donkergeel 500 with ink figures', () => {
		const find = (end) =>
			rules.find(
				(rule) =>
					rule.selector
					=== `:root :is(#content, #content-vue) #app-navigation-vue ${end}`,
			)
		for (const pill of [
			find('.cn-app-nav__count'),
			find('.counter-bubble__counter'),
		]) {
			expect(pill.body).toMatch(/min-width: 24px/)
			expect(pill.body).toMatch(/height: 24px/)
			expect(pill.body).toMatch(/border-radius: 999px/)
			expect(pill.body).toMatch(
				/background(-color)?: var\(--nldesign-color-primary\)/,
			)
			expect(pill.body).toMatch(/color: var\(--nldesign-color-primary-text\)/)
		}
		const attention = find('.cn-app-nav__count--attention')
		expect(attention.body).toContain(
			'background: var(--rijkshuisstijl-color-donkergeel-500)',
		)
		expect(attention.body).toContain('color: var(--color-main-text)')
		expect(ramp.get('--rijkshuisstijl-color-donkergeel-500')).toBe('#ffb612')
	})

	it("writes a row's next action as a bold 14px lintblauw link, with no edge and no ground", () => {
		const button = rules.find(
			(rule) =>
				rule.selector
				=== ':root body:not(#x):not(#y) .cn-cell-renderer__next-action.button-vue',
		)
		expect(button.body).toContain('border-color: transparent !important')
		expect(button.body).toContain('background: transparent !important')
		expect(button.body).toContain('font-size: 14px !important')
		expect(button.body).toContain('font-weight: 700 !important')
		const words = rules.find((rule) =>
			rule.selector.startsWith(
				':root body:not(#x):not(#y) .cn-cell-renderer__next-action.button-vue, ',
			),
		)
		expect(words.selector).toContain(
			':is(.button-vue__wrapper, .button-vue__text)',
		)
		expect(words.body).toContain(
			'color: var(--nldesign-color-primary) !important',
		)
	})

	it("draws the ministry's navigation: a 264px box with a 1px rule at its end, 20px link-blue rows, the open row bold without a fill, Advanced a 54px row in 20px link blue", () => {
		const NAV = ':root :is(#content, #content-vue)'
		const find = (selector) => rules.find((rule) => rule.selector === selector)
		const box = find(`${NAV} .app-navigation:has(#app-navigation-vue)`)
		expect(box.body).toContain('width: 264px !important')
		expect(box.body).toContain(
			'border-inline-end: 1px solid var(--rijkshuisstijl-color-cool-grey-300) !important',
		)
		const name = find(`${NAV} #app-navigation-vue .app-navigation-entry__name`)
		expect(name.body).toContain('font-size: 20px !important')
		const idle = rules.find((rule) =>
			rule.selector.startsWith(
				`${NAV} #app-navigation-vue .app-navigation-entry:not(.active) :is(`,
			),
		)
		expect(idle.body).toContain(
			'color: var(--rijkshuisstijl-color-foreground-link) !important',
		)
		expect(
			find(`${NAV} #app-navigation-vue .app-navigation-entry.active`).body,
		).toContain('background-color: transparent !important')
		const open = rules.find((rule) =>
			rule.selector.startsWith(
				`${NAV} #app-navigation-vue .app-navigation-entry.active :is(`,
			),
		)
		expect(open.body).toContain('font-weight: 700 !important')
		const advanced = find(
			`${NAV} #app-navigation-vue [data-testid='cn-nav-settings'] > div:first-child > .button-vue`,
		)
		expect(advanced.body).toContain('height: 54px !important')
		expect(advanced.body).toContain('font-size: 20px !important')
		expect(advanced.body).toContain(
			'color: var(--rijkshuisstijl-color-foreground-link) !important',
		)
	})

	it('draws the start pages: a 1280px column, square hairline cards with 24px lintblauw titles, no colour of its own', () => {
		const sheet = read('css/token-overrides/rijkshuisstijl.css')
		expect(sheet).toMatch(/--thematiq-launchpad-column-fixed:\s*1;/)
		expect(sheet).toMatch(/--thematiq-launchpad-column-pad:\s*22px;/)
		expect(sheet).toMatch(/--thematiq-launchpad-item-margin:\s*10px;/)
		const cards = rules.filter(
			(rule) =>
				rule.selector.includes('.cn-widget-wrapper')
				|| rule.selector.includes('#launchpad-app'),
		)
		expect(cards.length).toBeGreaterThan(5)
		for (const rule of cards) {
			expect(rule.body, rule.selector).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i)
			expect(rule.body, rule.selector).not.toMatch(/border-radius:\s*[1-9]/)
		}
		const title = cards.find((rule) =>
			rule.selector.endsWith('.cn-widget-wrapper__title'),
		)
		expect(title.body).toContain('font-size: 24px !important')
		expect(title.body).toContain(
			'color: var(--nldesign-color-primary) !important',
		)
	})

	it("runs the start page flush under the bar: no page margin, no rounded page, a 24px lintblauw section heading in launchpad's own bold", () => {
		const sets = JSON.parse(read('token-sets.json'))
		expect(sets.find((s) => s.id === 'rijkshuisstijl').shell).toBe('full-bleed')
		expect(read('css/shell-full-bleed.css')).toMatch(
			/--body-container-margin:\s*0px;[\s\S]*--body-container-radius:\s*0px;/,
		)
		expect(
			rules.find((rule) => rule.selector === 'body:not(#body-login)'),
		).toBeUndefined()
		const heading = rules.find(
			(rule) =>
				rule.selector
				=== ':root #launchpad-app .lp-section-heading .lp-section-heading__title',
		)
		expect(heading.body).toContain('font-size: 24px !important')
		expect(heading.body).toContain(
			'color: var(--nldesign-color-primary) !important',
		)
		// The weight stays launchpad's own (SectionHeadingWidget.vue draws 700).
		expect(heading.body).not.toMatch(/font-weight/)
		expect(ramp.get('--rijkshuisstijl-color-lintblauw-500')).toBe('#154273')
		expect(set).toMatch(/--nldesign-color-primary:\s*#154273;/i)
	})

	it('draws the case overview section cards as the start page cards: square, hairline, 24px lintblauw titles', () => {
		const card = rules.find((rule) =>
			rule.selector.endsWith(
				'.case-overview-sections .case-overview-sections__card',
			),
		)
		expect(card.body).toContain('border-radius: 0 !important')
		expect(card.body).toContain(
			'border-color: var(--rijkshuisstijl-color-cool-grey-300) !important',
		)
		const title = rules.find((rule) =>
			rule.selector.endsWith('.case-overview-sections__head h3'),
		)
		expect(title.body).toContain('font-size: 24px !important')
		expect(title.body).toContain('font-weight: 700 !important')
		expect(title.body).toContain(
			'color: var(--nldesign-color-primary) !important',
		)
		for (const rule of [card, title]) {
			expect(rule.body, rule.selector).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i)
		}
	})

	it('draws the greeting line 20px regular and the case rows with the hairline on top', () => {
		const line = rules.find((rule) =>
			rule.selector.endsWith('.lp-title-widget .lp-title-widget__summary'),
		)
		expect(line.body).toContain('font-size: 20px !important')
		expect(line.body).toContain('font-weight: 400 !important')
		const row = rules.find((rule) =>
			rule.selector.endsWith('.assigned-cases-widget .cn-status-list__item'),
		)
		expect(row.body).toContain('padding-block: 12px !important')
		expect(row.body).toContain(
			'border-top: 1px solid var(--rijkshuisstijl-color-cool-grey-300) !important',
		)
		for (const rule of [line, row]) {
			expect(rule.body, rule.selector).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i)
		}
	})

	it('draws the data tables as the source table: a 16px bold head on a 2px rule, 16px cells with a 1px rule', () => {
		const head = rules.find((rule) =>
			rule.selector.endsWith(
				'.cn-data-table thead:not(.cn-data-table__hidden-head) th',
			),
		)
		expect(head.body).toContain('font-size: 16px !important')
		expect(head.body).toContain('font-weight: 700 !important')
		expect(head.body).toContain('background: transparent !important')
		expect(head.body).toContain(
			'border-bottom: 2px solid var(--rijkshuisstijl-color-cool-grey-300) !important',
		)
		const cell = rules.find((rule) =>
			rule.selector.endsWith('.cn-data-table tbody td'),
		)
		expect(cell.body).toContain('padding: 12px !important')
		expect(cell.body).toContain('font-size: 16px !important')
		expect(cell.body).toContain(
			'border-bottom: 1px solid var(--rijkshuisstijl-color-cool-grey-300) !important',
		)
		for (const rule of [head, cell]) {
			expect(rule.body, rule.selector).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i)
		}
	})

	it('draws the start page greeting on a white band over the cool-grey 50 ground', () => {
		const ground = rules.find((rule) =>
			rule.selector.endsWith(
				'#app-content-vue:has(#launchpad-app .lp-title-widget)',
			),
		)
		expect(ground.body).toContain(
			'background-color: var(--rijkshuisstijl-color-cool-grey-50) !important',
		)
		const band = rules.find((rule) =>
			rule.selector.endsWith(
				'.grid-stack-item:has(.lp-title-widget) > .grid-stack-item-content',
			),
		)
		expect(band.body).toContain(
			'border-bottom: 1px solid var(--rijkshuisstijl-color-cool-grey-300) !important',
		)
		expect(band.body).toContain(
			'background: var(--color-main-background) !important',
		)
		for (const rule of [ground, band]) {
			expect(rule.body, rule.selector).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i)
		}
	})

	it('draws the list page title 30px bold lintblauw and the table card square', () => {
		const title = rules.find((rule) =>
			rule.selector.endsWith('.cn-page-header .cn-page-header__title'),
		)
		expect(title.body).toContain('font-size: 30px !important')
		expect(title.body).toContain('font-weight: 700 !important')
		expect(title.body).toContain(
			'color: var(--nldesign-color-primary) !important',
		)
		const card = rules.find((rule) =>
			rule.selector.endsWith('.cn-index-page__main--table'),
		)
		expect(card.body).toContain('border-radius: 0 !important')
		for (const rule of [title, card]) {
			expect(rule.body, rule.selector).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i)
		}
	})

	it('draws the case page head without the list pager, as the board', () => {
		const pager = rules.find((rule) =>
			rule.selector.endsWith('.cn-detail-page .cn-detail-page__list-nav'),
		)
		expect(pager.selector).toContain(':is(#content, #content-vue)')
		expect(pager.body).toContain('display: none !important')
	})

	it('draws every container square and leaves the control radius alone', () => {
		const look = rules.find((rule) =>
			rule.selector.includes(':is(#content, #content-vue) .cn-look-board,'),
		)
		expect(look.body).toContain('--cn-board-card-radius: 0px')
		expect(look.body).toContain('--cn-tab-radius: 0px')
		const containers = rules.find((rule) =>
			rule.selector.includes('.cn-next-step-card--board'),
		)
		expect(containers.selector).toContain('.cn-tabs--board .cn-tabs__content')
		expect(containers.body).toContain('border-radius: 0 !important')
		for (const rule of rules) {
			expect(rule.body, rule.selector).not.toMatch(
				/--border-radius-element\s*:|--cn-board-control-radius\s*:/,
			)
		}
	})

	it('paints the bell and contacts icons in lintblauw on the icon itself', () => {
		const icons = rules.find((rule) =>
			rule.selector.endsWith(
				'#header :is(.notifications-button__icon, .contactsmenu__trigger-icon)',
			),
		)
		expect(icons.body).toContain(
			'color: var(--nldesign-color-primary) !important',
		)
	})

	it('draws the case page head as a square hairline card with a 30px lintblauw title', () => {
		const head = rules.find((rule) =>
			rule.selector.endsWith('.cn-look-board .cn-detail-page__header--board'),
		)
		expect(head.body).toContain(
			'border: 1px solid var(--rijkshuisstijl-color-cool-grey-300)',
		)
		// Square corners come from the shared --thematiq-detail-header-card rule.
		expect(overrides).toMatch(/--thematiq-detail-header-card:\s*1;/)
		const title = rules.find((rule) =>
			rule.selector.endsWith(
				'.cn-detail-page__header--board .cn-detail-page__title',
			),
		)
		expect(title.body).toContain('font-size: 30px !important')
		// The shared --thematiq-detail-title-colored rule paints the token.
		expect(overrides).toMatch(/--thematiq-detail-title-colored:\s*1;/)
		expect(title.body).toContain(
			'--thematiq-detail-title-color: var(--nldesign-color-primary)',
		)
		for (const rule of [head, title]) {
			expect(rule.body, rule.selector).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i)
		}
	})

	it('draws the case page on the cool-grey 50 ground, a 360px side column and a hairline under each card title', () => {
		const ground = rules.find((rule) =>
			rule.selector.includes(':has(.cn-look-board.cn-detail-page)'),
		)
		expect(ground.body).toContain('var(--rijkshuisstijl-color-cool-grey-50)')
		// Three ids, over the shared main-background rule's two (`:is(#content, #content-vue) #app-content-vue`).
		expect(ground.selector).toBe(
			':root :is(#content, #content-vue) #app-content-vue:not(#x):has(.cn-look-board.cn-detail-page)',
		)
		// The 360px side column comes from the shared board detail side flag.
		expect(read('css/token-overrides/rijkshuisstijl.css')).toMatch(
			/--thematiq-board-detail-side-fixed:\s*1;/,
		)
		const head = rules.find((rule) =>
			rule.selector.endsWith(
				'.cn-detail-page__catalog-card > .cn-widget-wrapper__header',
			),
		)
		expect(head.body).toContain(
			'border-bottom: 1px solid var(--rijkshuisstijl-color-cool-grey-300)',
		)
		for (const rule of [ground, head]) {
			expect(rule.body, rule.selector).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i)
		}
	})

	it('rules the start page lists, writes the link card labels 16px and frames the news cards with one hairline', () => {
		const rows = rules.find(
			(rule) =>
				rule.selector.includes(
					'.attention-widget--list .attention-widget__item',
				) && rule.selector.includes('.calendar-widget__agenda-row'),
		)
		expect(rows.body).toContain(
			'border-top: 1px solid var(--rijkshuisstijl-color-cool-grey-300)',
		)
		const label = rules.find((rule) =>
			rule.selector.endsWith(
				'.cn-links-widget__link--text-card) .cn-links-widget__label',
			),
		)
		expect(label.body).toContain('font-size: 16px !important')
		expect(label.body).toContain('font-weight: 600 !important')
		const news = rules.find((rule) =>
			rule.selector.endsWith('#launchpad-app .announcements-widget__card'),
		)
		expect(news.body).toContain('border-bottom-width: 1px !important')
		const chip = rules.find((rule) =>
			rule.selector.endsWith('.announcements-widget__card-chip'),
		)
		expect(chip.body).toContain('border-radius: 0 !important')
		const team = rules.find((rule) =>
			rule.selector.includes(':has(.cn-people-widget--avatars)'),
		)
		expect(team.body).toContain('font-size: 16px !important')
		for (const rule of [rows, label, news, chip, team]) {
			expect(rule.body, rule.selector).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i)
		}
	})

	it('has notes on its reference page', () => {
		expect(read('docs/reference/token-set-notes/rijkshuisstijl.md')).toContain(
			'## How the Rijkshuisstijl colours map onto Nextcloud',
		)
	})
})

const srgb = (hex) =>
	[1, 3, 5].map((i) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255
		return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
	})
const luminance = (hex) => {
	const [r, g, b] = srgb(hex)
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a, b) {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
	return (hi + 0.05) / (lo + 0.05)
}
