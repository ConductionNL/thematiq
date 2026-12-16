/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * La Frankendesk's board looks (widget cards and board-look chips) live only in
 * css/token-overrides/frankendesk.css. Each test first reads the value the
 * frankendesk sheet declares on <body> (so the probe is known to see it) and
 * then reads the same property with zuiddrecht and with kvk active and
 * asserts the frankendesk value is not what they show, and that the
 * frankendesk sheet is not loaded for them.
 *
 * The active set goes back through withThemeState().
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { thematiqLayers, withThemeState } from './_theme-state'

const FILES = '/index.php/apps/files/'
const OTHER_SETS = ['zuiddrecht', 'kvk']

type Browser = Parameters<typeof withThemeState>[0]

/** Open Files and read the given custom properties off <body>, plus the layers. */
async function read(
	page: Page,
	props: string[],
): Promise<{ layers: string[]; values: Record<string, string> }> {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto(FILES, { waitUntil: 'load' })
	await expect(page.locator('#header').first()).toBeVisible({ timeout: 30_000 })
	const values = await page.evaluate((names) => {
		const s = getComputedStyle(document.body)
		return Object.fromEntries(
			names.map((n) => [n, s.getPropertyValue(n).trim()]),
		)
	}, props)
	return { layers: await thematiqLayers(page), values }
}

/**
 * Frankendesk declares every property; every other set must not show the
 * same value for it and must not load the frankendesk sheet.
 */
async function otherSetsDifferOn(
	page: Page,
	browser: Browser,
	props: string[],
): Promise<void> {
	let own: Record<string, string> = {}
	await withThemeState(browser, { tokenSet: 'frankendesk' }, async () => {
		const r = await read(page, props)
		expect(r.layers).toContain('token-overrides/frankendesk')
		own = r.values
	})
	for (const p of props) {
		expect(own[p], `frankendesk declares ${p}`).not.toBe('')
	}
	for (const set of OTHER_SETS) {
		await withThemeState(browser, { tokenSet: set }, async () => {
			const r = await read(page, props)
			expect(r.layers, set).not.toContain('token-overrides/frankendesk')
			for (const p of props) {
				expect(r.values[p], `${set} ${p}`).not.toBe(own[p])
			}
		})
	}
}

test.describe('other sets keep their board looks', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e frankendesk-token-set::other-sets-keep-their-widget-cards
	test('no other set gets the workplace widget card colour', async ({
		page,
		browser,
	}) => {
		await otherSetsDifferOn(page, browser, ['--frankendesk-workplace-card'])
	})

	// @e2e frankendesk-token-set::other-sets-keep-the-board-looks-chips
	test('no other set gets the board look chip colours on a list page', async ({
		page,
		browser,
	}) => {
		await otherSetsDifferOn(page, browser, [
			'--frankendesk-workplace-chip',
			'--frankendesk-workplace-chip-text',
		])
	})

	// @e2e frankendesk-token-set::other-sets-keep-the-board-look-chip
	test('no other set gets the board look chip on a list with people', async ({
		page,
		browser,
	}) => {
		await otherSetsDifferOn(page, browser, ['--frankendesk-workplace-chip'])
	})
})
