/**
 * @vitest-environment jsdom
 *
 * An app's configured name (app-menu-app-title): a `title` on an app of the
 * `app_menu` groups replaces the app's own name on its tile in the apps menu
 * and on its pin in the top bar. Without it both keep the app's own name.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const APPS = ['launchpad', 'dossiq', 'thematiq']

const CORE_APPS = APPS.map((id) => ({
	id,
	name: id.charAt(0).toUpperCase() + id.slice(1),
	href: '/index.php/apps/' + id + '/',
	icon: '/apps/' + id + '/img/app.svg',
	active: false,
}))

function installState(state) {
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) => {
				if (app === 'thematiq' && key === 'app-menu') {
					return state
				}
				if (app === 'core' && key === 'apps') {
					return CORE_APPS
				}
				return fallback
			},
		},
	}
}

async function loadScript() {
	vi.resetModules()
	delete window.thematiqAppMenuOpening
	await import('../../js/app-menu.js?t=' + Math.random())
	for (let i = 0; i < 5; i++) {
		await Promise.resolve()
	}
}

function page() {
	document.body.innerHTML =
		'<header id="header"><div class="header-start"><a id="nextcloud"></a>'
		+ '<nav class="app-menu"><button class="app-menu__waffle" aria-expanded="true"></button></nav>'
		+ '</div><div class="header-end"></div></header>'
		+ '<div class="app-menu__popover-base"><div class="app-menu__popover"><div class="app-menu__grid">'
		+ CORE_APPS.map(
			(app) =>
				`<a class="app-item" role="menuitem" tabindex="-1" href="${app.href}">`
				+ `<span class="app-item__circle"></span><span class="app-item__label">${app.name}</span></a>`,
		).join('')
		+ '</div></div></div>'
	document.getElementById('header').getBoundingClientRect = () => ({
		left: 0,
		right: 1440,
		top: 0,
		bottom: 68,
		width: 1440,
		height: 68,
	})
	return document.querySelector('.app-menu__grid')
}

function state(apps) {
	return {
		groups: [{ title: 'Apps', apps }],
		labels: { title: 'Apps' },
		order: [],
		pins: ['launchpad', 'dossiq'],
		settings: { columns: 4, rows: 6, rowsAboveFold: 3, topBarTitles: true },
	}
}

const labels = (grid) =>
	Array.from(grid.querySelectorAll('.app-item__label')).map((el) => el.textContent)

const pinNames = () =>
	Array.from(document.querySelectorAll('nav.thematiq-app-pins > a')).map((a) =>
		a.getAttribute('aria-label'),
	)

describe('an app’s configured name', () => {
	beforeEach(() => {
		global.OC = { generateUrl: (url) => url, requestToken: 'token' }
		global.fetch = vi.fn(() => Promise.resolve({ ok: true }))
	})

	afterEach(() => {
		if (window.thematiqAppMenuObserver) {
			window.thematiqAppMenuObserver.disconnect()
			delete window.thematiqAppMenuObserver
		}
		document.body.innerHTML = ''
		delete global.OCP
	})

	it('replaces the app’s own name on its tile and its pin', async () => {
		const grid = page()
		installState(
			state([
				{ id: 'launchpad', title: 'Intranet' },
				{ id: 'dossiq' },
				{ id: 'thematiq', title: 'Thema' },
			]),
		)
		await loadScript()

		expect(labels(grid)).toEqual(['Intranet', 'Dossiq', 'Thema'])
		expect(pinNames()).toEqual(['Intranet', 'Dossiq'])
		const name = document.querySelector(
			'nav.thematiq-app-pins > a .thematiq-app-pins__name',
		)
		expect(name.textContent).toBe('Intranet')
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-an-app-carries-the-organisations-name-for-it
	it('keeps every app’s own name without a configured one', async () => {
		const grid = page()
		installState(
			state([{ id: 'launchpad' }, { id: 'dossiq' }, { id: 'thematiq' }]),
		)
		await loadScript()

		expect(labels(grid)).toEqual(['Launchpad', 'Dossiq', 'Thematiq'])
		expect(pinNames()).toEqual(['Launchpad', 'Dossiq'])
	})
})
