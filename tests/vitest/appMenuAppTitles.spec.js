/**
 * @vitest-environment jsdom
 *
 * A name without grouping the menu (menu-app-titles): the `app_menu` block's
 * `app_titles` names an app on its tile and its pin while the grid keeps
 * Nextcloud's own list; a section app's `title` still wins.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-rename-an-app-without-grouping-the-menu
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

function state(extra) {
	return {
		labels: { title: 'Apps' },
		order: [],
		pins: ['launchpad', 'dossiq'],
		settings: { columns: 4, rows: 6, rowsAboveFold: 3, topBarTitles: true },
		...extra,
	}
}

const labels = (grid) =>
	Array.from(grid.querySelectorAll('.app-item__label')).map((el) => el.textContent)

const pinNames = () =>
	Array.from(document.querySelectorAll('nav.thematiq-app-pins > a')).map((a) =>
		a.getAttribute('aria-label'),
	)

describe('an app’s name from app_titles', () => {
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

	// @spec openspec/specs/workplace-layout/spec.md#scenario-pin-title-per-set
	it('names the launchpad pin and tile Vandaag and keeps every app in the grid', async () => {
		const grid = page()
		installState(state({ appTitles: { launchpad: 'Vandaag' } }))
		await loadScript()

		expect(labels(grid)).toEqual(['Vandaag', 'Dossiq', 'Thematiq'])
		expect(pinNames()).toEqual(['Vandaag', 'Dossiq'])
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-a-section-title-wins
	it('lets a section app’s title win over app_titles', async () => {
		const grid = page()
		installState(
			state({
				groups: [
					{
						title: 'Apps',
						apps: [
							{ id: 'launchpad', title: 'Intranet' },
							{ id: 'dossiq' },
							{ id: 'thematiq' },
						],
					},
				],
				appTitles: { launchpad: 'Vandaag' },
			}),
		)
		await loadScript()

		expect(labels(grid)).toEqual(['Intranet', 'Dossiq', 'Thematiq'])
		expect(pinNames()).toEqual(['Intranet', 'Dossiq'])
	})
})
