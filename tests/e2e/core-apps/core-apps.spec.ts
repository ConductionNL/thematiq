/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The core-apps check: the default page set (Files, Talk, Notes, Tables, Tasks,
 * Calendar, Deck, Contacts, Mail, personal settings, the app and user menus)
 * under each token set, asserted for WCAG 2.1 AA (axe), accessible names, no
 * clipped or covered controls, no loose hex masks and a clean focused header
 * search, with a screenshot per page and set.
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
 *   CORE_APPS_SCHEME     light (default) or dark: the colour scheme the browser asks for, so a set's
 *                        dark file is what the pages render; dark output goes to test-results/core-apps-dark
 *   CORE_APPS_BASELINE   set whose findings are subtracted, default nextcloud (the stock set); empty = no
 *                        baseline. It is measured first and not asserted: what Nextcloud and the apps
 *                        fail on their own is not a token set's fault, so a set is held to what it adds.
 */
import { test, expect } from '@playwright/test'
import { execSync } from 'node:child_process'
import * as fs from 'node:fs'
import * as path from 'node:path'

import { PAGES } from './pages'
import {
	axeFindings,
	buttonSizeFindings,
	controlFindings,
	fieldLabelFindings,
	hexMaskFindings,
	searchFocusFindings,
	talkFindings,
	type Finding,
} from './checks'

const REQUESTED = (process.env.CORE_APPS_SETS ?? 'conduction-new')
	.split(',')
	.map((s) => s.trim())
	.filter(Boolean)
const BASELINE = process.env.CORE_APPS_BASELINE ?? 'nextcloud'
const READ_ONLY_RUN = process.env.CORE_APPS_READ_ONLY === '1'
// the baseline needs occ to switch sets; without it (or read-only) every finding counts
const MEASURE_BASELINE =
	BASELINE !== '' && !!process.env.CORE_APPS_OCC && !READ_ONLY_RUN
const SETS = MEASURE_BASELINE
	? [BASELINE, ...REQUESTED.filter((s) => s !== BASELINE)]
	: REQUESTED
/**
 * page id + check + target, minus what changes per load or per build: Vue's data-v hashes, generated ids
 * (#nc-vue-14, #trigger-menu-nwrik, base64 ids) and the numeric suffix of generated class names.
 */
const key = (page: string, f: Finding) =>
	`${page}|${f.check}|${f.target
		.replace(/\[data-v-[0-9a-f]+=""\]/g, '')
		.replace(/#[\w=-]+/g, '#')
		.replace(/(-|_)\w*\d{3,}\w*/g, '$1N')}`
/** the baseline lives on disk: Playwright restarts its worker after a failed test and takes in-memory state with it */
const baselineKeys = (page: string): Set<string> => {
	try {
		const list = JSON.parse(
			fs.readFileSync(
				path.join(OUT, BASELINE, `${page}.findings.json`),
				'utf8',
			),
		) as Finding[]
		return new Set(list.map((f) => key(page, f)))
	} catch {
		return new Set()
	}
}
const USER = process.env.CORE_APPS_USER ?? 'noor'
const PASS = process.env.CORE_APPS_PASSWORD ?? 'Conduction-demo-2026!'
const OCC = process.env.CORE_APPS_OCC
const READ_ONLY = process.env.CORE_APPS_READ_ONLY === '1'
const SCHEME = process.env.CORE_APPS_SCHEME === 'dark' ? 'dark' : 'light'
const OUT = path.resolve(
	SCHEME === 'dark' ? 'test-results/core-apps-dark' : 'test-results/core-apps',
)

for (const set of SETS) {
	test.describe(`set ${set}`, () => {
		test.beforeAll(() => {
			if (OCC && !READ_ONLY)
				execSync(`${OCC} thematiq:theme:set ${set}`, { stdio: 'inherit' })
		})

		test.beforeEach(async ({ page }) => {
			await page.emulateMedia({ colorScheme: SCHEME })
			await page.goto('/login', { waitUntil: 'domcontentloaded' })
			if (
				await page
					.locator('#user')
					.isVisible()
					.catch(() => false)
			) {
				await page.locator('#user').fill(USER)
				await page.locator('#password').fill(PASS)
				await page.locator('button[type=submit]').click()
				await page.waitForURL((u) => !u.pathname.includes('/login'), {
					timeout: 30_000,
				})
			}
		})

		for (const p of PAGES) {
			test(`${p.id}`, async ({ page, baseURL }) => {
				const res = await page.goto(p.path, {
					waitUntil: 'domcontentloaded',
				})
				const installed =
					res
					&& res.status() < 400
					&& !(await page
						.locator('body#body-user.error, .error-wide')
						.count())
				test.skip(!installed, `${p.app} is not installed on ${baseURL}`)
				await page.locator(p.ready).first().waitFor({ timeout: 30_000 })
				// first-run dialogs (Talk's device check, What's new) cover the page they open over; close them before measuring
				for (
					let i = 0;
					i < 3 && (await page.locator('.modal-mask:visible').count());
					i++
				) {
					await page.keyboard.press('Escape')
					await page.waitForTimeout(500)
				}
				await p.steps?.(page)
				await page.waitForTimeout(800)

				fs.mkdirSync(path.join(OUT, set), { recursive: true })
				await page.screenshot({
					path: path.join(OUT, set, `${p.id}.png`),
					fullPage: false,
				})

				const findings: Finding[] = [
					...(await axeFindings(page)),
					...(await controlFindings(page)),
					...(await hexMaskFindings(page)),
					...(await buttonSizeFindings(page)),
					...(await talkFindings(page)),
					...(await fieldLabelFindings(page)),
					...(await searchFocusFindings(page)),
				]
				fs.writeFileSync(
					path.join(OUT, set, `${p.id}.findings.json`),
					JSON.stringify(findings, null, 2),
				)
				if (MEASURE_BASELINE && set === BASELINE) {
					console.log(
						`baseline ${p.id}: ${findings.length} finding(s) under ${set}, not asserted`,
					)
					return
				}
				const added = MEASURE_BASELINE
					? findings.filter((f) => !baselineKeys(p.id).has(key(p.id, f)))
					: findings
				fs.writeFileSync(
					path.join(OUT, set, `${p.id}.added.json`),
					JSON.stringify(added, null, 2),
				)
				const report = added
					.map((f) => `${f.check} ${f.target}: ${f.detail}`)
					.join('\n')
				expect(
					added,
					`${p.id} under ${set} (${findings.length} total, ${findings.length - added.length} also under ${MEASURE_BASELINE ? BASELINE : 'no baseline'}):\n${report}`,
				).toEqual([])
			})
		}
	})
}
