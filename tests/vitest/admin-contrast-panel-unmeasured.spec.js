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
})
