/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/changes/token-set-inheritance/specs/token-set-inheritance/spec.md
 *
 * Token set inheritance in the browser (thematiq#3754, task 3.1). The panel of
 * La Frankendesk says which set it builds on, a set without a parent says
 * nothing, and a signed-in page with Frankendesk active, whose layers are
 * lasuite's followed by its own, passes axe's WCAG 2.2 AA rules.
 *
 * The axe test CHANGES THE ACTIVE TOKEN SET and puts it back in `finally`. Run
 * it on a disposable instance, never on the shared dev instance
 * (tests/e2e/base-url.ts refuses that unless named).
 */
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

import {
	PROBE_URL,
	applyThemeState,
	restoreThemeState,
	thematiqLayers,
} from './_theme-state'

const THEMING_URL = '/settings/admin/theming'
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

test.describe('token set inheritance', () => {
	// @e2e token-set-inheritance::frankendesk
	test('Scenario: Frankendesk: its panel shows "Builds on: lasuite"', async ({
		page,
	}) => {
		await page.goto(THEMING_URL + '#set/frankendesk')
		const facts = page.locator(
			'section[data-thematiq-panel="set"] .thematiq-set-panel__facts',
		)
		await expect(facts).toBeVisible()
		await expect(facts).toContainText('Builds on')
		await expect(facts).toContainText('lasuite')
	})

	test('a set without a parent shows no "Builds on" line', async ({ page }) => {
		await page.goto(THEMING_URL + '#set/zuiddrecht')
		const facts = page.locator(
			'section[data-thematiq-panel="set"] .thematiq-set-panel__facts',
		)
		await expect(facts).toBeVisible()
		await expect(facts).not.toContainText('Builds on')
	})

	test('a page with Frankendesk active loads lasuite first and passes axe', async ({
		page,
	}) => {
		const snapshot = await applyThemeState(page, { tokenSet: 'frankendesk' })
		try {
			await page.goto(PROBE_URL, { waitUntil: 'domcontentloaded' })
			const layers = await thematiqLayers(page)
			const lasuite = layers.findIndex((l) => /lasuite/.test(l))
			const frankendesk = layers.findIndex((l) => /frankendesk/.test(l))
			expect(
				lasuite,
				`lasuite layer in ${layers.join(', ')}`,
			).toBeGreaterThanOrEqual(0)
			expect(
				frankendesk,
				`frankendesk layer in ${layers.join(', ')}`,
			).toBeGreaterThan(lasuite)

			// The stylesheets must have applied before axe measures contrast.
			await page.waitForLoadState('load')
			const results = await new AxeBuilder({ page }).withTags(TAGS).analyze()
			const summary = results.violations.map(
				(v) =>
					`${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`,
			)
			expect(summary, summary.join('\n')).toEqual([])
		} finally {
			await restoreThemeState(page, snapshot)
		}
	})
})
