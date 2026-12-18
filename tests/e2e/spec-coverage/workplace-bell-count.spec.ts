/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The number of unread notifications on the bell (workplace-layout, "A Set
 * May Show The Number Of Unread Notifications On The Bell"), in the browser:
 *
 *   - under the KVK set, three unread notifications put "3" on the bell in an
 *     18px badge of 11px bold figures on the unread red;
 *   - under Zuiddrecht the page asks nothing for the number and the bell
 *     keeps its dot;
 *   - dismissing everything from the bell takes the number off;
 *   - the unread mark is the set's red: Vaartveld's dot #B30000, KVK's
 *     badge white on #d70d0d.
 *
 * The notifications are the signed-in admin's own, made through the
 * notifications app's admin endpoint, and every test dismisses them all
 * again in a `finally`. The token set goes back through withThemeState().
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { api } from './_fixtures'
import { resolveColor, withThemeState } from './_theme-state'

const FILES = '/index.php/apps/files/'
const TRIGGER = '#header #notifications .header-menu__trigger'
/** The request js/header-bell.js makes for the number. */
const BELL_REQUEST = /\/apps\/thematiq\/api\/bell-count/

/** The current user's id. */
async function currentUser(page: Page): Promise<string> {
	await page.waitForFunction(
		() => typeof (window as any).OC?.getCurrentUser === 'function',
	)
	return page.evaluate(() => String((window as any).OC.getCurrentUser().uid))
}

/** Dismiss every notification of the signed-in person. */
async function dismissAll(page: Page): Promise<void> {
	const res = await api(
		page,
		'DELETE',
		'/ocs/v2.php/apps/notifications/api/v2/notifications?format=json',
	)
	expect(res.status).toBeLessThan(300)
}

/** Give the signed-in person `n` unread notifications. */
async function notify(page: Page, n: number): Promise<void> {
	const user = await currentUser(page)
	const made = await page.evaluate(
		async ({ user, n }) => {
			let ok = 0
			for (let i = 0; i < n; i++) {
				const res = await fetch(
					`/ocs/v2.php/apps/notifications/api/v2/admin_notifications/${encodeURIComponent(user)}?format=json`,
					{
						method: 'POST',
						headers: {
							'OCS-APIRequest': 'true',
							'Content-Type': 'application/json',
							requesttoken: (window as any).OC.requestToken,
						},
						body: JSON.stringify({
							shortMessage: `thematiq e2e bell ${i + 1}`,
						}),
					},
				)
				if (res.ok) ok++
			}
			return ok
		},
		{ user, n },
	)
	expect(made).toBe(n)
	const list = await api(
		page,
		'GET',
		'/ocs/v2.php/apps/notifications/api/v2/notifications?format=json',
	)
	// The notifications app's list answers at most 25 items.
	expect(list.json?.ocs?.data?.length).toBe(Math.min(n, 25))
}

/** The bell as drawn: its number, the badge's look, and whether the dot is there. */
async function bell(page: Page) {
	return page.evaluate((trigger) => {
		const el = document.querySelector(trigger) as Element | null
		if (el === null) return null
		const after = getComputedStyle(el, '::after')
		return {
			count: el.getAttribute('data-thematiq-bell-count'),
			dot: el.querySelector('.notification__dot') !== null,
			content: after.content,
			size: after.fontSize,
			weight: after.fontWeight,
			colour: after.color,
			ground: after.backgroundColor,
			width: parseFloat(after.width),
		}
	}, TRIGGER)
}

test.describe('the number of unread notifications on the bell', () => {
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::kvk-with-three-unread-notifications
	test('KVK: three unread notifications put 3 on the bell in an 18px red badge', async ({
		page,
		browser,
	}) => {
		await page.goto(FILES, { waitUntil: 'domcontentloaded' })
		await dismissAll(page)
		try {
			await notify(page, 3)
			await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
				await page.goto(FILES, { waitUntil: 'domcontentloaded' })
				await expect(page.locator(TRIGGER)).toHaveAttribute(
					'data-thematiq-bell-count',
					'3',
					{ timeout: 30_000 },
				)
				const drawn = await bell(page)
				expect(drawn?.dot).toBe(true)
				expect(drawn?.content).toBe('"3"')
				expect(drawn?.size).toBe('11px')
				expect(drawn?.weight).toBe('700')
				expect(drawn?.colour).toBe('rgb(255, 255, 255)')
				expect(drawn?.ground).toBe(
					await resolveColor(page, 'var(--thematiq-bell-unread)'),
				)
				expect(drawn?.width).toBeGreaterThanOrEqual(18)
			})
		} finally {
			await dismissAll(page)
		}
	})

	// @e2e workplace-layout::more-than-99
	test('KVK: 120 unread notifications show 99+ on the bell', async ({
		page,
		browser,
	}) => {
		test.setTimeout(180_000)
		await page.goto(FILES, { waitUntil: 'domcontentloaded' })
		await dismissAll(page)
		try {
			await notify(page, 120)
			await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
				await page.goto(FILES, { waitUntil: 'domcontentloaded' })
				await expect(page.locator(TRIGGER)).toHaveAttribute(
					'data-thematiq-bell-count',
					'99+',
					{ timeout: 30_000 },
				)
				const drawn = await bell(page)
				expect(drawn?.content).toBe('"99+"')
				expect(drawn?.width).toBeGreaterThanOrEqual(18)
			})
		} finally {
			await dismissAll(page)
		}
	})

	// @e2e workplace-layout::another-set
	test('Zuiddrecht: no request for the number, and the bell keeps its dot', async ({
		page,
		browser,
	}) => {
		await page.goto(FILES, { waitUntil: 'domcontentloaded' })
		await dismissAll(page)
		try {
			await notify(page, 3)
			const asked = async (
				tokenSet: string,
			): Promise<{
				asked: number
				drawn: Awaited<ReturnType<typeof bell>>
			}> => {
				let count = 0
				const onRequest = (req: { url: () => string }) => {
					if (BELL_REQUEST.test(req.url())) count++
				}
				let drawn: Awaited<ReturnType<typeof bell>> = null
				await withThemeState(browser, { tokenSet }, async () => {
					page.on('request', onRequest)
					try {
						await page.goto(FILES, { waitUntil: 'domcontentloaded' })
						await expect(
							page.locator(`${TRIGGER} .notification__dot`),
						).toBeAttached({ timeout: 30_000 })
						await page.waitForTimeout(3000)
						drawn = await bell(page)
					} finally {
						page.off('request', onRequest)
					}
				})
				return { asked: count, drawn }
			}
			const zuiddrecht = await asked('zuiddrecht')
			expect(zuiddrecht.asked).toBe(0)
			expect(zuiddrecht.drawn?.dot).toBe(true)
			expect(zuiddrecht.drawn?.count).toBeNull()
			// Counter-case: the KVK set does ask, so the request is the one to watch.
			const kvk = await asked('kvk')
			expect(kvk.asked).toBeGreaterThan(0)
			expect(kvk.drawn?.count).toBe('3')
		} finally {
			await dismissAll(page)
		}
	})

	// @e2e workplace-layout::the-dot-goes
	test('KVK: dismissing everything from the bell takes the number off', async ({
		page,
		browser,
	}) => {
		await page.goto(FILES, { waitUntil: 'domcontentloaded' })
		await dismissAll(page)
		try {
			await notify(page, 3)
			await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
				await page.goto(FILES, { waitUntil: 'domcontentloaded' })
				const trigger = page.locator(TRIGGER)
				await expect(trigger).toHaveAttribute(
					'data-thematiq-bell-count',
					'3',
					{ timeout: 30_000 },
				)
				await trigger.click()
				await page
					.getByRole('button', { name: /dismiss all/i })
					.first()
					.click()
				await expect(
					page.locator(`${TRIGGER} .notification__dot`),
				).toHaveCount(0, { timeout: 30_000 })
				await expect(trigger).not.toHaveAttribute(
					'data-thematiq-bell-count',
					/.*/,
				)
				expect((await bell(page))?.content).toBe('none')
			})
		} finally {
			await dismissAll(page)
		}
	})

	// @e2e workplace-layout::a-set-without-a-count
	test("Vaartveld: Nextcloud's dot on the bell is filled with #B30000", async ({
		page,
		browser,
	}) => {
		await page.goto(FILES, { waitUntil: 'domcontentloaded' })
		await dismissAll(page)
		try {
			await notify(page, 1)
			await withThemeState(browser, { tokenSet: 'vaartveld' }, async () => {
				await page.goto(FILES, { waitUntil: 'domcontentloaded' })
				const dot = page.locator(`${TRIGGER} .notification__dot`).first()
				await expect(dot).toBeAttached({ timeout: 30_000 })
				expect(await dot.evaluate((el) => getComputedStyle(el).fill)).toBe(
					'rgb(179, 0, 0)',
				)
				expect((await bell(page))?.count).toBeNull()
			})
		} finally {
			await dismissAll(page)
		}
	})

	// @e2e workplace-layout::a-set-with-a-count
	test('KVK: two unread notifications show 2 in white on #d70d0d', async ({
		page,
		browser,
	}) => {
		await page.goto(FILES, { waitUntil: 'domcontentloaded' })
		await dismissAll(page)
		try {
			await notify(page, 2)
			await withThemeState(browser, { tokenSet: 'kvk' }, async () => {
				await page.goto(FILES, { waitUntil: 'domcontentloaded' })
				await expect(page.locator(TRIGGER)).toHaveAttribute(
					'data-thematiq-bell-count',
					'2',
					{ timeout: 30_000 },
				)
				const drawn = await bell(page)
				expect(drawn?.content).toBe('"2"')
				expect(drawn?.colour).toBe('rgb(255, 255, 255)')
				expect(drawn?.ground).toBe('rgb(215, 13, 13)')
			})
		} finally {
			await dismissAll(page)
		}
	})
})
