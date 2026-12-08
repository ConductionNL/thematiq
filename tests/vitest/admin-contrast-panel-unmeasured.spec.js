/**
 * @vitest-environment jsdom
 *
 * The Contrast report panel (js/admin-contrast-panel.js) for pairs the report
 * could not measure: they are not counted as measured (#2537).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/compliance-evidence/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const REPORT = {
	metadata: { tokenSet: { name: 'Nextcloud (Base)' }, designSystem: 'none' },
	pairs: [
		{
			foreground: '--color-primary-text',
			background: '--color-primary',
			foregroundValue: '#ffffff',
			backgroundValue: '#00679e',
			ratio: 5.8,
			threshold: 4.5,
			basis: 'normal-text',
			verdict: 'pass',
			note: null,
		},
		{
			foreground: '--color-primary-light-text',
			background: '--color-primary-light',
			foregroundValue:
				'var( --nldesign-color-primary-light-text, var(--nldesign-color-primary) )',
			backgroundValue: '#e5eff5',
			ratio: null,
			threshold: 4.5,
			basis: 'normal-text',
			verdict: 'unevaluated',
			note: '--color-primary-light-text: value "var( --nldesign-color-primary-light-text, var(--nldesign-color-primary) )" is not a parseable colour literal',
		},
		{
			foreground: '--color-main-text',
			background: '--color-main-background',
			foregroundValue: null,
			backgroundValue: '#ffffff',
			ratio: null,
			threshold: 4.5,
			basis: 'normal-text',
			verdict: 'unevaluated',
			note: '--color-main-text: unresolved reference --nldesign-color-text',
		},
	],
	summary: { passed: 1, failed: 0, unevaluated: 2, verdict: 'incomplete' },
}

const PAGE = `
	<section id="thematiq-page-header">
		<h1 class="thematiq-page-header__title">Themes and appearance</h1>
		<div id="thematiq-lead-line"></div>
		<div class="thematiq-tab-actions" id="thematiq-tab-actions"></div>
		<nav class="thematiq-page-header__crumbs"></nav>
		<p class="thematiq-page-header__intro"></p>
	</section>
	<div id="nldesign-settings">
		<section class="thematiq-panel" data-thematiq-panel="contrast" hidden>
			<div class="thematiq-contrast-panel__tiles"></div>
			<table><tbody class="thematiq-contrast-panel__rows"></tbody></table>
			<div class="thematiq-contrast-panel__about"></div>
		</section>
	</div>
`

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('Contrast report panel with unmeasured pairs', () => {
	let added = []

	beforeEach(async () => {
		window.t = (app, text, vars) =>
			String(text).replace(/\{(\w+)\}/g, (all, key) =>
				vars && key in vars ? String(vars[key]) : all,
			)
		window.OC = { generateUrl: (url) => url, requestToken: 'token' }
		window.scrollTo = vi.fn()
		document.documentElement.lang = 'en-GB'
		global.fetch = vi.fn(() =>
			Promise.resolve({ json: () => Promise.resolve(REPORT) }),
		)
		document.body.innerHTML = PAGE
		window.history.replaceState(null, '', window.location.pathname)
		for (const target of [window, document]) {
			const original = target.addEventListener.bind(target)
			vi.spyOn(target, 'addEventListener').mockImplementation(
				(type, listener, options) => {
					added.push([target, type, listener])
					original(type, listener, options)
				},
			)
		}
		vi.resetModules()
		await import('../../js/admin-panels.js?t=' + Math.random())
		await import('../../js/admin-contrast-panel.js?t=' + Math.random())
		window.history.replaceState(null, '', '#contrast')
		window.dispatchEvent(new HashChangeEvent('hashchange'))
		await flush()
		await flush()
	})

	afterEach(() => {
		vi.restoreAllMocks()
		added.forEach(([target, type, listener]) =>
			target.removeEventListener(type, listener),
		)
		added = []
		document.body.innerHTML = ''
		delete window.ThematiqPanels
		delete document.documentElement.dataset.thematiqOpenPanel
	})

	it('counts only the measured pairs as measured, and says how many were not', () => {
		const tiles = [
			...document.querySelectorAll('.thematiq-contrast-panel__tiles > *'),
		].map((tile) => tile.textContent)
		expect(tiles).toEqual([
			'1pairs measured',
			'1pass WCAG 2.1 AA',
			'0too low',
			'2cannot be assessed',
		])
		expect(document.querySelector('#thematiq-lead-line').textContent).toBe(
			'1 of 1 measured pairs pass, 2 not measured, token set Nextcloud (Base)',
		)
	})

	describe('an unresolved colour (#2596)', () => {
		const rows = () => [
			...document.querySelectorAll('.thematiq-contrast-panel__rows tr'),
		]
		const side = (row, index) => {
			const cell = row.querySelectorAll('td')[index]
			return {
				value: cell.querySelector('.thematiq-contrast-panel__value')
					.textContent,
				swatch: cell.querySelector('.thematiq-contrast-panel__swatch').style,
			}
		}

		it('reads "not resolved" with the token it refers to, without a swatch', () => {
			const fallback = side(rows()[1], 0)
			expect(fallback.value).toBe(
				'Not resolved, refers to --nldesign-color-primary-light-text',
			)
			expect(fallback.value).not.toContain('var(')
			expect(fallback.swatch.background).toBe('')
			expect(fallback.swatch.visibility).toBe('hidden')
			const reference = side(rows()[2], 0)
			expect(reference.value).toBe(
				'Not resolved, refers to --nldesign-color-text',
			)
			expect(reference.swatch.visibility).toBe('hidden')
		})

		it('breaks the referred token name only after its inner hyphens', () => {
			const ref = rows()[1]
				.querySelectorAll('td')[0]
				.querySelector('.thematiq-contrast-panel__value code')
			expect(ref.textContent).toBe('--nldesign-color-primary-light-text')
			// The value line breaks anywhere; the name opts out of that.
			expect(ref.style.wordBreak).toBe('normal')
			expect(ref.style.overflowWrap).toBe('normal')
			const pieces = [...ref.childNodes].map((node) =>
				node.nodeName === 'WBR' ? '|' : node.textContent,
			)
			expect(pieces.join('')).toBe('--nldesign-|color-|primary-|light-|text')
		})

		it('keeps the resolved side of an unmeasured pair', () => {
			const background = side(rows()[1], 1)
			expect(background.value).toBe('#E5EFF5')
			expect(background.swatch.background).toContain('rgb(229, 239, 245)')
		})

		it('draws no example in colours that were not measured', () => {
			const [measured, fallback, reference] = rows().map(
				(row) => row.querySelectorAll('td')[2],
			)
			expect(
				measured.querySelector('.thematiq-contrast-panel__example').style
					.color,
			).not.toBe('')
			for (const cell of [fallback, reference]) {
				expect(
					cell.querySelector('.thematiq-contrast-panel__example'),
				).toBeNull()
				expect(cell.textContent).toBe('Not measured')
			}
		})
	})
})
