/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/frankendesk-token-set/spec.md
 *
 * La Frankendesk on a real instance (thematiq#1021): which stylesheets a page
 * loads with the set active, what its tokens resolve to, whether the logo
 * reaches the header, and the contrast of every foreground the set names in
 * light mode and in both dark scopes.
 *
 * The unit spec (tests/vitest/frankendeskTokenSet.spec.js) resolves the
 * shipped files in load order. This one asks the browser, so it also catches
 * a layer the server does not emit, a url that 404s, or a rule a later layer
 * beats.
 *
 * IT CHANGES THE ACTIVE TOKEN SET. `applyThemeState()` records the set it
 * found and `afterAll` puts it back. Run it on a disposable instance, never on
 * the shared dev instance (tests/e2e/base-url.ts refuses that unless named).
 *
 * Dark mode is entered without touching the user's theme preference: the OS
 * scope through `emulateMedia`, the explicit scope by setting the attributes
 * Nextcloud sets on <body> for a chosen dark theme. Each dark test first
 * asserts the starting `data-theme-default` state, so a change in Nextcloud's
 * attribute vocabulary fails here instead of passing vacuously.
 */
import { test, expect, type Page } from '@playwright/test'

import { adminContext, coreLogoUploaded } from './_fixtures'
import {
	PROBE_URL,
	applyThemeState,
	bodyVar,
	contrastRatio,
	designSystem,
	parseRgb,
	repoFile,
	resolveColor,
	restoreThemeState,
	rootDeclarations,
	rootVar,
	thematiqLayers,
	tokenSetManifest,
	type ThemeSnapshot,
} from './_theme-state'

const SET_ID = 'frankendesk'

/**
 * The page under the set in light mode. Neither the bundle nor the set
 * declares `--nldesign-color-background` in light (Nextcloud paints the page),
 * so it is the manifest's background, the same fallback the dark generator
 * uses. The dark variant declares it.
 */
const PAGE_BACKGROUND = (
	tokenSetManifest().find((s) => s.id === SET_ID) as unknown as {
		theming: { background_color: string }
	}
).theming.background_color

/** Every foreground the set names, on the surface it sits on (the spec's list). */
const TEXT_PAIRS: Array<[string, string]> = [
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

/** WCAG relative luminance of an rgb() string. */
function luminance(rgb: string): number {
	const [r, g, b] = parseRgb(rgb).map((c, i) => {
		if (i === 3) return c
		const s = c / 255
		return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
	})
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The computed style of the header logo. */
async function headerLogo(page: Page) {
	const logo = page.locator('#header .logo').first()
	await logo.waitFor({ state: 'attached', timeout: 20_000 })
	return logo.evaluate((el) => {
		const s = getComputedStyle(el)
		return {
			image: s.backgroundImage,
			mask: s.maskImage || (s as any).webkitMaskImage,
			fill: s.backgroundColor,
		}
	})
}

/** Each pair resolved on <body> and measured, as `fg on bg = ratio`. */
async function failingPairs(page: Page): Promise<string[]> {
	const failures: string[] = []
	for (const [fg, bg] of TEXT_PAIRS) {
		const f = await bodyVar(page, fg)
		let b = await bodyVar(page, bg)
		if (b === '' && bg === '--nldesign-color-background') {
			b = PAGE_BACKGROUND
		}
		expect(f, `${fg} must resolve on body`).not.toBe('')
		expect(b, `${bg} must resolve on body`).not.toBe('')
		const ratio = contrastRatio(
			await resolveColor(page, f),
			await resolveColor(page, b),
		)
		if (ratio < 4.5) {
			failures.push(`${fg} ${f} on ${bg} ${b} = ${ratio.toFixed(2)}:1`)
		}
	}
	return failures
}

/** The workplace layer's surfaces in the DSFR dark scheme (the spec's list). */
const DARK_SURFACES: Array<[string, string]> = [
	['--frankendesk-workplace-ground', '#161616'],
	['--frankendesk-workplace-card', '#1e1e1e'],
	['--frankendesk-workplace-field', '#242424'],
	['--frankendesk-workplace-line', '#3a3a3a'],
	['--frankendesk-workplace-link', '#8585f6'],
	['--frankendesk-workplace-muted', '#929292'],
]

/** Workplace text on the surface it sits on: 4.5:1. */
const WORKPLACE_TEXT_PAIRS: Array<[string, string]> = [
	['--frankendesk-workplace-ink', '--frankendesk-workplace-ground'],
	['--frankendesk-workplace-text', '--frankendesk-workplace-card'],
	['--frankendesk-workplace-muted', '--frankendesk-workplace-card'],
	['--frankendesk-workplace-subtle', '--frankendesk-workplace-ground'],
	['--frankendesk-workplace-link', '--frankendesk-workplace-card'],
	['--frankendesk-workplace-chip-text', '--frankendesk-workplace-chip'],
	['--frankendesk-workplace-button-text', '--frankendesk-workplace-button'],
]

/** The field edge on the field and the button outline on the card: 3:1. */
const WORKPLACE_EDGE_PAIRS: Array<[string, string]> = [
	['--frankendesk-workplace-field-edge', '--frankendesk-workplace-field'],
	['--frankendesk-workplace-control-edge', '--frankendesk-workplace-card'],
]

/** Every workplace pair resolved on <body>, failures as `fg on bg = ratio`. */
async function failingWorkplacePairs(page: Page): Promise<string[]> {
	const failures: string[] = []
	const pairs: Array<[string, string, number]> = [
		...WORKPLACE_TEXT_PAIRS.map(
			([f, b]) => [f, b, 4.5] as [string, string, number],
		),
		...WORKPLACE_EDGE_PAIRS.map(
			([f, b]) => [f, b, 3] as [string, string, number],
		),
	]
	for (const [fg, bg, min] of pairs) {
		const f = await bodyVar(page, fg)
		const b = await bodyVar(page, bg)
		expect(f, `${fg} must resolve on body`).not.toBe('')
		expect(b, `${bg} must resolve on body`).not.toBe('')
		const ratio = contrastRatio(
			await resolveColor(page, f),
			await resolveColor(page, b),
		)
		if (ratio < min) {
			failures.push(
				`${fg} ${f} on ${bg} ${b} = ${ratio.toFixed(2)}:1 (< ${min}:1)`,
			)
		}
	}
	return failures
}

/** Every workplace variable the pairs name, resolved on <body>. */
async function workplaceValues(page: Page): Promise<Record<string, string>> {
	const names = new Set<string>()
	for (const [f, b] of [...WORKPLACE_TEXT_PAIRS, ...WORKPLACE_EDGE_PAIRS]) {
		names.add(f)
		names.add(b)
	}
	const out: Record<string, string> = {}
	for (const name of names) {
		out[name] = await resolveColor(page, await bodyVar(page, name))
	}
	return out
}

/** Start from the auto theme: no explicit choice on <body>. */
async function expectAutoTheme(page: Page): Promise<void> {
	const attrs = await page.evaluate(() => ({
		dark: document.body.hasAttribute('data-theme-dark'),
		light: document.body.hasAttribute('data-theme-light'),
		themes: document.body.getAttribute('data-themes') ?? '',
	}))
	expect(attrs.dark, 'precondition: no explicit dark theme').toBe(false)
	expect(attrs.light, 'precondition: no explicit light theme').toBe(false)
	expect(attrs.themes).not.toContain('dark')
}

/** Enter the explicit dark scope the way Nextcloud marks a chosen dark theme. */
async function chooseDarkTheme(page: Page): Promise<void> {
	await page.evaluate(() => {
		document.body.removeAttribute('data-theme-default')
		document.body.setAttribute('data-theme-dark', '')
		document.body.setAttribute('data-themes', 'dark')
	})
}

/** The two dark scopes, each entered from a freshly loaded auto-theme page. */
const DARK_SCOPES: Array<[string, (page: Page) => Promise<void>]> = [
	[
		'the OS preference',
		async (page) => {
			await page.emulateMedia({ colorScheme: 'dark' })
			await page.goto(PROBE_URL, { waitUntil: 'domcontentloaded' })
			await expectAutoTheme(page)
		},
	],
	[
		'an explicit dark theme',
		async (page) => {
			await page.emulateMedia({ colorScheme: 'light' })
			await page.goto(PROBE_URL, { waitUntil: 'domcontentloaded' })
			await expectAutoTheme(page)
			await chooseDarkTheme(page)
		},
	],
]

test.describe('La Frankendesk token set', () => {
	test.describe.configure({ mode: 'serial' })

	let snapshot: ThemeSnapshot | null = null

	test.beforeAll(async ({ browser }) => {
		const ctx = await adminContext(browser)
		const page = await ctx.newPage()
		snapshot = await applyThemeState(page, { tokenSet: SET_ID })
		await ctx.close()
	})

	test.afterAll(async ({ browser }) => {
		if (snapshot === null) return
		const ctx = await adminContext(browser)
		const page = await ctx.newPage()
		await restoreThemeState(page, snapshot)
		await ctx.close()
	})

	test.beforeEach(async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light' })
		await page.goto(PROBE_URL, { waitUntil: 'domcontentloaded' })
	})

	// @e2e frankendesk-token-set::selecting-frankendesk-loads-the-lasuite-bundle-and-one-token-file
	test('selecting frankendesk loads the lasuite bundle and one token file', async ({
		page,
	}) => {
		const layers = await thematiqLayers(page)
		const expected = [
			...designSystem('lasuite').stylesheets,
			'tokens/lasuite',
			`tokens/${SET_ID}`,
			`token-overrides/${SET_ID}`,
			'tokens/dark/lasuite',
			`tokens/dark/${SET_ID}`,
		]
		const positions = expected.map((layer) => layers.indexOf(layer))
		for (const [i, layer] of expected.entries()) {
			expect(positions[i], `${layer} must load`).toBeGreaterThanOrEqual(0)
		}
		expect([...positions].sort((a, b) => a - b)).toEqual(positions)
		// The set builds on lasuite, so the parent's tokens come first (token-set-inheritance).
		expect(layers.filter((layer) => layer === 'tokens/lasuite')).toHaveLength(1)
	})

	// @e2e frankendesk-token-set::the-set-carries-every-lasuite-token
	// The v2 "tricolore" record (openspec/changes/frankendesk-tricolore-tokens)
	// replaces the colours, the font family and every radius; every other
	// token the parent declares keeps the parent's value. The same split as
	// REPLACED in tests/vitest/frankendeskTokenSet.spec.js, asked of the page.
	test('the set carries every lasuite token', async ({ page }) => {
		const parent = rootDeclarations(repoFile('css/tokens/lasuite.css'))
		expect(
			parent.size,
			'precondition: lasuite.css declares tokens',
		).toBeGreaterThan(10)
		const replaced = /^--nldesign-(color-|font-family|border-radius)/
		const missing: string[] = []
		const drift: string[] = []
		for (const [name, value] of parent) {
			const live = await rootVar(page, name)
			if (live === '') {
				missing.push(name)
				continue
			}
			if (replaced.test(name)) continue
			const same = value.startsWith('#')
				? (await resolveColor(page, live))
					=== (await resolveColor(page, value))
				: live.replace(/\s+/g, ' ') === value
			if (!same) drift.push(`${name}: lasuite ${value}, page ${live}`)
		}
		expect(missing, 'every lasuite token is declared on the page').toEqual([])
		expect(drift).toEqual([])
	})

	// @e2e frankendesk-token-set::public-sans-square-corners
	// Public Sans, square corners (frankendesk-tricolore-tokens).
	test('the set wears the tricolore: bleu France, Public Sans, square corners', async ({
		page,
	}) => {
		expect(
			await resolveColor(
				page,
				await rootVar(page, '--nldesign-color-primary'),
			),
		).toBe(await resolveColor(page, '#000091'))
		expect(
			await resolveColor(page, await rootVar(page, '--nldesign-color-link')),
		).toBe(await resolveColor(page, '#000091'))
		for (const name of [
			'--nldesign-font-family',
			'--nldesign-body-font-family',
			'--lasuite-font-family',
		]) {
			const stack = await rootVar(page, name)
			expect(stack.split(',')[0].trim().replace(/['"]/g, ''), name).toBe(
				'Public Sans',
			)
			expect(stack).not.toMatch(/marianne/i)
		}
		const parent = rootDeclarations(repoFile('css/tokens/lasuite.css'))
		const radii = [...parent.keys()].filter((n) =>
			n.startsWith('--nldesign-border-radius'),
		)
		expect(radii.length, 'precondition: lasuite declares radii').toBeGreaterThan(
			0,
		)
		for (const name of radii) {
			expect(await rootVar(page, name), name).toBe('0')
		}
		// The set's override file declares the self-hosted faces on the page.
		const faces = await page.evaluate(() =>
			[...document.fonts]
				.filter((f) => f.family.replace(/['"]/g, '') === 'Public Sans')
				.map((f) => String(f.weight))
				.sort(),
		)
		expect(faces).toEqual(expect.arrayContaining(['400', '500', '700']))
	})

	// @e2e frankendesk-token-set::the-delta-declares-the-portal-surfaces
	test('the delta declares the portal surfaces', async ({ page }) => {
		const footer = await resolveColor(
			page,
			await rootVar(page, '--nldesign-color-footer-background'),
		)
		expect(luminance(footer)).toBeLessThan(0.05)
		// Square cards and muted #666666 body copy since the tricolore record
		// (every radius 0, muted #666666; thematiq#2643).
		expect(await rootVar(page, '--frankendesk-card-radius')).toBe('0')
		expect(
			await resolveColor(
				page,
				await rootVar(page, '--frankendesk-card-body-color'),
			),
		).toBe(await resolveColor(page, '#666666'))
	})

	// @e2e frankendesk-token-set::the-header-shows-the-la-frankendesk-mark-unmasked
	test('the header shows the La Frankendesk mark unmasked', async ({ page }) => {
		const logo = await headerLogo(page)
		const url = /url\("?([^")]+)"?\)/.exec(logo.image)?.[1]
		// An uploaded core logo wins over the set's (REQ-TPLAT-001), and is
		// shown unmasked the same way.
		expect(url, `background-image ${logo.image}`).toMatch(
			(await coreLogoUploaded(page))
				? /\/apps\/theming\/image\/logo/
				: new RegExp(`img/logos/${SET_ID}\\.svg$`),
		)
		expect(logo.mask).toBe('none')
		expect(parseRgb(logo.fill)[3]).toBe(0)

		const res = await page.request.get(url as string)
		expect(res.status()).toBe(200)
		expect(res.headers()['content-type']).toContain('image/svg+xml')
	})

	// @e2e frankendesk-token-set::light-mode-text-reaches-aa
	test('light mode text reaches AA', async ({ page }) => {
		await expectAutoTheme(page)
		expect(await failingPairs(page)).toEqual([])
	})

	for (const [scope, enter] of DARK_SCOPES) {
		// @e2e frankendesk-token-set::the-header-shows-the-dark-mark-in-dark-mode
		test(`the header shows the dark mark in dark mode (${scope})`, async ({
			page,
		}) => {
			await enter(page)
			const dark = await headerLogo(page)
			const url = /url\("?([^")]+)"?\)/.exec(dark.image)?.[1]
			expect(url, `background-image ${dark.image}`).toMatch(
				new RegExp(`img/logos/${SET_ID}-dark\\.svg$`),
			)
			expect(dark.mask).toBe('none')
			const res = await page.request.get(url as string)
			expect(res.status()).toBe(200)
			expect(res.headers()['content-type']).toContain('image/svg+xml')

			// And back: leaving dark mode brings the light mark back.
			await page.emulateMedia({ colorScheme: 'light' })
			await page.evaluate(() => {
				document.body.removeAttribute('data-theme-dark')
				document.body.setAttribute('data-themes', 'default')
				document.body.setAttribute('data-theme-default', '')
			})
			const light = await headerLogo(page)
			expect(light.image).toMatch(new RegExp(`img/logos/${SET_ID}\\.svg`))
		})

		// @e2e frankendesk-token-set::dark-mode-text-reaches-aa-in-both-dark-scopes
		test(`dark mode text reaches AA (${scope})`, async ({ page }) => {
			await enter(page)
			// Positive control: dark mode actually applied, or every pair below
			// would just be the light ones again.
			const background = await resolveColor(
				page,
				await bodyVar(page, '--nldesign-color-background'),
			)
			expect(luminance(background), 'dark page background').toBeLessThan(0.05)
			expect(await failingPairs(page)).toEqual([])
		})

		// @e2e frankendesk-token-set::the-footer-stays-a-dark-band-in-dark-mode
		test(`the footer stays a dark band in dark mode (${scope})`, async ({
			page,
		}) => {
			await enter(page)
			const footer = await resolveColor(
				page,
				await bodyVar(page, '--nldesign-color-footer-background'),
			)
			const text = await resolveColor(
				page,
				await bodyVar(page, '--nldesign-color-footer-text'),
			)
			expect(luminance(footer)).toBeLessThan(0.05)
			expect(contrastRatio(text, footer)).toBeGreaterThanOrEqual(4.5)
		})
		// @e2e frankendesk-token-set::the-dark-scopes-use-the-dsfr-dark-surfaces
		test(`the workplace uses the DSFR dark surfaces (${scope})`, async ({
			page,
		}) => {
			await enter(page)
			for (const [name, expected] of DARK_SURFACES) {
				expect(
					await resolveColor(page, await bodyVar(page, name)),
					name,
				).toBe(await resolveColor(page, expected))
			}
		})
	}

	// @e2e frankendesk-token-set::the-surfaces-reach-aa-in-light-and-dark
	test('the workplace surfaces reach AA in light and in both dark scopes', async ({
		page,
	}) => {
		await expectAutoTheme(page)
		expect(await failingWorkplacePairs(page), 'light').toEqual([])
		const light = await workplaceValues(page)

		const dark: Array<Record<string, string>> = []
		for (const [scope, enter] of DARK_SCOPES) {
			await enter(page)
			expect(await failingWorkplacePairs(page), scope).toEqual([])
			dark.push(await workplaceValues(page))
		}
		// Positive control: the dark scopes really differ from light.
		expect(dark[0]['--frankendesk-workplace-card']).not.toBe(
			light['--frankendesk-workplace-card'],
		)
		// Both dark scopes declare the same values.
		expect(dark[1]).toEqual(dark[0])
	})
})
