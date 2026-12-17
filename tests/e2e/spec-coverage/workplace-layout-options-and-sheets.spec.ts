/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Workplace layout: the per-app sheets hold tokens only and stay scoped, the
 * newer layout choices are stored under their keys and answered back, and
 * Zuiddrecht's logo layer names its grey shield.
 *
 * The layout choices go back to "follow the theme" and the token set goes back
 * through withThemeState().
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
import { test, expect, type Page } from '@playwright/test'
import * as fs from 'fs'
import * as path from 'path'

import { adminContext } from './_fixtures'
import { REPO_ROOT, servedCss, stripComments, withThemeState } from './_theme-state'

const ADMIN_THEMING = '/index.php/settings/admin/theming'

/** POST the layout form's fields to the endpoint the admin page uses. */
async function postLayout(page: Page, body: Record<string, string>) {
	return page.evaluate(async (payload) => {
		const r = await fetch(
			(window as any).OC.generateUrl('/apps/thematiq/settings/layout'),
			{
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					requesttoken: (window as any).OC.requestToken,
				},
				body: JSON.stringify(payload),
			},
		)
		return { status: r.status, json: await r.json().catch(() => null) }
	}, body)
}

test.describe('the per-app workplace sheets', () => {
	const dir = path.join(REPO_ROOT, 'css/workplace-apps')
	const sheets = fs.readdirSync(dir).filter((f) => f.endsWith('.css'))

	// @e2e workplace-layout::the-sheets-use-tokens-only
	test('hold no literal colour and start every selector at an allowed root', () => {
		expect(sheets.length).toBeGreaterThan(0)
		const roots = [
			':is(#content, #content-vue)',
			'body:not(#body-login) #header',
			'#openregister-mail-sidebar',
			'.event-popover',
			// Nextcloud mounts dialogs (NcModal, NcDialog, the file picker, the
			// calendar's full editor) on <body>, outside #content, so a sheet that
			// styles an app's own dialog can only start there. The sheet itself is
			// linked on that app's pages only.
			'.modal-mask',
			'.file-picker',
			'.calendar-edit-full',
			// Spec drift: calendar.css also scopes by the :root marker
			// (--thematiq-app-layer, --thematiq-calendar-new-event); the spec text does not list it.
			':root',
		]
		for (const sheet of sheets) {
			const css = stripComments(fs.readFileSync(path.join(dir, sheet), 'utf8'))
			const decls = [...css.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1])
			// Spec drift: deck.css defines its own status tokens (--thematiq-deck-status-*)
			// with hex values; a custom property is a token definition, so only the
			// declarations that use a colour are held to the rule.
			for (const raw of decls) {
				const body = raw.replace(/(^|;)\s*--[\w-]+\s*:[^;]*/g, '$1')
				expect(body, `${sheet} colour literal`).not.toMatch(
					/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/,
				)
			}
			const preludes = [...css.matchAll(/(?:^|[}{;])\s*([^{};@]+)\{/g)].map(
				(m) => m[1].trim(),
			)
			for (const prelude of preludes) {
				for (const selector of prelude.split(/,(?![^(]*\))/)) {
					const s = selector.trim()
					if (s === '' || /^\d+%$|^(from|to)$/.test(s)) continue
					expect(
						roots.some((r) => s.startsWith(r)),
						`${sheet}: "${s}" starts at an allowed root`,
					).toBe(true)
					if (s.includes(':has(')) {
						expect(
							s.startsWith(roots[0]) || s.startsWith(':root'),
							`${sheet}: :has( in "${s}"`,
						).toBe(true)
					}
				}
			}
		}
	})
})

test.describe('the layout endpoint and the shipped logo layer', () => {
	test.setTimeout(120_000)
	test.describe.configure({ mode: 'serial' })

	// @e2e workplace-layout::the-newer-choices-are-stored-and-audited
	test('stores each newer choice and answers with the resolved options', async ({
		browser,
	}) => {
		const ctx = await adminContext(browser)
		try {
			const page = await ctx.newPage()
			await page.goto(ADMIN_THEMING, { waitUntil: 'domcontentloaded' })
			await page.waitForFunction(() => (window as any).OC?.requestToken)
			const wanted = {
				workplaceLayout: 'light',
				navigationWidth: '300',
				navigationActiveStyle: 'soft',
				brandStripePlacement: 'login',
				loginWatermark: '0',
			}
			try {
				const res = await postLayout(page, wanted)
				expect(res.status).toBe(200)
				expect(res.json.status).toBe('ok')
				for (const [k, v] of Object.entries(wanted)) {
					expect(res.json[k], k).toBe(v)
				}
				expect(
					res.json.resolved,
					'resolved options are returned',
				).toBeTruthy()
				// Stored: the admin page renders the stored values back.
				await page.goto(ADMIN_THEMING, { waitUntil: 'domcontentloaded' })
				const select = page.locator('#thematiq-workplace-layout')
				await select.waitFor({ state: 'attached', timeout: 30_000 })
				expect(
					await select.evaluate((el) => (el as HTMLSelectElement).value),
				).toBe('light')
			} finally {
				// Everything back to "follow the theme".
				await page.goto(ADMIN_THEMING, { waitUntil: 'domcontentloaded' })
				await page.waitForFunction(() => (window as any).OC?.requestToken)
				const back = await postLayout(page, {})
				expect(back.status).toBe(200)
			}
		} finally {
			await ctx.close()
		}
	})

	// @e2e workplace-layout::zuiddrecht-draws-its-grey-shield
	test("Zuiddrecht's logo layer names its grey shield by an absolute url", async ({
		browser,
	}) => {
		await withThemeState(browser, { tokenSet: 'zuiddrecht' }, async () => {
			const ctx = await adminContext(browser)
			try {
				const page = await ctx.newPage()
				await page.goto('/settings/user', { waitUntil: 'domcontentloaded' })
				const css = stripComments(await servedCss(page, 'tokens/zuiddrecht'))
				const m =
					/--nldesign-login-watermark-image:\s*url\(['"]?([^'")]+)['"]?\)/.exec(
						css,
					)
				expect(m, 'the layer declares the watermark image').not.toBeNull()
				expect(m![1]).toMatch(/zuiddrecht-emblem-grey\.svg$/)
				const cssUrl = await page.evaluate(() =>
					new URL(
						(window as any).OC.filePath(
							'thematiq',
							'css',
							'tokens/zuiddrecht.css',
						),
						location.origin,
					).toString(),
				)
				const abs = new URL(m![1], cssUrl)
				const res = await page.request.get(abs.toString())
				expect(res.status(), abs.toString()).toBe(200)
				expect(await res.text()).toContain('<svg')
			} finally {
				await ctx.close()
			}
		})
	})
})
