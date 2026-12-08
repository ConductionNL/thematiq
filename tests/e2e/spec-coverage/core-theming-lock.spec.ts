/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/admin-settings/spec.md
 *
 * The lock on Nextcloud's own theming form, on the form Nextcloud really draws.
 * lockCoreFields() (js/admin-core-theming-cards.js) finds the fields by the
 * shape of that form: the column that holds the logo's file input, up to its
 * divider. The Vitest spec runs against a copy of that markup, so a Nextcloud
 * that draws the form another way would only show up here.
 *
 * Read-only: the switch's save is answered in the browser, so the stored
 * setting and Nextcloud's theme stay as they are.
 */
import { test, expect, type Locator, type Page } from '@playwright/test'

import { THEMING_URL } from '../workflows/_helpers'

const FORM = '#settings-admin-theming'
const MIRROR = '#thematiq-core-follows-mirror'

/** Answer the switch's save in the browser, so nothing is stored. */
async function answerFollowsSave(page: Page): Promise<void> {
	await page.route('**/apps/thematiq/settings/core-theming-follows', (route) => {
		if (route.request().method() !== 'POST') {
			return route.continue()
		}
		const follows = (route.request().postDataJSON() as { follows: boolean })
			.follows
		return route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify({ status: 'ok', follows, applied: [] }),
		})
	})
}

/** Open the Name, colour and logo tab, once Nextcloud has drawn its form. */
async function openNextcloudTab(page: Page): Promise<void> {
	await page.goto(THEMING_URL + '#nextcloud')
	const sync = page.locator('#nldesign-theming-dialog-overlay')
	if (await sync.isVisible({ timeout: 1_500 }).catch(() => false)) {
		await sync.locator('.nldesign-dialog-cancel').first().click()
	}
	await page
		.locator(FORM + ' input[type="file"][name="logo"]')
		.waitFor({ state: 'attached', timeout: 15_000 })
}

/** Set the Colours and images switch, and wait until the page shows it. */
async function setFollows(page: Page, follows: boolean): Promise<void> {
	const mirror = page.locator(MIRROR)
	if ((await mirror.isChecked()) !== follows) {
		await page.locator('label[for="thematiq-core-follows-mirror"]').click()
	}
	await expect(mirror).toBeChecked({ checked: follows })
}

/** Whether the element sits inside an inert element. */
async function isLocked(target: Locator): Promise<boolean> {
	await target.waitFor({ state: 'attached' })
	return target.evaluate((el) => el.closest('[inert]') !== null)
}

test.describe('Nextcloud theming form lock', () => {
	test.beforeEach(async ({ page }) => {
		await answerFollowsSave(page)
		await openNextcloudTab(page)
	})

	test('locks the fields the set fills on the real form, and lifts the lock', async ({
		page,
	}) => {
		// @e2e openspec/specs/admin-settings/spec.md#nextclouds-fields-are-locked-while-the-theme-follows-the-set
		await setFollows(page, true)

		const note = page.locator(FORM + ' .thematiq-core-lock-note[role="note"]')
		await expect(note).toBeVisible()
		await expect(note).toContainText(
			'Keep the Nextcloud theme in line with the set',
		)

		const form = page.locator(FORM)
		const field = (text: string) => form.getByText(text, { exact: true }).first()
		const managed: Array<[string, Locator]> = [
			['the primary colour field', field('Primary color')],
			['the background colour field', field('Background color')],
			...['background', 'favicon', 'logo', 'logoheader'].map(
				(name): [string, Locator] => [
					`the ${name} field`,
					form.locator(`input[type="file"][name="${name}"]`),
				],
			),
		]
		for (const [label, target] of managed) {
			expect(await isLocked(target), label).toBe(true)
		}
		expect(
			await isLocked(field('Disable user theming')),
			'Disable user theming',
		).toBe(false)

		// Nextcloud marks its own switch icons inert, so the check is on the fields themselves.
		await setFollows(page, false)
		await expect(note).toHaveCount(0)
		for (const [label, target] of managed) {
			expect(await isLocked(target), label).toBe(false)
		}
		await expect(form.locator('.thematiq-core-locked')).toHaveCount(0)
	})
})
