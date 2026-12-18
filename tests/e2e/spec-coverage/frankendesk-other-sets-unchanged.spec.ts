/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * La Frankendesk's workplace rules stay on La Frankendesk. Each test first
 * measures the rule on a Files page with frankendesk active (so the probe is
 * known to see it), then measures the same page with Zuiddrecht and with KvK
 * active and asserts the frankendesk look is not what they show:
 *
 *   - the workplace layer: the tricolore band over the bar, the bar padded
 *     by the band, the workplace roles and the two-step focus ring;
 *   - the header parts: the app's name 17px bold in the frankendesk ink, the
 *     organisation 12px in its subtle grey, the square bell in its text grey;
 *   - the contextual roles: muted text, focus and colours.
 *
 * The active set goes back through withThemeState().
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { thematiqLayers, withThemeState } from './_theme-state'

const FILES = '/index.php/apps/files/'
const OTHER_SETS = ['zuiddrecht', 'kvk']

type Look = {
	layers: string[]
	band: string
	barPadTop: string
	name: string | null
	caption: string | null
	bell: string | null
	ring: string
	roles: string
}

/** Open Files at 1440px and measure the parts the frankendesk sheet draws. */
async function look(page: Page): Promise<Look> {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(FILES, { waitUntil: 'load' })
	await expect(page.locator('#header').first()).toBeVisible({ timeout: 30_000 })
	await expect(page.locator('#header .thematiq-brand__name').first()).toBeVisible({
		timeout: 30_000,
	})
	let ring = ''
	for (let i = 0; i < 20 && ring === ''; i++) {
		await page.keyboard.press('Tab')
		ring = await page.evaluate(() => {
			const el = document.activeElement
			return el !== null
				&& el !== document.body
				&& el.matches(':focus-visible')
				? getComputedStyle(el).boxShadow
				: ''
		})
	}
	const parts = await page.evaluate(() => {
		const header = document.querySelector('#header') as HTMLElement
		const after = getComputedStyle(header, '::after')
		const style = (selector: string, props: string[]) => {
			const el = document.querySelector(selector) as HTMLElement | null
			if (el === null) return null
			const s = getComputedStyle(el) as unknown as Record<string, string>
			return props.map((p) => s[p]).join(' / ')
		}
		const body = getComputedStyle(document.body)
		return {
			band:
				after.content === 'none'
					? 'none'
					: `${after.backgroundImage} ${after.height}`,
			barPadTop: getComputedStyle(header).paddingTop,
			name: style('#header .thematiq-brand__name', [
				'fontSize',
				'fontWeight',
				'color',
			]),
			caption: style('#header .thematiq-brand__caption', [
				'fontSize',
				'color',
			]),
			bell: style('#header #notifications .header-menu__trigger', [
				'borderTopLeftRadius',
				'color',
			]),
			roles: ['ground', 'card', 'muted', 'subtle', 'link', 'ink', 'band']
				.map((r) =>
					body.getPropertyValue(`--frankendesk-workplace-${r}`).trim(),
				)
				.join('|'),
		}
	})
	return { layers: await thematiqLayers(page), ring, ...parts }
}

/** frankendesk's own look, measured once per test. */
async function frankendesk(
	page: Page,
	browser: Parameters<typeof withThemeState>[0],
): Promise<Look> {
	let own: Look | null = null
	await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
		own = await look(page)
	})
	const f = own as unknown as Look
	expect(f.layers).toContain('token-overrides/frankendesk')
	return f
}

/** Each other set's look, with the frankendesk sheet not loaded. */
async function others(
	page: Page,
	browser: Parameters<typeof withThemeState>[0],
): Promise<Array<[string, Look]>> {
	const out: Array<[string, Look]> = []
	for (const set of OTHER_SETS) {
		await withThemeState(browser, { tokenSet: set }, async () => {
			const l = await look(page)
			expect(l.layers, set).not.toContain('token-overrides/frankendesk')
			out.push([set, l])
		})
	}
	return out
}

test.describe('other sets keep their own look', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e frankendesk-token-set::other-sets-are-unchanged
	test('no other set wears the tricolore band, the band padding, the workplace roles or the two-step ring', async ({
		page,
		browser,
	}) => {
		const f = await frankendesk(page, browser)
		expect(f.band).toContain('rgb(0, 0, 145)')
		expect(
			f.roles.split('|').every((v) => v !== ''),
			'frankendesk declares its workplace roles',
		).toBe(true)
		expect(f.ring.split(/,(?![^(]*\))/)).toHaveLength(2)
		for (const [set, l] of await others(page, browser)) {
			expect(l.band, set).not.toBe(f.band)
			expect(l.band, set).not.toContain('rgb(0, 0, 145)')
			expect(l.barPadTop, set).not.toBe(f.barPadTop)
			expect(l.roles, set).toBe('||||||')
			expect(l.ring, set).not.toBe(f.ring)
		}
	})

	// @e2e frankendesk-token-set::other-sets-keep-their-header
	test("no other set gets frankendesk's app name, organisation line or bell", async ({
		page,
		browser,
	}) => {
		const f = await frankendesk(page, browser)
		expect(f.name).toMatch(/^17px \/ 700 \//)
		expect(f.caption).toMatch(/^12px \//)
		expect(f.bell).toMatch(/^0px \//)
		for (const [set, l] of await others(page, browser)) {
			expect(l.name, set).not.toBeNull()
			expect(l.name, set).not.toBe(f.name)
			expect(l.caption, set).not.toBe(f.caption)
			expect(l.bell, set).not.toBe(f.bell)
		}
	})

	// @e2e frankendesk-token-set::other-sets-keep-their-look
	test("no other set gets frankendesk's muted grey, focus ring or colours", async ({
		page,
		browser,
	}) => {
		const f = await frankendesk(page, browser)
		for (const [set, l] of await others(page, browser)) {
			expect(l.ring, set).not.toBe(f.ring)
			expect(l.roles, set).toBe('||||||')
			expect(l.caption, set).not.toBe(f.caption)
		}
	})
})
