/**
 * @vitest-environment jsdom
 *
 * The Before and After drawings and the dark variant fact of Layout and
 * options (js/admin-layout-panel.js, board TqLayout): the drawn top bar shows
 * the real logo as an image, the Before bar Nextcloud's app icons, the
 * workplace bar the organisation, the name and the role, and the dark variant
 * fact the version of the generator that wrote the active set's dark file.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-each-tool-is-the-page-or-panel-its-board-draws-req-aset-103
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

function page(layout, header) {
	return `
		<select id="nldesign-token-set-select"><option value="zuiddrecht" selected>Zuiddrecht</option></select>
		<section class="thematiq-panel" data-thematiq-panel="layout">
			<form>
				<select id="thematiq-workplace-layout"><option value="">Follow</option><option value="light"${layout === 'light' ? ' selected' : ''}>Light</option></select>
				<select id="thematiq-header-style"><option value="">Follow</option><option value="workplace"${header === 'workplace' ? ' selected' : ''}>Workplace</option></select>
				<span class="thematiq-layout-panel__website"></span>
				<a class="thematiq-layout-panel__website-link"></a>
				<span class="thematiq-layout-panel__dark-version" hidden></span>
			</form>
			<aside class="thematiq-panel__aside">
				<span class="thematiq-panel__count"></span>
				<span class="thematiq-layout-panel__summary"></span>
				<div class="thematiq-layout-panel__changes"></div>
			</aside>
		</section>`
}

let registered = null

function state(overrides = {}) {
	const values = {
		'core/capabilities': {
			theming: {
				name: 'Municipality of Zuiddrecht',
				logoheader: '/core/img/logo/logo.svg',
			},
			nldesign: {
				logos: { emblem: '/apps/thematiq/img/logos/zuiddrecht-emblem.svg' },
			},
		},
		'thematiq/tokenSets': [
			{ id: 'zuiddrecht', name: 'Gemeente Zuiddrecht', layout: {} },
		],
		'thematiq/header-user': {
			name: 'Pieter Jansen',
			role: 'Communications adviser',
		},
		...overrides,
	}
	return (app, key, fallback) =>
		app + '/' + key in values ? values[app + '/' + key] : fallback
}

async function open({
	layout = 'light',
	header = 'workplace',
	loadState = state(),
	darkFile = '',
} = {}) {
	document.body.innerHTML = page(layout, header)
	window.OCP = { InitialState: { loadState } }
	vi.stubGlobal(
		'fetch',
		vi.fn(() =>
			Promise.resolve({ ok: true, text: () => Promise.resolve(darkFile) }),
		),
	)
	vi.resetModules()
	await import('../../js/admin-layout-panel.js?t=' + Math.random())
	registered.onOpen()
	await new Promise((resolve) => setTimeout(resolve, 0))
}

const before = () =>
	document.querySelector('.thematiq-layout-panel__preview--before')
const after = () => document.querySelector('.thematiq-layout-panel__preview--after')

describe('TqLayout drawings', () => {
	beforeEach(() => {
		registered = null
		window.OC = {
			getCurrentUser: () => ({ displayName: 'Pieter Jansen' }),
			linkTo: (app, path) => '/apps/' + app + '/' + path,
		}
		window.ThematiqPanels = {
			register: (hash, config) => {
				registered = config
			},
		}
	})

	afterEach(() => {
		document.body.innerHTML = ''
		delete window.OC
		delete window.OCP
		delete window.ThematiqPanels
		vi.unstubAllGlobals()
	})

	it('draws Nextcloud header logo and four app icons in the Before bar', async () => {
		await open()
		const logo = before().querySelector('img.thematiq-preview__logo')
		expect(logo).not.toBeNull()
		expect(logo.getAttribute('src')).toBe('/core/img/logo/logo.svg')
		expect(logo.getAttribute('alt')).toBe('')
		expect(before().querySelectorAll('svg.thematiq-preview__icon')).toHaveLength(
			4,
		)
	})

	it('draws the emblem, organisation, name and role in the workplace After bar', async () => {
		await open()
		const logo = after().querySelector('img.thematiq-preview__logo--emblem')
		expect(logo.getAttribute('src')).toBe(
			'/apps/thematiq/img/logos/zuiddrecht-emblem.svg',
		)
		expect(after().querySelector('.thematiq-preview__org').textContent).toBe(
			'Municipality of Zuiddrecht',
		)
		expect(after().querySelector('.thematiq-preview__user').textContent).toBe(
			'Pieter Jansen',
		)
		expect(after().querySelector('.thematiq-preview__role').textContent).toBe(
			'Communications adviser',
		)
	})

	it('leaves the role out when the page has none', async () => {
		await open({ loadState: state({ 'thematiq/header-user': null }) })
		expect(after().querySelector('.thematiq-preview__user')).not.toBeNull()
		expect(after().querySelector('.thematiq-preview__role')).toBeNull()
	})

	it('keeps a decorative placeholder when Nextcloud names no logo', async () => {
		await open({ header: '', loadState: state({ 'core/capabilities': {} }) })
		const logo = after().querySelector('.thematiq-preview__logo')
		expect(logo.tagName).toBe('SPAN')
	})

	it('names the dark generator version from the active set dark file', async () => {
		await open({ darkFile: '/* generated by DarkPaletteService v9 */' })
		const line = document.querySelector('.thematiq-layout-panel__dark-version')
		expect(fetch).toHaveBeenCalledWith(
			'/apps/thematiq/css/tokens/dark/zuiddrecht.css',
		)
		expect(line.textContent).toBe('Generator version 9')
		expect(line.hidden).toBe(false)
	})

	it('hides the version line when the dark file names no generator', async () => {
		await open({ darkFile: '' })
		const line = document.querySelector('.thematiq-layout-panel__dark-version')
		expect(line.hidden).toBe(true)
	})
})
