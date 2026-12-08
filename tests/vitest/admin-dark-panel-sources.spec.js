/**
 * @vitest-environment jsdom
 *
 * The Dark variant panel (js/admin-dark-panel.js) for a set without dark
 * values (#2589) and the sources of its colours (#2590): the Light column and
 * both previews come from the set's files, never from the page, whose colours
 * follow the administrator's own theme.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/dark-mode/spec.md
 */

import { afterEach, describe, expect, it, vi } from 'vitest'

const PAGE = (id, name) => `
	<section id="thematiq-page-header">
		<h1 class="thematiq-page-header__title">Themes and appearance</h1>
		<div id="thematiq-lead-line"></div>
		<div class="thematiq-tab-actions" id="thematiq-tab-actions"></div>
		<nav class="thematiq-page-header__crumbs"></nav>
		<p class="thematiq-page-header__intro"></p>
	</section>
	<div id="nldesign-settings">
		<select id="nldesign-token-set-select"><option value="${id}" selected>${name}</option></select>
		<section class="thematiq-panel" data-thematiq-panel="dark" hidden>
			<div class="thematiq-dark-panel__previews"></div>
			<span class="thematiq-dark-panel__measured"></span>
			<label class="thematiq-dark-panel__filter"><input type="checkbox" class="thematiq-dark-panel__only-warnings"> Warnings only</label>
			<div class="thematiq-dark-panel__rows"></div>
			<section class="thematiq-dark-panel__check">
				<strong class="thematiq-dark-panel__score"></strong>
				<span class="thematiq-dark-panel__bar"><span></span></span>
				<ul class="thematiq-dark-panel__problems"></ul>
			</section>
		</section>
	</div>
`

// What the page carries in the dark theme: none of it may reach the panel.
const DARK_PAGE = {
	'--color-main-background': '#171717',
	'--color-main-text': '#ebebeb',
	'--color-border': '#333333',
	'--nldesign-color-background': '#171717',
	'--nldesign-color-header-background': '#101010',
	'--nldesign-color-header-text': '#202020',
	'--nldesign-color-accent-text': '#202020',
	'--nldesign-color-button-primary-text': '#202020',
	'--nldesign-component-content-surface-background-color': '#101010',
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
let added = []

// Put `extra` just before the first closing brace of `css`.
const insertIntoFirstBlock = (css, extra) => {
	const end = css.indexOf('}')
	return css.slice(0, end) + extra + css.slice(end)
}

async function open({ id, name, light, dark }) {
	window.t = (app, text, vars) =>
		String(text).replace(/\{(\w+)\}/g, (all, key) =>
			vars && key in vars ? String(vars[key]) : all,
		)
	window.OC = { linkTo: (app, path) => '/apps/' + app + '/' + path }
	window.scrollTo = vi.fn()
	global.fetch = vi.fn((url) => {
		const body = url.indexOf('/dark/') !== -1 ? dark : light
		return Promise.resolve({
			ok: body !== null,
			text: () => Promise.resolve(body || ''),
		})
	})
	document.body.innerHTML = PAGE(id, name)
	Object.entries(DARK_PAGE).forEach(([prop, value]) => {
		document.body.style.setProperty(prop, value)
		document.documentElement.style.setProperty(prop, value)
	})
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
	await import('../../js/admin-dark-panel.js?t=' + Math.random())
	window.history.replaceState(null, '', '#dark')
	window.dispatchEvent(new HashChangeEvent('hashchange'))
	await flush()
	await flush()
}

const panel = () => document.querySelector('[data-thematiq-panel="dark"]')
const row = (token) =>
	[...document.querySelectorAll('.thematiq-dark-panel__row')].find(
		(line) => line.querySelector('code')?.textContent === token,
	)
const cells = (token) =>
	[...row(token).querySelectorAll('[role="cell"]')].map((cell) =>
		cell.textContent.trim(),
	)

afterEach(() => {
	vi.restoreAllMocks()
	added.forEach(([target, type, listener]) =>
		target.removeEventListener(type, listener),
	)
	added = []
	document.body.innerHTML = ''
	document.body.removeAttribute('style')
	document.documentElement.removeAttribute('style')
	delete window.ThematiqPanels
	delete window.ThematiqDarkVariant
	delete document.documentElement.dataset.thematiqOpenPanel
})

describe('a set without dark values (#2589)', () => {
	it("says the stock set gets Nextcloud's own dark theme, without a table or 0 of 0", async () => {
		await open({
			id: 'nextcloud',
			name: 'Nextcloud (Base)',
			light: ':root { --nldesign-color-text: #222222; }',
			dark: null,
		})
		expect(global.fetch.mock.calls.map((call) => call[0])).toEqual([
			'/apps/thematiq/css/tokens/nextcloud.css',
		])
		expect(document.querySelector('#thematiq-lead-line').textContent).toBe(
			"Nextcloud's dark theme",
		)
		expect(
			panel().querySelector('.thematiq-dark-panel__measured').textContent,
		).toBe(
			"In dark mode this set uses Nextcloud's own dark theme, so there are no dark values to list or measure.",
		)
		const previews = panel().querySelectorAll('.thematiq-dark-panel__preview')
		expect(previews).toHaveLength(2)
		expect(previews[1].querySelector('.thematiq-dark-panel__frame')).toBeNull()
		expect(previews[1].textContent).toContain(
			"This set uses Nextcloud's own dark theme",
		)
		expect(
			panel().querySelector('.thematiq-dark-panel__rows').style.display,
		).toBe('none')
		expect(
			panel().querySelector('.thematiq-dark-panel__filter').style.display,
		).toBe('none')
		expect(
			panel().querySelector('.thematiq-dark-panel__check').style.display,
		).toBe('none')
		expect(panel().textContent).not.toContain('0 of 0')
		expect(panel().textContent).not.toMatch(/–\s*\.?\s*$/m)
	})

	it('says so for another set whose dark file is missing', async () => {
		await open({
			id: 'zuiddrecht',
			name: 'Gemeente Zuiddrecht',
			light: ':root { --nldesign-color-text: #1b1c1d; }',
			dark: null,
		})
		expect(document.querySelector('#thematiq-lead-line').textContent).toBe(
			'Not generated',
		)
		expect(
			panel().querySelector('.thematiq-dark-panel__measured').textContent,
		).toBe(
			'No dark variant has been generated for this set, so there are no dark values to list or measure.',
		)
		expect(
			panel().querySelectorAll('.thematiq-dark-panel__preview')[1].textContent,
		).toContain('This set has no generated dark variant to show.')
	})

	it("names Nextcloud's dark theme on the overview card's summary", async () => {
		await open({
			id: 'nextcloud',
			name: 'Nextcloud (Base)',
			light: ':root {}',
			dark: null,
		})
		const summary = await window.ThematiqDarkVariant.summary()
		expect(summary.stock).toBe(true)
		expect(summary.version).toBe('')
	})
})

describe('where the colours come from (#2590)', () => {
	const LIGHT = `:root {
		--nldesign-color-primary: #3669a5;
		--nldesign-color-text: #1b1c1d;
		--nldesign-color-link: var(--nldesign-color-primary);
		--nldesign-color-header-background: #ffffff;
		--nldesign-color-header-text: #1b1c1d;
		--nldesign-color-button-primary-background: #3669a5;
		--nldesign-color-button-primary-text: #ffffff;
	}`
	const DARK = `/* GENERATED by nldesign DarkPaletteService v9 */
@media (prefers-color-scheme: dark) { body { --nldesign-color-background: #171a20; --nldesign-color-text: #e2e3e4; --nldesign-color-header-background: #20242b; --nldesign-color-header-text: #e2e3e4; --nldesign-color-link: #5b8ac2; } }`

	it('fills the Light column from the set, not from a dark page', async () => {
		await open({
			id: 'zuiddrecht',
			name: 'Zuiddrecht',
			light: LIGHT,
			dark: DARK,
		})
		// The set names no background: Nextcloud's light one, not the page's #171717.
		expect(cells('--nldesign-color-background')[1]).toBe('#FFFFFF')
		// A var() reference is followed inside the set's file.
		expect(cells('--nldesign-color-link')[1]).toBe('#3669A5')
		// A colour neither file names says so, with no dash.
		expect(cells('--nldesign-color-accent')[1]).toBe('No value')
		expect(cells('--nldesign-color-accent')[2]).toBe('No value')
		expect(cells('--nldesign-color-accent')[3]).toBe('Not measured')
	})

	it('draws both previews from the set only, whatever the page carries', async () => {
		await open({
			id: 'zuiddrecht',
			name: 'Zuiddrecht',
			light: LIGHT,
			dark: DARK,
		})
		const frames = document.querySelectorAll('.thematiq-dark-panel__frame')
		const style = (frame, prop) => frame.style.getPropertyValue(prop)
		const all = [...frames].flatMap((frame) =>
			[...frame.style].map((prop) => style(frame, prop).toLowerCase()),
		)
		for (const value of Object.values(DARK_PAGE)) {
			expect(all).not.toContain(value)
		}
		expect(all).not.toContain('inherit')
		// Light: the light grounds the board draws, the set's own bar.
		expect(style(frames[0], '--frame-ground')).toBe('#f5f6f8')
		expect(style(frames[0], '--frame-card')).toBe('#ffffff')
		expect(style(frames[0], '--frame-bar-ink')).toBe('#1b1c1d')
		// Dark: the dark file first, the light value where the dark file is silent.
		expect(style(frames[1], '--frame-ground')).toBe('#171a20')
		expect(style(frames[1], '--frame-bar')).toBe('#20242b')
		expect(style(frames[1], '--frame-bar-ink')).toBe('#e2e3e4')
		expect(style(frames[1], '--frame-button')).toBe('#3669a5')
		expect(style(frames[1], '--frame-button-ink')).toBe('#ffffff')
		expect(style(frames[1], '--frame-soft-ink')).toBe('#e2e3e4')
	})

	it('never passes on a var() inside another value, which would resolve against the page', async () => {
		await open({
			id: 'zuiddrecht',
			name: 'Zuiddrecht',
			light: insertIntoFirstBlock(
				LIGHT,
				`--nldesign-color-background: color-mix(in srgb, var(--nldesign-color-primary) 10%, #fff);
				--nldesign-color-text-muted: var(--nldesign-color-missing,);
				--nldesign-color-accent-light: var(--nldesign-color-missing, color-mix(in srgb, var(--x) 20%, #fff));
			`,
			),
			dark: DARK,
		})
		expect(cells('--nldesign-color-background')[1]).toBe('#FFFFFF')
		expect(cells('--nldesign-color-text-muted')[1]).toBe('No value')
		const frames = document.querySelectorAll('.thematiq-dark-panel__frame')
		const all = [...frames].flatMap((frame) =>
			[...frame.style].map((prop) => frame.style.getPropertyValue(prop)),
		)
		expect(all.join(' ')).not.toContain('var(')
		expect(frames[0].style.getPropertyValue('--frame-card')).toBe('#ffffff')
		expect(frames[0].style.getPropertyValue('--frame-muted')).toBe('#1b1c1d')
		expect(frames[0].style.getPropertyValue('--frame-soft')).toBe('transparent')
	})

	it('follows var() references in the dark file for the Dark column', async () => {
		await open({
			id: 'zuiddrecht',
			name: 'Zuiddrecht',
			light: LIGHT,
			dark: DARK.replace(
				'--nldesign-color-link: #5b8ac2',
				'--nldesign-color-link: var(--nldesign-color-text)',
			),
		})
		expect(cells('--nldesign-color-link')[2]).toBe('#E2E3E4')
	})

	it('drops a light ground the set’s text does not reach 4.5:1 on', async () => {
		// #6e6e6e under #1b1c1d is about 3.4:1: readable at 3, not at 4.5.
		await open({
			id: 'zuiddrecht',
			name: 'Zuiddrecht',
			light: insertIntoFirstBlock(
				LIGHT,
				'--nldesign-component-content-surface-background-color: #6e6e6e; ',
			),
			dark: DARK,
		})
		const light = document.querySelector('.thematiq-dark-panel__frame')
		expect(light.style.getPropertyValue('--frame-ground')).toBe('#f5f6f8')
	})

	it('tells the overview card whether the set has dark values', async () => {
		await open({
			id: 'zuiddrecht',
			name: 'Zuiddrecht',
			light: LIGHT,
			dark: DARK,
		})
		expect((await window.ThematiqDarkVariant.summary()).hasDark).toBe(true)
	})
})
