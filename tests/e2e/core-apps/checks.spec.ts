/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Self-test of the covered check in controlFindings. It needs no Nextcloud: the page is built here.
 * Run: CORE_APPS_CHROMIUM=<chromium> npx playwright test -c playwright.core-apps.config.ts checks.spec
 */
import { test, expect } from '@playwright/test'

import { controlFindings } from './checks'

/** A table wider than its scroll container, with a sticky last column and a button at `left` px. */
const page = (left: number): string => `
<div id="content"><div id="grid" style="overflow:auto;width:400px;height:200px">
<table style="border-collapse:collapse;width:440px"><tr>
<td style="position:relative;width:340px;height:60px"><button style="position:absolute;left:${left}px;top:10px;width:36px;height:36px" aria-label="menu">m</button></td>
<td style="position:sticky;right:0;width:100px;background:#ccc">actions</td>
</tr></table></div></div>`

test.describe('controlFindings covered check', () => {
	test('a control straddling its scroll container under a sticky column is no finding', async ({
		page: p,
	}) => {
		// the container ends at x=400 and scrolls 40px at most; the sticky column covers 300 to 400 and the button spans 380 to 416
		await p.setContent(page(380))
		const found = await controlFindings(p)
		expect(found.filter((f) => f.check === 'covered')).toEqual([])
	})

	test('a control inside the container under something that is not a sticky column is still covered', async ({
		page: p,
	}) => {
		await p.setContent(
			page(10).replace('</td></tr>', '</td></tr>')
				+ '<div style="position:absolute;left:0;top:0;width:200px;height:100px;background:red"></div>',
		)
		const found = await controlFindings(p)
		expect(found.filter((f) => f.check === 'covered')).toHaveLength(1)
	})
})
