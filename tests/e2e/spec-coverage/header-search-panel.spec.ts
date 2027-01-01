/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
 *
 * The search panel in the top bar, in a real browser: off, it leaves
 * Nextcloud's own field alone and loads nothing; on, it draws its combobox in
 * the field's place and hides (not removes) Nextcloud's; when mounting throws,
 * Nextcloud's field is shown again; and the open panel has no axe violation
 * in Search mode, and in Ask mode where the instance offers Ask AI.
 *
 * The switches are put back to what the instance had, in a `finally`, so a
 * failing assertion never leaves the shared instance with the panel on.
 */
import AxeBuilder from '@axe-core/playwright'
import { test, expect, type Page } from '@playwright/test'

import { api } from './_fixtures'

const FILES = '/index.php/apps/files/'
const SETTINGS = '/index.php/apps/thematiq/settings/header-search'
const SCRIPT = /\/thematiq\/js\/header-search\.js/
const FIELD = '#thematiq-header-search input[role="combobox"]'
const PANEL = '#thematiq-header-search-panel'
const NATIVE = '#header .unified-search-menu'

type Settings = {
	enabled: boolean
	ask: boolean
	askPossible: boolean
	suggestions: Record<string, string[]>
}

/** The saved switches, read through the admin settings route. */
async function readSettings(page: Page): Promise<Settings> {
	const res = await api(page, 'GET', SETTINGS)
	expect(res.status, 'the admin can read the search settings').toBe(200)
	return res.json as Settings
}

/** Save the switches; the suggestions are sent back as they were. */
async function saveSettings(
	page: Page,
	enabled: boolean,
	ask: boolean,
	suggestions: Record<string, string[]>,
): Promise<void> {
	const res = await api(page, 'POST', SETTINGS, { enabled, ask, suggestions })
	expect(res.status, 'the admin can save the search settings').toBe(200)
}

/** Run a test body with the panel switches set, and put the earlier ones back. */
async function withPanel(
	page: Page,
	change: { enabled: boolean; ask?: boolean },
	body: (before: Settings) => Promise<void>,
): Promise<void> {
	await page.goto(FILES, { waitUntil: 'domcontentloaded' })
	const before = await readSettings(page)
	try {
		// Ask can only be switched on where an AI provider answers for it.
		const ask = (change.ask ?? before.ask) && before.askPossible
		await saveSettings(page, change.enabled, ask, before.suggestions)
		await body(before)
	} finally {
		await saveSettings(page, before.enabled, before.ask, before.suggestions)
	}
}

/** Axe, WCAG 2.1 A and AA, on the open panel only. */
async function panelViolations(page: Page): Promise<string[]> {
	const results = await new AxeBuilder({ page })
		.include(PANEL)
		.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
		.analyze()
	return results.violations.flatMap((violation) =>
		violation.nodes.map((node) => `${violation.id}: ${node.target.join(' ')}`),
	)
}

test.describe('the search panel in the top bar', () => {
	test("@e2e off, the top bar keeps Nextcloud's field and loads no panel script", async ({
		page,
	}) => {
		const scripts: string[] = []
		page.on('request', (request) => {
			if (SCRIPT.test(request.url())) scripts.push(request.url())
		})
		await withPanel(page, { enabled: false }, async () => {
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			await expect(page.locator(NATIVE)).toBeVisible()
			await expect(page.locator('#thematiq-header-search')).toHaveCount(0)
			expect(scripts, 'no header-search script is requested').toEqual([])
		})
	})

	test("@e2e on, the field stands where Nextcloud's was and Nextcloud's stays in the page, hidden", async ({
		page,
	}) => {
		await withPanel(page, { enabled: true }, async () => {
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			await expect(page.locator(FIELD)).toBeVisible()
			await expect(page.locator(NATIVE)).toHaveCount(1)
			await expect(page.locator(NATIVE)).toBeHidden()

			await page.locator(FIELD).focus()
			await expect(page.locator(PANEL)).toBeVisible()
			await page.keyboard.press('Escape')
			await expect(page.locator(PANEL)).toBeHidden()
		})
	})

	test("@e2e when mounting throws, Nextcloud's own field is shown again", async ({
		page,
	}) => {
		await withPanel(page, { enabled: true }, async () => {
			await page.route(SCRIPT, async (route) => {
				const response = await route.fetch()
				const source = await response.text()
				const broken = source.replace(
					"var wrapper = make('div', {",
					"throw new Error('mount failed'); var wrapper = make('div', {",
				)
				expect(broken, 'the script has the line the test breaks').not.toBe(
					source,
				)
				await route.fulfill({ response, body: broken })
			})
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			await expect(page.locator(NATIVE)).toBeVisible()
			await expect(page.locator('#thematiq-header-search')).toHaveCount(0)
		})
	})

	test('@e2e the open panel has no axe violation in Search mode', async ({
		page,
	}) => {
		await withPanel(page, { enabled: true }, async () => {
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			await page.locator(FIELD).focus()
			await expect(page.locator(PANEL)).toBeVisible()
			await page.locator(FIELD).fill('report')
			await expect(page.locator(`${PANEL} [role="status"]`)).not.toBeEmpty()
			expect(await panelViolations(page)).toEqual([])
		})
	})

	test('@e2e the open panel with the Ask AI tab has no axe violation', async ({
		page,
	}) => {
		await withPanel(page, { enabled: true, ask: true }, async (before) => {
			test.skip(
				!before.askPossible,
				'no AI provider for the Ask task type on this instance',
			)
			await page.goto(FILES, { waitUntil: 'domcontentloaded' })
			await page.locator(FIELD).focus()
			const askTab = page.locator(`${PANEL} [role="tab"]`, {
				hasText: /ask ai/i,
			})
			// The shell draws the Ask AI tab; switching to it comes with Ask mode.
			await expect(askTab).toBeVisible()
			await expect(askTab).toHaveAttribute('aria-selected', 'false')
			expect(await panelViolations(page)).toEqual([])
		})
	})
})
