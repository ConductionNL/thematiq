/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The core-apps check: the default page set (Files, Talk, Notes, Tables,
 * Calendar, Deck, Contacts, Mail, personal settings, the app and user menus)
 * under each token set, asserted for WCAG 2.1 AA (axe), accessible names, no
 * clipped or covered controls and no loose hex masks, with a screenshot per
 * page and set.
 *
 * Run: npm run test:core-apps -- --base-url http://localhost:8810 --set conduction-new
 * Reads the instance, never writes it. Seed content first with
 * `npm run seed:core-apps` (see README, "Core apps check").
 *
 * Environment (set by scripts/core-apps/run.mjs):
 *   CORE_APPS_BASE_URL   required
 *   CORE_APPS_SETS       comma list, default conduction-new
 *   CORE_APPS_USER/_PASSWORD   default noor / Conduction-demo-2026!
 *   CORE_APPS_OCC        occ prefix; when set, each set is applied with thematiq:theme:set
 *   CORE_APPS_READ_ONLY  1 = never run occ, label only the set the instance already shows
 */
import { test, expect } from '@playwright/test'
import { execSync } from 'node:child_process'
import * as fs from 'node:fs'
import * as path from 'node:path'

import { PAGES } from './pages'
import { axeFindings, controlFindings, hexMaskFindings, type Finding } from './checks'

const SETS = (process.env.CORE_APPS_SETS ?? 'conduction-new').split(',').map((s) => s.trim()).filter(Boolean)
const USER = process.env.CORE_APPS_USER ?? 'noor'
const PASS = process.env.CORE_APPS_PASSWORD ?? 'Conduction-demo-2026!'
const OCC = process.env.CORE_APPS_OCC
const READ_ONLY = process.env.CORE_APPS_READ_ONLY === '1'
const OUT = path.resolve('test-results/core-apps')

test.describe.configure({ mode: 'serial' })

for (const set of SETS) {
	test.describe(`set ${set}`, () => {
		test.beforeAll(() => {
			if (OCC && !READ_ONLY) execSync(`${OCC} thematiq:theme:set ${set}`, { stdio: 'inherit' })
		})

		test.beforeEach(async ({ page }) => {
			await page.goto('/login', { waitUntil: 'domcontentloaded' })
			if (await page.locator('#user').isVisible().catch(() => false)) {
				await page.locator('#user').fill(USER)
				await page.locator('#password').fill(PASS)
				await page.locator('button[type=submit]').click()
				await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 30_000 })
			}
		})

		for (const p of PAGES) {
			test(`${p.id}`, async ({ page, baseURL }) => {
				const res = await page.goto(p.path, { waitUntil: 'domcontentloaded' })
				const installed = res && res.status() < 400 && !(await page.locator('body#body-user.error, .error-wide').count())
				test.skip(!installed, `${p.app} is not installed on ${baseURL}`)
				await page.locator(p.ready).first().waitFor({ timeout: 30_000 })
				await p.steps?.(page)
				await page.waitForTimeout(800)

				fs.mkdirSync(path.join(OUT, set), { recursive: true })
				await page.screenshot({ path: path.join(OUT, set, `${p.id}.png`), fullPage: false })

				const findings: Finding[] = [
					...(await axeFindings(page)),
					...(await controlFindings(page)),
					...(await hexMaskFindings(page)),
				]
				fs.writeFileSync(path.join(OUT, set, `${p.id}.findings.json`), JSON.stringify(findings, null, 2))
				const report = findings.map((f) => `${f.check} ${f.target}: ${f.detail}`).join('\n')
				expect(findings, `${p.id} under ${set}:\n${report}`).toEqual([])
			})
		}
	})
}
