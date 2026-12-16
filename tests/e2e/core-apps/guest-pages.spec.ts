/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The guest pages of the core-apps check, signed out: the plain sign-in page
 * and Nextcloud's error pages (404, an invalid share link, a call link
 * without a session) on the guest layout. Axe WCAG 2.1 AA plus guestPageFindings
 * (no sign-in hero behind an error card, the card inside the window), with a
 * screenshot per page and set, light and dark.
 *
 * Run: npm run test:core-apps -- --base-url http://localhost:8810 --set conduction-new --grep guest
 * Signed out and read-only: it never signs in and never writes. A set is
 * applied with thematiq:theme:set only when CORE_APPS_OCC is given.
 */
import { test, expect } from '@playwright/test'
import { execSync } from 'node:child_process'
import * as fs from 'node:fs'
import * as path from 'node:path'

import { axeFindings, guestPageFindings, type Finding } from './checks'

const SETS = (process.env.CORE_APPS_SETS ?? 'conduction-new')
	.split(',')
	.map((s) => s.trim())
	.filter(Boolean)
const OCC = process.env.CORE_APPS_OCC
const READ_ONLY = process.env.CORE_APPS_READ_ONLY === '1'
const OUT = path.resolve('test-results/core-apps')

const GUEST_PAGES = [
	{ id: 'guest-signin', path: '/login', signIn: true },
	{ id: 'guest-404', path: '/apps/core-apps-check-missing/', signIn: false },
	{ id: 'guest-invalid-share', path: '/s/core-apps-check-missing', signIn: false },
	{ id: 'guest-call-link', path: '/call/core-apps-check', signIn: false },
]

for (const set of SETS) {
	test.describe(`guest pages, set ${set}`, () => {
		test.beforeAll(() => {
			if (OCC && !READ_ONLY)
				execSync(`${OCC} thematiq:theme:set ${set} --sync-core`, {
					stdio: 'inherit',
				})
		})

		for (const scheme of ['light', 'dark'] as const) {
			for (const p of GUEST_PAGES) {
				test(`guest ${p.id} ${scheme}`, async ({ page }) => {
					await page.emulateMedia({ colorScheme: scheme })
					const res = await page.goto(p.path, {
						waitUntil: 'domcontentloaded',
					})
					// Nextcloud throttles repeated hits on an invalid share token; that page is not the layout under test
					test.skip(
						res?.status() === 429,
						'throttled (429) by Nextcloud brute-force protection; wait or reset it with occ security:bruteforce:reset',
					)
					await page
						.locator('body#body-login')
						.waitFor({ timeout: 30_000 })
					// the panel and the card fade in
					await page.waitForTimeout(1500)
					fs.mkdirSync(path.join(OUT, set), { recursive: true })
					await page.screenshot({
						path: path.join(OUT, set, `${p.id}-${scheme}.png`),
					})
					const findings: Finding[] = [
						...(await axeFindings(page)),
						...(await guestPageFindings(page, p.signIn)),
					]
					fs.writeFileSync(
						path.join(OUT, set, `${p.id}-${scheme}.findings.json`),
						JSON.stringify(findings, null, 2),
					)
					expect(
						findings,
						findings
							.map((f) => `${f.check} ${f.target}: ${f.detail}`)
							.join('\n'),
					).toEqual([])
				})
			}
		}
	})
}
