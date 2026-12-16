/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The admin Theming page speaks the administrator's language: Dutch when
 * Nextcloud is set to Dutch, and the English source strings for a language the
 * app has no catalogue for. The admin's language is put back in afterAll.
 */
import { test, expect, type Page } from '@playwright/test'

import { adminContext } from './_fixtures'

const THEMING_URL = '/settings/admin/theming'
/** Swahili: Nextcloud core ships it, thematiq has no catalogue for it. */
const UNSUPPORTED = 'sw'

async function setLanguage(page: Page, language: string): Promise<void> {
	await page.goto('/settings/user', { waitUntil: 'domcontentloaded' })
	await page.waitForFunction(
		() => typeof (window as any).OC?.requestToken === 'string',
		null,
		{ timeout: 30_000 },
	)
	const status = await page.evaluate(async (value: string) => {
		const uid = (window as any).OC.getCurrentUser().uid
		const res = await fetch(`/ocs/v2.php/cloud/users/${uid}`, {
			method: 'PUT',
			headers: {
				requesttoken: (window as any).OC.requestToken,
				'OCS-APIRequest': 'true',
				'Content-Type': 'application/json',
				Accept: 'application/json',
			},
			body: JSON.stringify({ key: 'language', value }),
		})
		return res.status
	}, language)
	expect(status, `setting the language to ${language}`).toBe(200)
}

async function currentLanguage(page: Page): Promise<string> {
	await page.goto('/settings/user', { waitUntil: 'domcontentloaded' })
	await page.waitForFunction(
		() => typeof (window as any).OC?.requestToken === 'string',
		null,
		{ timeout: 30_000 },
	)
	return page.evaluate(async () => {
		const uid = (window as any).OC.getCurrentUser().uid
		const res = await fetch(`/ocs/v2.php/cloud/users/${uid}`, {
			headers: {
				'OCS-APIRequest': 'true',
				Accept: 'application/json',
			},
		})
		const body = await res.json()
		return (body.ocs.data.language as string) || 'en'
	})
}

test.describe('admin-settings: languages', () => {
	test.describe.configure({ mode: 'serial' })

	let before = 'en'

	test.beforeAll(async ({ browser }) => {
		const ctx = await adminContext(browser)
		try {
			before = await currentLanguage(await ctx.newPage())
		} finally {
			await ctx.close()
		}
	})

	test.afterAll(async ({ browser }) => {
		const ctx = await adminContext(browser)
		try {
			await setLanguage(await ctx.newPage(), before)
		} finally {
			await ctx.close()
		}
	})

	test(
		// @e2e admin-settings::dutch-translation-available
		'the tabs and the switch read in Dutch when the admin language is Dutch',
		async ({ page }) => {
			await setLanguage(page, 'nl')
			await page.goto(THEMING_URL + '#layout')
			await expect(
				page
					.locator('.thematiq-tabs')
					.getByRole('tab', { name: 'Eigen sets en galerij' }),
			).toBeVisible({ timeout: 30_000 })
			await expect(
				page
					.locator('.thematiq-tabs')
					.getByRole('tab', { name: 'Indeling' }),
			).toBeVisible()
			await expect(
				page.locator('label[for="nldesign-show-menu-labels"]'),
			).toContainText('Titels in de bovenbalk tonen')
		},
	)

	test(
		// @e2e admin-settings::english-fallback
		'a language without a catalogue shows the English source strings',
		async ({ page }) => {
			await setLanguage(page, UNSUPPORTED)
			await page.goto(THEMING_URL + '#layout')
			await expect(
				page
					.locator('.thematiq-tabs')
					.getByRole('tab', { name: 'Own sets and gallery' }),
			).toBeVisible({ timeout: 30_000 })
			await expect(
				page
					.locator('.thematiq-tabs')
					.getByRole('tab', { name: 'Layout', exact: true }),
			).toBeVisible()
			await expect(
				page.locator('label[for="nldesign-show-menu-labels"]'),
			).toContainText('Show titles in the top bar')
		},
	)
})
