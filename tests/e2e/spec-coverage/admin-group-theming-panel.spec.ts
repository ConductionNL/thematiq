/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The House style per group panel (#groups) of the Theming page, as the admin
 * meets it (openspec/specs/admin-settings, Group theming section): the saved
 * rows in their priority order, a row moved with the keyboard alone, and the
 * empty state with the precedence and limitation hints.
 *
 * GLOBAL STATE: the per-group mapping is replaced for the length of a test and
 * put back as it was; the groups made for it are deleted again.
 */
import { test, expect, type Page } from '@playwright/test'
import {
	offerTokenSets,
	openTheming,
	requestToken,
	setGroupMapping,
	withdrawTokenSetOffer,
	type GroupTokenSet,
	type TokenSetOffer,
} from '../workflows/_helpers'

const ROWS = '#nldesign-group-theming-list .nldesign-group-theming-row'

/** The stored mapping, read through the settings endpoint. */
async function readMapping(page: Page): Promise<GroupTokenSet[]> {
	const token = await requestToken(page)
	return page.evaluate(async (t) => {
		const r = await fetch(
			OC.generateUrl('/apps/thematiq/settings/group-theming'),
			{ headers: { requesttoken: t } },
		)
		return ((await r.json()).mapping ?? []) as GroupTokenSet[]
	}, token)
}

test.describe('House style per group panel', () => {
	test.describe.configure({ mode: 'serial', timeout: 120_000 })

	test(
		// @e2e admin-settings::section-lists-mappings-in-priority-order
		// @e2e admin-settings::reordering-works-with-the-keyboard-alone
		'the saved rows show in priority order, and a row moves up with Enter and Space keeping focus',
		async ({ page }) => {
			await openTheming(page, 'groups')
			let offer: TokenSetOffer | null = null
			try {
				offer = await offerTokenSets(page, await requestToken(page), [
					'amsterdam',
					'baarn',
				])
				const [first, second] = offer.groups
				const before = offer.previousMapping.length

				await openTheming(page, 'groups')
				const rows = page.locator(ROWS)
				await expect(rows).toHaveCount(before + 2, { timeout: 30_000 })

				// Two rows in the stored order, each naming its group and its set.
				const a = rows.nth(before)
				const b = rows.nth(before + 1)
				await expect(
					a.locator('.nldesign-group-theming-name'),
				).toContainText(first)
				await expect(
					b.locator('.nldesign-group-theming-name'),
				).toContainText(second)
				await expect(a.locator('select[data-field="tokenSet"]')).toHaveValue(
					'amsterdam',
				)
				await expect(b.locator('select[data-field="tokenSet"]')).toHaveValue(
					'baarn',
				)
				await expect(
					a.locator('select[data-field="tokenSet"] option:checked'),
				).toHaveText(/Amsterdam/i)
				await expect(
					b.locator('select[data-field="tokenSet"] option:checked'),
				).toHaveText(/Baarn/i)

				// Enter on the second row's move-up swaps it with its predecessor;
				// focus stays on the moved row's move-up (or, at the top, its move-down).
				await b.locator('.nldesign-group-theming-move-up').focus()
				await page.keyboard.press('Enter')
				await expect(
					rows.nth(before).locator('.nldesign-group-theming-name'),
				).toContainText(second)
				await expect(
					rows.nth(before + 1).locator('.nldesign-group-theming-name'),
				).toContainText(first)
				const focusedRowGroup = () =>
					page.evaluate(() => {
						const row = document.activeElement?.closest(
							'.nldesign-group-theming-row',
						)
						const cls = document.activeElement?.className ?? ''
						return {
							group:
								row?.querySelector('.nldesign-group-theming-id')
									?.textContent ?? '',
							move: /move-(up|down)/.exec(String(cls))?.[0] ?? '',
						}
					})
				expect((await focusedRowGroup()).group).toBe(second)
				expect((await focusedRowGroup()).move).toMatch(/move-(up|down)/)

				// Space does the same on the row that is now second.
				await rows
					.nth(before + 1)
					.locator('.nldesign-group-theming-move-up')
					.focus()
				await page.keyboard.press('Space')
				await expect(
					rows.nth(before).locator('.nldesign-group-theming-name'),
				).toContainText(first)
				await expect(
					rows.nth(before + 1).locator('.nldesign-group-theming-name'),
				).toContainText(second)
				expect((await focusedRowGroup()).group).toBe(first)
			} finally {
				if (offer !== null) {
					await withdrawTokenSetOffer(
						page,
						await requestToken(page),
						offer,
					)
				}
			}
		},
	)

	test(
		// @e2e admin-settings::empty-state-and-limitation-hint-are-shown
		'with no mapping the panel says so, and the precedence and limitation hints show either way',
		async ({ page }) => {
			await openTheming(page, 'groups')
			const previous = await readMapping(page)
			const precedence = page.getByText(
				'The order is the precedence: if someone is in several groups, the top row wins.',
			)
			const limitation = page.getByText(
				'Only the thematiq token set differs per group. Logo, email template and the rest of the Nextcloud house style always follow the default token set.',
			)
			try {
				await setGroupMapping(page, await requestToken(page), [])
				await openTheming(page, 'groups')
				const list = page.locator('#nldesign-group-theming-list')
				await expect(list).toContainText('No group mappings configured.', {
					timeout: 30_000,
				})
				await expect(page.locator(ROWS)).toHaveCount(0)
				await expect(precedence).toBeVisible()
				await expect(limitation).toBeVisible()

				// With a mapping the hints stay.
				const offer = await offerTokenSets(page, await requestToken(page), [
					'amsterdam',
				])
				try {
					await openTheming(page, 'groups')
					await expect(page.locator(ROWS)).toHaveCount(1, {
						timeout: 30_000,
					})
					await expect(list).not.toContainText(
						'No group mappings configured.',
					)
					await expect(precedence).toBeVisible()
					await expect(limitation).toBeVisible()
				} finally {
					await withdrawTokenSetOffer(
						page,
						await requestToken(page),
						offer,
					)
				}
			} finally {
				await setGroupMapping(page, await requestToken(page), previous)
			}
		},
	)
})

/** Open a panel of the Theming page by its fragment, on a fresh load. */
async function openPanel(page: Page, hash: string): Promise<void> {
	await page.goto('/settings/admin/theming#' + hash)
	await page.reload()
	await expect(page.locator(`section[data-thematiq-panel="${hash}"]`)).toBeVisible(
		{ timeout: 30_000 },
	)
}

test.describe('Table column headers', () => {
	test.describe.configure({ mode: 'serial', timeout: 120_000 })

	test(
		// @e2e admin-settings::sorting-the-switches-by-token-set
		// @e2e admin-settings::the-environment-markers-reference-table-has-plain-headers
		'the Token set header sorts the switches A to Z, and the marker reference table has plain headers',
		async ({ page }) => {
			await openPanel(page, 'switches')
			const token = await requestToken(page)
			const ids: string[] = []
			const plan = async (tokenSet: string, days: number) => {
				const res = await page.evaluate(
					async ({ t, s, d }) => {
						const at = (n: number) =>
							new Date(Date.now() + n * 86_400_000)
								.toISOString()
								.slice(0, 16)
						const r = await fetch(
							OC.generateUrl(
								'/apps/thematiq/settings/scheduled-switches',
							),
							{
								method: 'POST',
								headers: {
									'Content-Type': 'application/json',
									requesttoken: t,
								},
								body: JSON.stringify({
									tokenSet: s,
									startAt: at(d),
									endAt: at(d + 1),
								}),
							},
						)
						return { status: r.status, body: await r.json() }
					},
					{ t: token, s: tokenSet, d: days },
				)
				expect(res.status, JSON.stringify(res.body)).toBe(201)
				ids.push(String(res.body.switch.id))
			}
			try {
				// Zuiddrecht starts first, so A to Z is not the order they were planned in.
				await plan('zuiddrecht', 300)
				await plan('amsterdam', 301)

				await openPanel(page, 'switches')
				const table = page.locator('table.thematiq-switches-panel__table')
				const head = table.locator('thead th').first()
				await expect(table.locator('tbody tr')).not.toHaveCount(0, {
					timeout: 30_000,
				})
				await expect(head).not.toHaveAttribute('aria-sort', 'ascending')
				await head.locator('.thematiq-column-head__sort').click()
				await expect(head).toHaveAttribute('aria-sort', 'ascending')
				const sets = (
					await table.locator('tbody tr td:first-child').allInnerTexts()
				).map((s) => s.trim())
				expect(sets.length).toBeGreaterThanOrEqual(2)
				expect(sets).toEqual([...sets].sort((a, b) => a.localeCompare(b)))
				const amsterdam = sets.findIndex((s) => /Amsterdam/i.test(s))
				const zuiddrecht = sets.findIndex((s) => /Zuiddrecht/i.test(s))
				expect(amsterdam).toBeGreaterThanOrEqual(0)
				expect(amsterdam).toBeLessThan(zuiddrecht)
				// The switches table carries both controls on its data columns.
				await expect(
					table.getByRole('button', { name: 'Filter by Token set' }),
				).toBeVisible()

				// The marker's reference table is the same on every server: plain headers.
				await openPanel(page, 'environment')
				const reference = page.locator(
					'table.thematiq-environment-panel__table',
				)
				await expect(reference.locator('thead th')).toHaveCount(3)
				await expect(reference.locator('thead th').first()).toHaveText(
					'Value in config.php',
				)
				await expect(reference.locator('thead button')).toHaveCount(0)
				await expect(
					reference.locator('.thematiq-column-head__sort'),
				).toHaveCount(0)
			} finally {
				for (const id of ids) {
					await page.evaluate(
						async ({ t, i }) => {
							await fetch(
								OC.generateUrl(
									`/apps/thematiq/settings/scheduled-switches/${i}`,
								),
								{ method: 'DELETE', headers: { requesttoken: t } },
							)
						},
						{ t: token, i: id },
					)
				}
			}
		},
	)
})
