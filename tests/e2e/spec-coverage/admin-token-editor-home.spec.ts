/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/admin-settings/spec.md
 *
 * The token editor lives on the Components and tokens tab and nowhere else:
 * General does not show it, and the #tokens, #components and
 * #preview=<tab>/<component> fragments all open that tab with the preview
 * and the editor.
 */
import { test, expect, type Page } from '@playwright/test'

const ADMIN_URL = '/settings/admin/theming'

async function open(page: Page, hash: string): Promise<void> {
	await page.goto(ADMIN_URL + hash)
	await page.waitForLoadState('domcontentloaded')
}

test.describe('admin-token-editor-home', () => {
	test(
		// @e2e openspec/specs/admin-settings/spec.md#the-token-editor-has-one-home
		'General does not show the token editor or Custom token overrides',
		async ({ page }) => {
			await open(page, '')

			await expect(page.locator('#thematiq-tab-button-general')).toBeVisible()
			await expect(page.locator('#nldesign-token-set-select')).toBeVisible()
			await expect(page.locator('#nldesign-token-editor')).toBeHidden()
			await expect(
				page.getByText('Custom token overrides').first(),
			).toBeHidden()
		},
	)

	for (const hash of ['#tokens', '#components', '#preview=app/buttons']) {
		test(
			// @e2e openspec/specs/admin-settings/spec.md#the-token-editor-has-one-home
			// @e2e openspec/specs/admin-settings/spec.md#token-editor-mount-point-rendered
			`The ${hash} fragment opens Components and tokens with the preview and the editor`,
			async ({ page }) => {
				await open(page, hash)

				await expect(
					page.locator('#thematiq-tab-button-tokens'),
				).toBeVisible()
				await expect(
					page.locator('#thematiq-tab-button-tokens'),
				).toHaveAttribute('aria-selected', 'true')
				await expect(page.locator('#nldesign-preview')).toBeVisible()
				const editor = page.locator('#nldesign-token-editor')
				await expect(editor).toBeVisible({ timeout: 15000 })
				// The mount point is populated, not left on its loading text.
				await expect(editor).toContainText('editable tokens', {
					timeout: 15000,
				})
				await expect(editor).not.toContainText('Loading token editor')
				await expect(
					page.getByText('Custom token overrides').first(),
				).toBeVisible()
				// General's own picker is not on this tab.
				await expect(page.locator('#nldesign-token-set-select')).toBeHidden()
			},
		)
	}
})
