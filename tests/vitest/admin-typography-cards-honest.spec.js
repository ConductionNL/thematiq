/**
 * @vitest-environment jsdom
 *
 * js/admin-typography-cards.js on Lettering and dark variant: what the Dark
 * variant card says for the stock set (#2589) and how the Contrast report card
 * counts pairs that could not be measured (#2537).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-lettering-and-dark-variant-is-drawn-as-tqadminfonts-req-aset-108
 */

import { afterEach, describe, expect, it, vi } from 'vitest'

async function load({ report = { pairs: [] }, summary = null } = {}) {
	const fill = (text, vars) =>
		String(text).replace(/{(\w+)}/g, (m, k) =>
			vars && k in vars ? String(vars[k]) : m,
		)
	global.t = (app, text, vars) => fill(text, vars)
	global.n = (app, one, many, count, vars) =>
		fill((count === 1 ? one : many).replace('%n', count), vars)
	global.OC = { generateUrl: (url) => url, requestToken: 'token' }
	window.ThematiqDarkVariant =
		summary === null ? undefined : { summary: () => Promise.resolve(summary) }
	global.fetch = vi.fn((url) =>
		Promise.resolve({
			ok: true,
			json: () =>
				Promise.resolve(
					url.indexOf('compliance-report') !== -1 ? report : { fonts: [] },
				),
		}),
	)
	document.body.innerHTML = `
		<dl class="thematiq-dark-card__facts"></dl>
		<section id="thematiq-contrast-card">
			<dl class="thematiq-contrast-card__figures"></dl>
		</section>`
	vi.resetModules()
	await import('../../js/admin-typography-cards.js?t=' + Math.random())
	await new Promise((resolve) => setTimeout(resolve, 0))
	await new Promise((resolve) => setTimeout(resolve, 0))
}

const figures = (selector) =>
	[...document.querySelectorAll(selector + ' dt')].map((dt) => [
		dt.textContent,
		dt.nextElementSibling.textContent,
	])

afterEach(() => {
	document.body.innerHTML = ''
	delete window.ThematiqDarkVariant
	vi.restoreAllMocks()
})

describe('Dark variant card', () => {
	it("names Nextcloud's dark theme for the stock set instead of Not generated", async () => {
		await load({
			summary: {
				version: '',
				stock: true,
				hasDark: false,
				adjusted: 0,
				total: 15,
				warnings: 0,
			},
		})
		expect(figures('.thematiq-dark-card__facts')).toEqual([
			['Generator', "Nextcloud's dark theme"],
			['Adjusted tokens', 'Not measured'],
			['Contrast', 'Not measured'],
		])
	})

	it('keeps Not generated for another set without a dark file', async () => {
		await load({
			summary: {
				version: '',
				stock: false,
				hasDark: false,
				adjusted: 0,
				total: 15,
				warnings: 0,
			},
		})
		expect(figures('.thematiq-dark-card__facts')).toEqual([
			['Generator', 'Not generated'],
			['Adjusted tokens', 'Not measured'],
			['Contrast', 'Not measured'],
		])
	})
})

describe('Contrast report card', () => {
	const unevaluated = { verdict: 'unevaluated', ratio: null, threshold: 4.5 }
	const card = () => figures('.thematiq-contrast-card__figures').slice(0, 3)

	it('does not count pairs that were not measured as failing', async () => {
		await load({ report: { pairs: Array(18).fill(unevaluated) } })
		expect(card()).toEqual([
			['Colour pairs', '18 (18 not measured)'],
			['Meet AA', 'Not measured'],
			['Meet AAA', 'Not measured'],
		])
	})

	it('counts AA and AAA out of the measured pairs', async () => {
		await load({
			report: {
				pairs: [
					{ verdict: 'pass', ratio: 7.2, threshold: 4.5 },
					{ verdict: 'pass', ratio: 5.6, threshold: 4.5 },
					{ verdict: 'fail', ratio: 2.1, threshold: 4.5 },
					unevaluated,
				],
			},
		})
		expect(card()).toEqual([
			['Colour pairs', '4 (1 not measured)'],
			['Meet AA', '2 of 3 measured'],
			['Meet AAA', '1 of 3 measured'],
		])
	})
})
