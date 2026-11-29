/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The tabs of the admin Theming page (REQ-ASET-101): each tab opens by its
 * URL fragment and shows only its own content; without a fragment General
 * opens with the version card.
 *
 * Read-only: nothing is saved.
 */
import { test, expect } from '@playwright/test'

const THEMING_URL = '/settings/admin/theming'

/** Each tab: its fragment, its label and an element only it shows. */
const TABS: Array<{ id: string; label: string; content: string }> = [
	{ id: 'general', label: 'General', content: '#thematiq-version-card' },
	{
		id: 'nextcloud',
		label: 'Name, colour and logo',
		content: '#settings-admin-theming',
	},
	{
		id: 'appearance',
		label: 'Layout and dark variant',
		content: '.thematiq-layout-card',
	},
	{ id: 'more', label: 'More settings', content: '.thematiq-tools' },
]

test.describe('admin-settings: the Theming page in tabs', () => {
	for (const tab of TABS) {
		test(
			// @e2e openspec/specs/admin-settings/spec.md#each-tab-opens-by-its-fragment
			`#${tab.id} opens the ${tab.label} tab`,
			async ({ page }) => {
				await page.goto(THEMING_URL + '#' + tab.id)
				const button = page.getByRole('tab', {
					name: tab.label,
					exact: true,
				})
				await expect(button).toHaveAttribute('aria-selected', 'true', {
					timeout: 30_000,
				})
				await expect(page.locator(tab.content).first()).toBeVisible()
				for (const other of TABS.filter((entry) => entry.id !== tab.id)) {
					await expect(page.locator(other.content).first()).toBeHidden()
				}
				await expect(page.locator('#thematiq-buildiq-edit')).toHaveCount(0)
			},
		)
	}

	test(
		// @e2e openspec/specs/admin-settings/spec.md#general-opens-on-arrival
		'General opens without a fragment, and a click puts the tab in the fragment',
		async ({ page }) => {
			await page.goto(THEMING_URL)
			await expect(
				page.getByRole('tab', { name: 'General', exact: true }),
			).toHaveAttribute('aria-selected', 'true', { timeout: 30_000 })
			await expect(page.locator('#thematiq-version-card')).toBeVisible()

			await page
				.getByRole('tab', { name: 'More settings', exact: true })
				.click()
			await expect(page).toHaveURL(/#more$/)
			await expect(page.locator('.thematiq-tools')).toBeVisible()
			await expect(page.locator('#thematiq-version-card')).toBeHidden()
		},
	)
})
