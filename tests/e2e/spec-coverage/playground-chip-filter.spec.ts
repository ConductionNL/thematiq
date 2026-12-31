/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/component-playground/spec.md
 *
 * On the "Components and tokens" tab, a component chip narrows the token
 * editor to that component's tokens, each row saying what it paints, and the
 * "Full view" chip brings the whole tab back. The number of the state a row
 * belongs to is not asserted here.
 */
import { expect, test } from '@playwright/test'
import { adminContext } from './_fixtures'

// @e2e component-playground::choosing-a-component-filters-the-editor
test('a component chip lists only that component’s tokens, and Full view returns the whole tab', async ({
	browser,
}) => {
	const context = await adminContext(browser)
	const page = await context.newPage()
	try {
		await page.goto('/index.php/settings/admin/theming')
		await page.click('#thematiq-tab-button-tokens')
		const panel = page.locator('#thematiq-panel-components')
		const visibleRows = panel.locator('.nldesign-token-row:visible')
		await expect(panel.locator('.nldesign-pg-chip.on')).toHaveText('Full view')
		await expect(visibleRows.first()).toBeVisible()
		const fullCount = await visibleRows.count()

		await panel.locator('.nldesign-pg-chip', { hasText: 'Table' }).click()
		await expect(panel.locator('.nldesign-pg-chip.on')).toHaveText('Table')
		await expect.poll(() => visibleRows.count()).toBeLessThan(fullCount)

		const rows = await visibleRows.evaluateAll((els) =>
			els.map((el) => ({
				token: (el as HTMLElement).dataset.pgToken ?? '',
				paints:
					el.querySelector('.nldesign-pg-paints')?.textContent?.trim()
					?? '',
			})),
		)
		const tokenRows = rows.filter((row) => row.token !== '')
		expect(tokenRows.length, 'the Table chip shows token rows').toBeGreaterThan(
			0,
		)
		for (const row of tokenRows) {
			expect(row.token, 'a token of another component').toContain('-table-')
			expect(row.paints, `${row.token} names what it paints`).not.toBe('')
		}

		await panel.locator('.nldesign-pg-chip', { hasText: 'Full view' }).click()
		await expect.poll(() => visibleRows.count()).toBe(fullCount)
	} finally {
		await context.close()
	}
})
