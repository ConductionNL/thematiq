/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/workplace-app-sheets/spec.md
 *
 * Calendar restyled to its boards under the light layout (Ruben, 28 Nov 2026,
 * FINISH-ORDER DECISIONS, local compdiff same-shell 6.3, item 1):
 *
 *   - ClWeek / ClMonth: the content opens with a 56px title row (the month
 *     and year, the week number in the week view, Calendar's own view menu,
 *     Today and arrows); the navigation holds "New event" and a month to
 *     pick a day from, and a day picked there opens in the open view.
 *   - ClWeek / ClMonth: no "Unscheduled tasks" sidebar on the week or month.
 *   - ClEventPopover: the quick popover of a new event is 340px with the
 *     title, start and end, All day, the calendar, Save and More details.
 *
 * Runs under the Zuiddrecht set (light layout) and puts the set back. An
 * instance without Calendar reports the tests as skipped, not passed.
 */
import { test, expect, type Page } from '@playwright/test'

import { api } from './_fixtures'
import { withThemeState } from './_theme-state'

/** Whether an app is enabled for the current user, read from its navigation entry. */
async function appEnabled(page: Page, appId: string): Promise<boolean> {
	const res = await api(
		page,
		'GET',
		'/ocs/v2.php/core/navigation/apps?format=json',
	)
	const entries: Array<{ id: string }> = res.json?.ocs?.data ?? []
	return entries.some((entry) => entry.id === appId)
}

/** Open Calendar on a view and wait for the head the script draws. */
async function openCalendar(page: Page, view: string, day = 'now'): Promise<void> {
	await page.goto(`/index.php/apps/calendar/${view}/${day}`, {
		waitUntil: 'domcontentloaded',
	})
	await expect(
		page.locator('.app-calendar .thematiq-calendar-title'),
	).toBeVisible()
}

test.describe('Calendar drawn as ClWeek, ClMonth and ClEventPopover', () => {
	test.describe.configure({ mode: 'serial' })

	test.beforeEach(async ({ page }) => {
		await page.goto('/index.php/apps/dashboard/', {
			waitUntil: 'domcontentloaded',
		})
		test.skip(
			!(await appEnabled(page, 'calendar')),
			'Calendar is not enabled on this instance',
		)
	})

	test("the week opens with the title row and Calendar's own controls in it", async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await openCalendar(page, 'timeGridWeek', '2026-10-14')
			const row = page.locator('.calendar-wrapper > .thematiq-calendar-title')
			await expect(row.locator('h2')).toHaveText('October 2026')
			await expect(row.locator(':scope > span')).toHaveText(/^Week \d+$/)
			expect((await row.boundingBox())?.height).toBe(56)
			await expect(row.locator('.today')).toBeVisible()
			await expect(row.locator('.action-item__menutoggle')).toBeVisible()
			await expect(
				row.locator('.datepicker-button-section__left'),
			).toBeVisible()
			await expect(
				row.locator('.datepicker-button-section__datepicker'),
			).toBeHidden()
			await expect(
				page.locator('#app-navigation-vue .new-event'),
			).toBeVisible()
			await expect(page.locator('#app-navigation-vue .today')).toHaveCount(0)

			// The arrows are Calendar's: the next week opens.
			await row.locator('.datepicker-button-section__right').click()
			await expect(page).toHaveURL(/\/timeGridWeek\/2026-10-21$/)
		})
	})

	test('a day picked in the navigation month opens in the open view', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await openCalendar(page, 'dayGridMonth', '2026-10-14')
			const month = page.locator(
				'#app-navigation-vue .thematiq-calendar-month',
			)
			await expect(month).toHaveAttribute('aria-label', 'October 2026')
			await expect(
				month.locator('button[aria-current="date"]'),
			).toHaveAttribute('data-date', '2026-10-14')
			await month.locator(':scope > div:first-child > button').nth(1).click()
			await expect(month).toHaveAttribute('aria-label', 'November 2026')
			await month.locator('button[data-date="2026-11-12"]').click()
			await expect(page).toHaveURL(/\/dayGridMonth\/2026-11-12$/)
			await expect(page.locator('.thematiq-calendar-title h2')).toHaveText(
				'November 2026',
			)
			await expect(
				page.locator('.fc-daygrid-day[data-date="2026-11-12"]'),
			).toBeVisible()
		})
	})

	test("the quick popover of a new event is 340px with the board's fields", async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			await openCalendar(page, 'timeGridWeek')
			await page.locator('#app-navigation-vue .new-event').click()
			const popover = page.locator('.event-popover')
			await expect(popover).toBeVisible()
			await expect(page).toHaveURL(/\/new\/popover\//)
			const box = await popover.boundingBox()
			expect(Math.round(box?.width ?? 0)).toBeLessThanOrEqual(342)
			await expect(popover.locator('.property-title')).toBeVisible()
			await expect(
				popover.locator('.property-title-time-picker'),
			).toBeVisible()
			await expect(
				popover.locator('.checkbox-radio-switch').first(),
			).toBeVisible()
			await expect(popover.locator('.calendar-picker-header')).toBeVisible()
			await expect(popover.locator('.save-buttons')).toBeVisible()
			for (const hidden of [
				'.property-repeat',
				'.event-popover__location-row',
				'.event-popover__invitees',
			]) {
				await expect(popover.locator(hidden)).toBeHidden()
			}
			// Nothing is saved: the popover is left by leaving the page.
		})
	})

	test('no Unscheduled tasks sidebar on the week, the month view included', async ({
		page,
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			for (const view of ['timeGridWeek', 'dayGridMonth']) {
				await openCalendar(page, view)
				await expect(page.locator('html')).toHaveAttribute(
					'data-thematiq-calendar-view',
					view,
				)
				await expect(
					page.locator('#app-sidebar-vue:has(.unscheduled-tasks-list)'),
				).toBeHidden()
			}
		})
	})
})
