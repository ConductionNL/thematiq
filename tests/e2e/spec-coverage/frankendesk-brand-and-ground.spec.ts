/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * La Frankendesk's brand block, bar start, La Suite font stack, page
 * watermark and dark workplace roles, measured on a Files page as the browser
 * computes them:
 *
 *   - the brand block draws the emblem alone, 41 by 36px, and its caption is
 *     the theming name, not the slogan;
 *   - the bar starts 24px in on a wide window;
 *   - --lasuite-font-family starts with Public Sans and names no Marianne;
 *   - the page draws the Europe open source picture behind the content, the
 *     tone variant in light and the dark variant in both dark scopes;
 *   - in dark mode the brand block draws the white emblem and the workplace
 *     roles are the DSFR dark ones.
 *
 * Every "other sets" scenario runs the same probe with Zuiddrecht (or, for
 * the La Suite font stack, the plain lasuite set) active and asserts the
 * frankendesk rule is not what the page shows. The active set goes back
 * through withThemeState().
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */
import { execFileSync } from 'child_process'
import * as path from 'path'

import { test, expect, type Page } from '@playwright/test'

import { occPrefix } from '../shared-instance'

import {
	contrastRatio,
	repoFile,
	resolveColor,
	rootDeclarations,
	thematiqLayers,
	withThemeState,
} from './_theme-state'

const FILES = '/index.php/apps/files/'
const REPO_ROOT = path.resolve(__dirname, '../../..')

/** Run occ on the instance under test; null when it does not reach it. */
function occ(args: string[]): string | null {
	const prefix = occPrefix()
	try {
		return execFileSync(prefix[0], [...prefix.slice(1), ...args], {
			cwd: path.resolve(REPO_ROOT, '../..'),
			encoding: 'utf8',
			stdio: 'pipe',
		}).trim()
	} catch {
		return null
	}
}

/**
 * Run `fn` with the theming name and slogan set to known, different values,
 * and put the previous ones back (or reset them when they were unset).
 */
async function withNameAndSlogan(
	name: string,
	slogan: string,
	fn: () => Promise<void>,
): Promise<void> {
	const before: Record<string, string | null> = {
		name: occ(['config:app:get', 'theming', 'name']),
		slogan: occ(['config:app:get', 'theming', 'slogan']),
	}
	expect(
		occ(['theming:config', 'name', name]),
		'occ reaches the instance (THEMATIQ_E2E_OCC)',
	).not.toBeNull()
	occ(['theming:config', 'slogan', slogan])
	try {
		await fn()
	} finally {
		for (const key of ['name', 'slogan']) {
			const value = before[key]
			occ(
				value
					? ['theming:config', key, value]
					: ['theming:config', key, '--reset'],
			)
		}
	}
}

/** Open Files at 1440px and wait for the bar and, unless told not to, its brand block. */
async function openFiles(page: Page, brand = true): Promise<void> {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(FILES, { waitUntil: 'domcontentloaded' })
	await expect(page.locator('#header').first()).toBeVisible({ timeout: 30_000 })
	if (brand) {
		await expect(page.locator('#header a.thematiq-brand').first()).toBeVisible({
			timeout: 30_000,
		})
	}
}

/** Mark the explicit dark theme on <body>, as Nextcloud does for a chosen dark theme. */
async function chooseDarkTheme(page: Page): Promise<void> {
	await page.evaluate(() => {
		document.body.removeAttribute('data-theme-default')
		document.body.setAttribute('data-theme-dark', '')
		document.body.setAttribute('data-themes', 'dark')
	})
}

const DARK_SCOPES: Array<[string, (page: Page) => Promise<void>]> = [
	[
		'the OS preference',
		async (page) => {
			await page.emulateMedia({ colorScheme: 'dark' })
			await openFiles(page)
		},
	],
	[
		'an explicit dark theme',
		async (page) => {
			await page.emulateMedia({ colorScheme: 'light' })
			await openFiles(page)
			await chooseDarkTheme(page)
		},
	],
]

/** The brand block's logo box and the start of the bar. */
async function brandBlock(page: Page) {
	return page.evaluate(() => {
		const link = document.querySelector(
			'#header a.thematiq-brand',
		) as HTMLElement
		const mark = getComputedStyle(link, '::before')
		const header = document.querySelector('#header') as HTMLElement
		const caption = link.querySelector(
			'.thematiq-brand__caption',
		) as HTMLElement | null
		return {
			image: mark.backgroundImage,
			width: mark.width,
			height: mark.height,
			markLeft: link.getBoundingClientRect().left,
			padStart: getComputedStyle(header).paddingInlineStart,
			caption: caption === null ? null : (caption.textContent?.trim() ?? ''),
		}
	})
}

/** The url() inside a computed background-image, or null. */
function urlOf(image: string): string | null {
	return /url\("?([^")]+)"?\)/.exec(image)?.[1] ?? null
}

/** The watermark pseudo element behind the Files content. */
async function watermark(page: Page) {
	return page.evaluate(() => {
		const host =
			document.querySelector('#app-content-vue')
			?? document.querySelector('#content-vue')
			?? document.querySelector('#content')
		if (host === null) return null
		const s = getComputedStyle(host, '::before')
		return {
			image: s.backgroundImage,
			position: s.position,
			right: s.right,
			bottom: s.bottom,
			opacity: s.opacity,
			token: getComputedStyle(document.body)
				.getPropertyValue('--thematiq-page-watermark-image')
				.trim(),
		}
	})
}

/** A workplace role as the body computes it, resolved to a colour. */
async function role(page: Page, name: string): Promise<string> {
	return resolveColor(page, `var(${name})`)
}

test.describe('La Frankendesk brand block, bar start, fonts and ground', () => {
	test.describe.configure({ mode: 'serial' })

	test.beforeEach(async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'light' })
	})

	// @e2e frankendesk-token-set::the-logo-is-the-emblem-alone
	test('the brand block draws the emblem alone, 41 by 36px', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await openFiles(page)
			const brand = await brandBlock(page)
			expect(brand.width).toBe('41px')
			expect(brand.height).toBe('36px')
			const url = urlOf(brand.image)
			expect(url, `background-image ${brand.image}`).toMatch(
				/img\/logos\/frankendesk-emblem[^/]*\.svg$/,
			)
			expect(url).not.toMatch(/frankendesk(-dark)?\.svg$/)
			const res = await page.request.get(url as string)
			expect(res.status()).toBe(200)
			expect(res.headers()['content-type']).toContain('image/svg+xml')
		})
	})

	// @e2e frankendesk-token-set::the-caption-is-the-theming-name
	test("the brand block's caption is the theming name, not the slogan", async ({
		page,
		browser,
	}) => {
		const name = 'Bureau E2E Naam'
		const slogan = 'Slogan E2E die niet in de balk hoort'
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await withNameAndSlogan(name, slogan, async () => {
				await openFiles(page)
				const brand = await brandBlock(page)
				expect(brand.caption).toBe(name)
				expect(brand.caption).not.toBe(slogan)
			})
		})
	})

	// @e2e frankendesk-token-set::other-sets-keep-their-brand-block
	test('Zuiddrecht keeps its own brand block', async ({ page, browser }) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await openFiles(page)
			expect(await thematiqLayers(page)).not.toContain(
				'token-overrides/frankendesk',
			)
			const brand = await brandBlock(page)
			expect(brand.image).not.toContain('frankendesk')
			expect(`${brand.width} ${brand.height}`).not.toBe('41px 36px')
		})
	})

	// @e2e frankendesk-token-set::the-bar-pads-24px-at-its-start
	test('the bar starts 24px in on a wide window', async ({ page, browser }) => {
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await openFiles(page)
			const brand = await brandBlock(page)
			expect(brand.padStart).toBe('24px')
			expect(Math.round(brand.markLeft)).toBe(24)
		})
	})

	// @e2e frankendesk-token-set::other-sets-keep-their-bar
	test('Zuiddrecht keeps its own bar start', async ({ page, browser }) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await openFiles(page)
			expect(await thematiqLayers(page)).not.toContain(
				'token-overrides/frankendesk',
			)
			const brand = await brandBlock(page)
			expect(brand.padStart).not.toBe('24px')
			expect(Math.round(brand.markLeft)).not.toBe(24)
		})
	})

	// @e2e frankendesk-token-set::the-la-suite-font-variable-is-public-sans-first
	test('the La Suite font variable starts with Public Sans and names no Marianne', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await openFiles(page)
			const stack = await page.evaluate(() =>
				getComputedStyle(document.documentElement)
					.getPropertyValue('--lasuite-font-family')
					.trim(),
			)
			expect(stack).toMatch(/^['"]Public Sans['"]/)
			expect(stack).not.toContain('Marianne')
			const bodyFont = await page.evaluate(
				() => getComputedStyle(document.body).fontFamily,
			)
			expect(bodyFont).toMatch(/^"?Public Sans"?/)
		})
	})

	// @e2e frankendesk-token-set::other-sets-keep-their-stack
	test('the plain La Suite set keeps its own font stack', async ({
		page,
		browser,
	}) => {
		const shipped = rootDeclarations(
			repoFile('css/systems/lasuite/fonts.css'),
		).get('--lasuite-font-family')
		expect(shipped).toBeTruthy()
		await withThemeState(browser, { tokenSet: 'lasuite' }, async () => {
			// The plain La Suite set uses the stock header, without thematiq's brand block.
			await openFiles(page, false)
			expect(await thematiqLayers(page)).toContain('systems/lasuite/fonts')
			const stack = await page.evaluate(() =>
				getComputedStyle(document.documentElement)
					.getPropertyValue('--lasuite-font-family')
					.trim(),
			)
			expect(stack).toBe(shipped)
			expect(stack).toContain('Marianne')
		})
	})

	// @e2e frankendesk-token-set::the-set-switches-the-watermark-on-and-names-the-picture
	test('the set draws the Europe open source picture, tone in light and dark in both dark scopes', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
			await openFiles(page)
			expect(await thematiqLayers(page)).toContain('page-watermark')
			const light = await watermark(page)
			expect(light).not.toBeNull()
			expect(light!.position).toBe('fixed')
			expect(light!.right).toBe('24px')
			expect(light!.bottom).toBe('24px')
			const lightUrl = urlOf(light!.image)
			expect(lightUrl, `background-image ${light!.image}`).toMatch(
				/img\/illustrations\/europe_opensource-tone\.svg$/,
			)
			const res = await page.request.get(lightUrl as string)
			expect(res.status()).toBe(200)
			expect(res.headers()['content-type']).toContain('image/svg+xml')

			for (const [scope, enter] of DARK_SCOPES) {
				await enter(page)
				const dark = await watermark(page)
				expect(urlOf(dark!.image), `${scope}: ${dark!.image}`).toMatch(
					/img\/illustrations\/europe_opensource-tone-dark\.svg$/,
				)
			}
		})
	})

	// @e2e frankendesk-token-set::other-sets-draw-no-mark
	test('Zuiddrecht loads no watermark sheet and draws nothing behind the content', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await openFiles(page)
			expect(await thematiqLayers(page)).not.toContain('page-watermark')
			const mark = await watermark(page)
			expect(mark).not.toBeNull()
			expect(mark!.image).toBe('none')
			expect(mark!.token).toBe('')
		})
	})

	for (const [scope, enter] of DARK_SCOPES) {
		// @e2e frankendesk-token-set::the-dark-bar-draws-the-white-emblem
		test(`the dark bar draws the white emblem (${scope})`, async ({
			page,
			browser,
		}) => {
			await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
				await openFiles(page)
				const light = await brandBlock(page)
				expect(light.image).not.toContain('emblem-white')
				await enter(page)
				const dark = await brandBlock(page)
				const url = urlOf(dark.image)
				expect(url, `background-image ${dark.image}`).toMatch(
					/img\/logos\/frankendesk-emblem-white\.svg$/,
				)
				const res = await page.request.get(url as string)
				expect(res.status()).toBe(200)
				expect(dark.width).toBe('41px')
			})
		})

		// @e2e frankendesk-token-set::the-dark-scheme-follows-the-dsfr-dark
		test(`the dark workplace roles follow the DSFR dark (${scope})`, async ({
			page,
			browser,
		}) => {
			await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
				await enter(page)
				const want = async (hex: string) => resolveColor(page, hex)
				expect(await role(page, '--frankendesk-workplace-ground')).toBe(
					await want('#161616'),
				)
				expect(await role(page, '--frankendesk-workplace-card')).toBe(
					await want('#1e1e1e'),
				)
				expect(await role(page, '--frankendesk-workplace-link')).toBe(
					await want('#8585f6'),
				)
				expect(await role(page, '--frankendesk-workplace-button')).toBe(
					await want('#8585f6'),
				)
				const text = await role(page, '--frankendesk-workplace-button-text')
				expect(text).toBe(await want('#000091'))
				expect(
					contrastRatio(
						text,
						await role(page, '--frankendesk-workplace-button'),
					),
				).toBeGreaterThanOrEqual(4.5)
				// The page actually wears the ground: the body paints it.
				const bg = await page.evaluate(
					() => getComputedStyle(document.body).backgroundColor,
				)
				expect(bg).toBe(await want('#161616'))
			})
		})
	}
})
