/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The account picture sits exactly inside its hexagon in the header of the
 * Conduction theme (conduction-new), at device scale 1 and 2:
 *
 *   - with a picture, the image box equals the hexagon's box on all four sides
 *     and the hexagon keeps no fill of its own under it;
 *   - without a picture, the initials are centred in the same hexagon.
 *
 * The picture is a generated PNG served for the avatar request, so the check
 * does not depend on an upload. The person is the test's own account; the
 * token set goes back through withThemeState().
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect, type Page } from '@playwright/test'

import { loginAs, NONADMIN_PASS, NONADMIN_USER } from './_fixtures'
import { withThemeState } from './_theme-state'

const FILES = '/index.php/apps/files/'
const AVATAR = '#user-menu .thematiq-user-chip__avatar'

// A 1x1 grey PNG: object-fit: cover scales it to the whole box.
const PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
	'base64',
)

/** The avatar's box, its picture's box and the avatar's fill. */
async function boxes(page: Page) {
	await expect(page.locator(AVATAR)).toBeAttached({ timeout: 30_000 })
	return page.evaluate((sel) => {
		const avatar = document.querySelector(sel) as HTMLElement
		const img = avatar.querySelector('img')
		const a = avatar.getBoundingClientRect()
		const i = img?.getBoundingClientRect() ?? null
		const text = document.createRange()
		text.selectNodeContents(avatar)
		const t = text.getBoundingClientRect()
		return {
			avatar: { l: a.left, t: a.top, r: a.right, b: a.bottom },
			img: i && { l: i.left, t: i.top, r: i.right, b: i.bottom },
			textCentre: { x: (t.left + t.right) / 2, y: (t.top + t.bottom) / 2 },
			avatarCentre: { x: (a.left + a.right) / 2, y: (a.top + a.bottom) / 2 },
			fill: getComputedStyle(avatar).backgroundColor,
		}
	}, AVATAR)
}

for (const scale of [1, 2]) {
	test.describe(`header avatar hexagon at device scale ${scale}`, () => {
		// @e2e workplace-layout::avatar-in-hexagon
		test('the picture fills the hexagon with no gap on any side', async ({
			browser,
		}) => {
			await withThemeState(browser, { tokenSet: 'conduction-new' }, async () => {
				const session = await loginAs(browser, NONADMIN_USER, NONADMIN_PASS, { deviceScaleFactor: scale })
				try {
					await session.page.route('**/avatar/**', (route) =>
						route.fulfill({ status: 200, contentType: 'image/png', body: PNG }),
					)
					await session.page.goto(FILES, { waitUntil: 'domcontentloaded' })
					const drawn = await boxes(session.page)
					if (drawn.img === null) {
						test.skip(true, 'the account has no picture URL on this instance')
						return
					}
					expect(drawn.img.l).toBeCloseTo(drawn.avatar.l, 1)
					expect(drawn.img.t).toBeCloseTo(drawn.avatar.t, 1)
					expect(drawn.img.r).toBeCloseTo(drawn.avatar.r, 1)
					expect(drawn.img.b).toBeCloseTo(drawn.avatar.b, 1)
					expect(drawn.fill).toBe('rgba(0, 0, 0, 0)')
				} finally {
					await session.close()
				}
			})
		})

		// @e2e workplace-layout::initials-in-hexagon
		test('the initials stay centred in the same hexagon', async ({ browser }) => {
			await withThemeState(browser, { tokenSet: 'conduction-new' }, async () => {
				const session = await loginAs(browser, NONADMIN_USER, NONADMIN_PASS, { deviceScaleFactor: scale })
				try {
					await session.page.route('**/avatar/**', (route) => route.abort())
					await session.page.goto(FILES, { waitUntil: 'domcontentloaded' })
					const drawn = await boxes(session.page)
					expect(drawn.img).toBeNull()
					expect(Math.abs(drawn.textCentre.x - drawn.avatarCentre.x)).toBeLessThan(1)
					expect(Math.abs(drawn.textCentre.y - drawn.avatarCentre.y)).toBeLessThan(1.5)
				} finally {
					await session.close()
				}
			})
		})
	})
}
