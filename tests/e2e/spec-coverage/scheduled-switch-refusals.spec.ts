/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The scheduled-switch form refuses a plan it cannot keep and says why at
 * the field (a start in the past) or at the form (an overlap), and leaves the
 * list of planned switches as it was.
 *
 * Switches planned here sit in 2031, far from any other spec's window, and
 * every test cancels what it planned.
 *
 * @spec openspec/specs/scheduled-switch/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { thematiqLayers } from './_theme-state'

const THEMING_URL = '/settings/admin/theming#switches'

async function openSwitches(page: Page): Promise<void> {
	await page.goto(THEMING_URL)
	await expect(page.locator('#nldesign-scheduled-form')).toBeVisible({
		timeout: 30_000,
	})
}

/** The set the plan names: the last real option, so the first stays the active one. */
async function pickSet(page: Page): Promise<string> {
	const values = await page
		.locator('#nldesign-scheduled-set option')
		.evaluateAll((o) =>
			(o as HTMLOptionElement[]).map((x) => x.value).filter((v) => v !== ''),
		)
	expect(values.length).toBeGreaterThan(0)
	const set = values[values.length - 1]
	await page.locator('#nldesign-scheduled-set').selectOption(set)
	return set
}

async function plan(page: Page, start: string, end: string): Promise<void> {
	await page.locator('#nldesign-scheduled-start').fill(start)
	await page.locator('#nldesign-scheduled-end').fill(end)
	await page.locator('#nldesign-scheduled-submit').click()
}

/** Cancel every switch planned in 2031 through the same routes the list uses. */
async function cancelAll(page: Page): Promise<void> {
	await openSwitches(page)
	await page.evaluate(async () => {
		const oc = (
			window as unknown as {
				OC: { generateUrl(p: string): string; requestToken: string }
			}
		).OC
		const url = oc.generateUrl('/apps/thematiq/settings/scheduled-switches')
		const body = await (
			await fetch(url, { headers: { requesttoken: oc.requestToken } })
		).json()
		for (const s of body.switches as Array<{ id: string; startAt: string }>) {
			if (s.startAt.startsWith('2031')) {
				await fetch(url + '/' + encodeURIComponent(s.id), {
					method: 'DELETE',
					headers: { requesttoken: oc.requestToken },
				})
			}
		}
	})
}

test.describe('the scheduled-switch form refuses what it cannot keep', () => {
	test.describe.configure({ mode: 'serial' })

	test.afterEach(async ({ page }) => {
		await cancelAll(page)
	})

	// @e2e scheduled-switch::an-administrator-plans-a-campaign-look
	test('a planned campaign look is listed with both times and leaves the active set alone', async ({
		page,
	}) => {
		await page.goto('/index.php/apps/files/')
		await expect(page.locator('#header').first()).toBeVisible({
			timeout: 30_000,
		})
		const layersBefore = await thematiqLayers(page)

		await openSwitches(page)
		const set = await pickSet(page)
		await plan(page, '2031-04-26T18:00', '2031-04-28T08:00')

		const row = page
			.locator('#nldesign-scheduled-list .nldesign-scheduled-item')
			.filter({ hasText: '2031' })
		await expect(row).toHaveCount(1, { timeout: 20_000 })
		await expect(row).toContainText('26')
		await expect(row).toContainText('28')
		await expect(row.locator('.thematiq-switches-panel__time')).toHaveText([
			/^(18:00|0?6:00\s?PM)$/i,
			/^(0?8:00(\s?AM)?)$/i,
		])
		await expect(row).toContainText(/scheduled/i)
		expect(set).not.toBe('')

		await page.goto('/index.php/apps/files/')
		await expect(page.locator('#header').first()).toBeVisible({
			timeout: 30_000,
		})
		expect(await thematiqLayers(page)).toEqual(layersBefore)
	})

	// @e2e scheduled-switch::a-start-in-the-past-is-refused
	test('a start in the past is refused under the Start field and nothing is planned', async ({
		page,
	}) => {
		await openSwitches(page)
		const before = await page
			.locator('#nldesign-scheduled-list .nldesign-scheduled-item')
			.count()
		await pickSet(page)
		await plan(page, '2020-01-05T10:00', '2020-01-06T10:00')

		const start = page.locator('#nldesign-scheduled-start')
		await expect(start).toHaveAttribute('aria-invalid', 'true')
		await expect(
			page.locator('.thematiq-field-error:visible').first(),
		).toContainText('The start must be in the future.')
		await expect(
			page.locator('#nldesign-scheduled-list .nldesign-scheduled-item'),
		).toHaveCount(before)
	})

	// @e2e scheduled-switch::overlapping-plans-are-refused
	test('a second switch whose window overlaps the first is refused at the form', async ({
		page,
	}) => {
		await openSwitches(page)
		const set = await pickSet(page)
		await plan(page, '2031-05-01T10:00', '2031-05-07T10:00')
		const rows = page.locator(
			'#nldesign-scheduled-list .nldesign-scheduled-item',
		)
		await expect(rows.filter({ hasText: '2031' })).toHaveCount(1, {
			timeout: 20_000,
		})

		await pickSet(page)
		await plan(page, '2031-05-05T10:00', '2031-05-10T10:00')

		const error = page.locator('#nldesign-scheduled-form-error')
		await expect(error).toBeVisible()
		await expect(error).toContainText(/overlap/i)
		await expect(rows.filter({ hasText: '2031' })).toHaveCount(1)
		expect(set).not.toBe('')
	})
})
