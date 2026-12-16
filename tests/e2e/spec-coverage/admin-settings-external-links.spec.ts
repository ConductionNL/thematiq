/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Every link on the admin Theming page that opens a new tab keeps the opened
 * page away from window.opener: target="_blank" always comes with
 * rel="noopener noreferrer". Read-only: nothing is saved.
 */
import { test, expect } from '@playwright/test'

const THEMING_URL = '/settings/admin/theming'
const TABS = [
	'general',
	'nextcloud',
	'sets',
	'layout',
	'typography',
	'tokens',
	'groups',
	'log',
]

test.describe('admin-settings: external links', () => {
	test(
		// @e2e admin-settings::links-open-in-new-tab-without-security-risk
		'every link that opens a new tab carries rel noopener noreferrer, on every tab',
		async ({ page }) => {
			let checked = 0
			for (const tab of TABS) {
				await page.goto(THEMING_URL + '#' + tab)
				await expect(
					page.locator('.thematiq-tabs').getByRole('tab').first(),
				).toBeVisible({ timeout: 30_000 })
				await expect(
					page.locator(
						'.thematiq-tabs [role="tab"][aria-selected="true"]',
					),
				).toHaveCount(1)
				const links = await page
					.locator('#content a[target="_blank"]')
					.evaluateAll((anchors: Element[]) =>
						anchors
							// Nextcloud core's own theming card is not this app's markup.
							.filter(
								(a) => a.closest('#settings-admin-theming') === null,
							)
							.map((a) => ({
								href: a.getAttribute('href') ?? '',
								rel: a.getAttribute('rel') ?? '',
							})),
					)
				for (const link of links) {
					const rel = link.rel.split(/\s+/)
					expect(rel, `${tab}: ${link.href} needs noopener`).toContain(
						'noopener',
					)
					expect(rel, `${tab}: ${link.href} needs noreferrer`).toContain(
						'noreferrer',
					)
					checked++
				}
			}
			// The page carries documentation links; a page with none proves nothing.
			expect(checked).toBeGreaterThan(0)
		},
	)
})
