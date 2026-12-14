/*
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * @e2e openspec/specs/lasuite-stack/spec.md
 *
 * The La Suite element overrides that lasuite-parity.spec.ts's colour table
 * only half asserts: the primary button's hover step, the header that sits
 * flush on the content with no visible chrome, and the full-bleed shell with
 * the sidebar's soft right shadow. Measured on the Files app, which renders
 * Nextcloud's own header, shell, sidebar and a nextcloud-vue primary button.
 *
 * GLOBAL STATE: activating `lasuite` changes the instance-wide active token
 * set; the prior set is restored in afterAll, as lasuite-parity.spec.ts does.
 */
import { test, expect, Page } from '@playwright/test'
import { requestToken, getTokenSet, setTokenSet } from '../workflows/_helpers'

const THEMING_URL = '/settings/admin/theming'
const FILES_URL = '/index.php/apps/files/'

// From css/systems/lasuite/brand-override.css (the deployed violet).
const BRAND_550 = 'rgb(94, 92, 208)' // #5e5cd0, the button at rest
const BRAND_650 = 'rgb(72, 68, 173)' // #4844ad, the button on hover
const BRAND_050 = 'rgb(238, 241, 250)' // #eef1fa, the on-brand text

let baseline: string | null = null

async function openFilesUnderLasuite(page: Page): Promise<void> {
	await page.goto(THEMING_URL, { waitUntil: 'domcontentloaded' })
	const token = await requestToken(page)
	await setTokenSet(page, token, 'lasuite')
	await page.goto(FILES_URL, { waitUntil: 'domcontentloaded' })
	await expect(page.locator('#header')).toBeVisible({ timeout: 30_000 })
	await expect(page.locator('#content-vue')).toBeVisible({ timeout: 30_000 })
}

/** Sum of the R, G and B channels of an rgb()/rgba() string: lower is darker. */
function channelSum(rgb: string): number {
	const m = rgb.match(/\d+(\.\d+)?/g)
	if (!m) throw new Error(`not a colour: ${rgb}`)
	return Number(m[0]) + Number(m[1]) + Number(m[2])
}

test.describe('lasuite-stack element overrides', () => {
	test.setTimeout(120_000)

	test.beforeAll(async ({ browser }) => {
		test.setTimeout(120_000)
		const page = await browser.newPage()
		await page.goto(THEMING_URL, { waitUntil: 'domcontentloaded' })
		baseline = await getTokenSet(page, await requestToken(page))
		await page.close()
	})

	test.afterAll(async ({ browser }) => {
		if (baseline === null) return
		const page = await browser.newPage()
		await page.goto(THEMING_URL, { waitUntil: 'domcontentloaded' })
		await setTokenSet(page, await requestToken(page), baseline)
		await page.close()
	})

	test(
		// @e2e lasuite-stack::controls-carry-la-suite-radii
		'the primary button is brand at rest, darker brand on hover, with light text and a 4px radius',
		async ({ page }) => {
			await openFilesUnderLasuite(page)
			const button = page
				.locator('.files-list__header .button-vue--vue-primary')
				.first()
			await expect(button).toBeVisible({ timeout: 30_000 })
			// Park the pointer away from the button so the rest state is read.
			await page.mouse.move(1, 400)
			const rest = await button.evaluate((el) => {
				const cs = getComputedStyle(el)
				return {
					bg: cs.backgroundColor,
					color: cs.color,
					radius: cs.borderRadius,
				}
			})
			expect(rest.bg, 'button fill at rest is brand-550').toBe(BRAND_550)
			expect(rest.radius, 'button radius').toBe('4px')
			// The spec's "white" text is La Suite's on-brand brand-050, a near-white.
			expect(rest.color, 'button text is the on-brand near-white').toBe(
				BRAND_050,
			)
			expect(channelSum(rest.color)).toBeGreaterThan(3 * 230)

			await button.hover()
			await expect
				.poll(
					() =>
						button.evaluate(
							(el) => getComputedStyle(el).backgroundColor,
						),
					{
						message: 'button fill on hover is brand-650',
					},
				)
				.toBe(BRAND_650)
			const hover = await button.evaluate(
				(el) => getComputedStyle(el).backgroundColor,
			)
			expect(
				channelSum(hover),
				'the hover step is darker than rest',
			).toBeLessThan(channelSum(rest.bg))
		},
	)

	test(
		// @e2e lasuite-stack::header-sits-flush-against-content-with-no-visible-chrome
		'the header is white, flat, rule-less, padded 18px and flush on the content',
		async ({ page }) => {
			await openFilesUnderLasuite(page)
			const m = await page.evaluate(() => {
				const header = document.querySelector('#header') as HTMLElement
				const content = document.querySelector('#content-vue') as HTMLElement
				const cs = getComputedStyle(header)
				return {
					position: cs.position,
					bg: cs.backgroundColor,
					shadow: cs.boxShadow,
					borderWidth: cs.borderBottomWidth,
					borderStyle: cs.borderBottomStyle,
					borderColor: cs.borderBottomColor,
					paddingLeft: cs.paddingLeft,
					paddingRight: cs.paddingRight,
					headerBottom: header.getBoundingClientRect().bottom,
					contentTop: content.getBoundingClientRect().top,
				}
			})
			// Nextcloud's own out-of-flow positioning, not forced back into flow.
			expect(
				['absolute', 'fixed'],
				`#header position is ${m.position}`,
			).toContain(m.position)
			expect(
				Math.abs(m.contentTop - m.headerBottom),
				'gap between header and content',
			).toBeLessThanOrEqual(0.5)
			expect(m.bg, 'header background').toBe('rgb(255, 255, 255)')
			expect(m.shadow, 'header shadow').toBe('none')
			expect(m.borderWidth).toBe('1px')
			expect(m.borderStyle).toBe('solid')
			expect(m.borderColor, 'the bottom border is transparent').toBe(
				'rgba(0, 0, 0, 0)',
			)
			expect(m.paddingLeft).toBe('18px')
			expect(m.paddingRight).toBe('18px')
		},
	)

	test(
		// @e2e lasuite-stack::shell-and-sidebar-render-full-bleed
		'the shell is square with no margin and the sidebar is square with a soft right shadow and a hairline',
		async ({ page }) => {
			await openFilesUnderLasuite(page)
			const nav = page.locator('#app-navigation-vue, #app-navigation').first()
			await expect(nav).toBeVisible({ timeout: 30_000 })
			const m = await page.evaluate(() => {
				const content = document.querySelector('#content-vue') as HTMLElement
				const nav = document.querySelector(
					'#app-navigation-vue, #app-navigation',
				) as HTMLElement
				const c = getComputedStyle(content)
				const n = getComputedStyle(nav)
				return {
					contentRadius: c.borderRadius,
					contentMargin: [
						c.marginTop,
						c.marginRight,
						c.marginBottom,
						c.marginLeft,
					],
					navRadius: n.borderRadius,
					navShadow: n.boxShadow,
					navBorderRightWidth: n.borderRightWidth,
					navBorderRightStyle: n.borderRightStyle,
					navLeft: nav.getBoundingClientRect().left,
					box: content.getBoundingClientRect().toJSON(),
					header: (
						document.querySelector('#header') as HTMLElement
					).getBoundingClientRect().bottom,
					vw: document.documentElement.clientWidth,
					vh: window.innerHeight,
				}
			})
			expect(m.contentRadius, '#content-vue radius').toBe('0px')
			// No side or bottom margin. On Nextcloud 34 #content-vue is a body
			// child, so its only top margin is the header height it has to clear
			// (element-overrides.css, `body > #content-vue`); the box itself is
			// what full-bleed means: edge to edge, header to floor.
			expect(
				m.contentMargin.slice(1),
				'#content-vue right, bottom, left margin',
			).toEqual(['0px', '0px', '0px'])
			expect(
				Math.round(m.box.left),
				'#content-vue starts at the left edge',
			).toBe(0)
			expect(
				Math.round(m.box.right),
				'#content-vue reaches the right edge',
			).toBe(m.vw)
			expect(Math.round(m.box.bottom), '#content-vue reaches the floor').toBe(
				m.vh,
			)
			expect(
				Math.abs(m.box.top - m.header),
				'#content-vue starts under the header',
			).toBeLessThanOrEqual(0.5)
			expect(m.navRadius, 'sidebar radius').toBe('0px')
			expect(m.navShadow, 'sidebar shadow').toBe(
				'rgba(0, 0, 0, 0.05) 10px 0px 10px 0px',
			)
			expect(m.navBorderRightWidth, 'sidebar hairline').toBe('1px')
			expect(m.navBorderRightStyle).toBe('solid')
			expect(m.navLeft, 'the sidebar is flush with the left edge').toBe(0)
		},
	)
})
