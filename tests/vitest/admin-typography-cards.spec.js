/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin-typography-cards.js: the Typefaces facts and uploads, the Dark variant
 * facts and the Contrast report figures of TqAdminFonts.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-lettering-and-dark-variant-is-drawn-as-tqadminfonts-req-aset-108
 */

import { afterEach, describe, expect, it, vi } from 'vitest'

function markup() {
	document.body.innerHTML = `
		<section id="thematiq-typefaces">
			<dl class="thematiq-typefaces__facts"></dl>
			<div class="thematiq-typefaces__uploads" hidden></div>
		</section>
		<dl class="thematiq-dark-card__facts"></dl>
		<section id="thematiq-contrast-card">
			<dl class="thematiq-contrast-card__figures"></dl>
			<button data-thematiq-download="json"></button>
		</section>
		<a id="nldesign-compliance-report-json"></a>`
}

const REPORT = {
	metadata: { generatedAt: '2026-10-07T12:05:00Z' },
	pairs: [
		{ verdict: 'pass', ratio: 5.6, threshold: 4.5 },
		{ verdict: 'pass', ratio: 7.2, threshold: 4.5 },
		{ verdict: 'pass', ratio: 4.6, threshold: 3 },
		{ verdict: 'fail', ratio: 2.1, threshold: 4.5 },
	],
}

async function load({
	fonts = [],
	library = [],
	summary = null,
	hiddenTab = false,
} = {}) {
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
	global.fetch = vi.fn((url) => {
		const body =
			url.indexOf('compliance-report') !== -1
				? REPORT
				: url.indexOf('/library') !== -1
					? { library }
					: { fonts }
		return Promise.resolve({ ok: true, json: () => Promise.resolve(body) })
	})
	markup()
	if (hiddenTab === true) {
		const tab = document.createElement('div')
		tab.dataset.thematiqTab = 'typography'
		tab.hidden = true
		tab.appendChild(document.getElementById('thematiq-contrast-card'))
		document.body.appendChild(tab)
	}
	vi.resetModules()
	await import('../../js/lib/whenShown.js?t=' + Math.random())
	await import('../../js/admin-typography-cards.js?t=' + Math.random())
	await new Promise((resolve) => setTimeout(resolve, 0))
	await new Promise((resolve) => setTimeout(resolve, 0))
}

const pairs = (selector) =>
	[...document.querySelectorAll(selector + ' dt')].map((dt) => [
		dt.textContent,
		dt.nextElementSibling.textContent,
	])

afterEach(() => {
	delete window.ThematiqWhenShown
	document.body.innerHTML = ''
	vi.restoreAllMocks()
})

describe('Typefaces', () => {
	it('names an uploaded face per role, the uploads and the library', async () => {
		await load({
			fonts: [
				{
					id: 'zs',
					name: 'ZuiddrechtSerif',
					role: 'heading',
					size: 217088,
					uploadedAt: 1791288000,
				},
			],
			library: [
				{ name: 'Fira Sans', roles: ['body'] },
				{ name: 'Lato', roles: [] },
			],
		})
		expect(pairs('.thematiq-typefaces__facts')).toEqual([
			['Headings', 'ZuiddrechtSerif, uploaded'],
			['Body text', 'Fira Sans, from the library'],
			['Own fonts', '1 uploaded: ZuiddrechtSerif (headings)'],
			['Library', '2 approved typefaces'],
		])
		const uploads = document.querySelector('.thematiq-typefaces__uploads')
		expect(uploads.hidden).toBe(false)
		expect(uploads.querySelector('strong').textContent).toBe('ZuiddrechtSerif')
		expect(uploads.querySelector('.thematiq-typefaces__role').textContent).toBe(
			'Headings',
		)
		expect(
			uploads.querySelector('.thematiq-typefaces__upload-meta').textContent,
		).toMatch(/^WOFF2, 212 kB, uploaded /)
	})

	it('hides the uploads list when nothing is uploaded', async () => {
		await load()
		expect(pairs('.thematiq-typefaces__facts')[2]).toEqual([
			'Own fonts',
			'None uploaded',
		])
		expect(document.querySelector('.thematiq-typefaces__uploads').hidden).toBe(
			true,
		)
	})
})

describe('Dark variant', () => {
	it('lists the generator, the adjusted colours and the warnings', async () => {
		await load({
			summary: { version: '9', adjusted: 3, total: 15, warnings: 2 },
		})
		expect(pairs('.thematiq-dark-card__facts')).toEqual([
			['Generator', 'version 9'],
			['Adjusted tokens', '3 of 15'],
			['Contrast', '2 warnings'],
		])
	})
})

describe('Contrast report', () => {
	// @spec openspec/specs/admin-settings/spec.md#scenario-aaa-is-counted-against-the-stricter-threshold
	it('counts AA by verdict and AAA against the stricter threshold', async () => {
		await load()
		const figures = [
			...document.querySelectorAll('.thematiq-contrast-card__figures > div'),
		].map((figure) => [
			figure.firstChild.textContent,
			figure.lastChild.textContent,
		])
		expect(figures.slice(0, 3)).toEqual([
			['Colour pairs', '4'],
			['Meet AA', '3 of 4'],
			['Meet AAA', '2 of 4'],
		])
		expect(figures[3][0]).toBe('Measured')
	})

	it('asks for the report only once its tab is shown', async () => {
		await load({ hiddenTab: true })
		const reportReads = () =>
			global.fetch.mock.calls.filter(
				([url]) => url.indexOf('compliance-report') !== -1,
			).length
		expect(reportReads()).toBe(0)
		expect(
			document.querySelectorAll('.thematiq-contrast-card__figures > div'),
		).toHaveLength(0)

		document.querySelector('[data-thematiq-tab]').hidden = false
		for (let i = 0; i < 4; i++) {
			await new Promise((resolve) => setTimeout(resolve, 0))
		}
		expect(reportReads()).toBe(1)
		expect(
			document.querySelectorAll('.thematiq-contrast-card__figures > div'),
		).toHaveLength(4)
	})

	it("downloads through the page's own report link", async () => {
		await load()
		const link = document.getElementById('nldesign-compliance-report-json')
		const clicked = vi.fn()
		link.addEventListener('click', clicked)
		document.querySelector('[data-thematiq-download="json"]').click()
		expect(clicked).toHaveBeenCalledTimes(1)
	})
})
