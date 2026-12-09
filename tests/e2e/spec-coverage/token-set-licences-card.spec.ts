/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/token-set-licences/spec.md
 *
 * House styles of other organisations as a card (#2512), measured on the real
 * admin page: six closed rows show in the list with no row open and beside an
 * open one, at three widths; a search shrinks the list to its matches, and a
 * search without matches shows the empty state. Nothing is confirmed or
 * applied: the test only opens, closes and searches.
 */
import { test, expect, type Page } from '@playwright/test'
import { adminContext } from './_fixtures'

/** The closed rows whose summary is wholly inside the list's visible area. */
async function closedRowsInView(page: Page): Promise<number> {
	return page.evaluate(() => {
		const scroll = document.getElementById('nldesign-set-licences-scroll')
		if (scroll === null) {
			return 0
		}
		const box = scroll.getBoundingClientRect()
		return Array.from(
			scroll.querySelectorAll<HTMLDetailsElement>(
				'details.nldesign-set-licence',
			),
		).filter((row) => {
			if (row.hidden || row.open) {
				return false
			}
			const summary = row.querySelector('summary')!.getBoundingClientRect()
			return summary.top >= box.top - 0.5 && summary.bottom <= box.bottom + 0.5
		}).length
	})
}

test('the house styles of other organisations show six rows, also beside an open one', async ({
	browser,
}) => {
	const context = await adminContext(browser)
	const page = await context.newPage()
	await page.goto('/settings/admin/theming#general')

	const card = page.locator('#nldesign-set-licences')
	const rows = page.locator('details.nldesign-set-licence')
	await rows
		.first()
		.waitFor({ state: 'attached', timeout: 10_000 })
		.catch(() => undefined)
	test.skip(
		(await rows.count()) < 7,
		'needs more than six restricted house styles on the instance',
	)
	await expect(card).toBeVisible()

	for (const width of [1440, 768, 375]) {
		await page.setViewportSize({ width, height: 900 })
		await card.scrollIntoViewIfNeeded()
		expect(
			await closedRowsInView(page),
			`${width}px, no row open`,
		).toBeGreaterThanOrEqual(6)

		const first = rows.first()
		await first.locator('summary').click()
		await expect(first).toHaveAttribute('open', '')
		await expect(first.locator('.nldesign-set-licence-text')).not.toBeEmpty()
		await page.locator('#nldesign-set-licences-scroll').evaluate((el) => {
			el.scrollTop = 0
		})
		await expect
			.poll(() => closedRowsInView(page), {
				message: `${width}px, one row open`,
			})
			.toBeGreaterThanOrEqual(6)
		await first.locator('summary').click()
		await expect(first).not.toHaveAttribute('open', '')
	}

	const search = page.locator('#nldesign-set-licences-search')
	const total = await rows.count()
	await search.fill(
		(await rows.first().locator('.nldesign-set-licence-name').innerText()).slice(
			0,
			4,
		),
	)
	const shown = await rows.filter({ visible: true }).count()
	expect(shown).toBeLessThan(total)
	const fits = await page
		.locator('#nldesign-set-licences-scroll')
		.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)
	if (shown <= 6) {
		expect(
			fits,
			'a search that leaves six rows or fewer shrinks the list to fit',
		).toBe(true)
	}
	await expect(page.locator('#nldesign-set-licences-count')).toContainText(
		`of ${total}`,
	)

	await search.fill('no house style is called this')
	await expect(page.locator('#nldesign-set-licences-empty')).toBeVisible()
	await expect(page.locator('#nldesign-set-licences-scroll')).toBeHidden()
	await search.fill('')

	await context.close()
})
