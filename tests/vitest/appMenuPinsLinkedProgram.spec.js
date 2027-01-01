/**
 * @vitest-environment jsdom
 *
 * Pins of an app that links to another program: the navigation entry has an
 * address without `/apps/`, and its pin is stored under the entry's id, so
 * it stays in the bar after a reload. Harness copied from appMenuPins.spec.js.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/app-menu-pins-shared-bar/specs/apps-menu-pins/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const OPENPROJECT = 'https://openproject.example.org'

const CORE_APPS = [
	{
		id: 'files',
		name: 'Files',
		href: '/index.php/apps/files/',
		icon: '/apps/files/img/app.svg',
		active: true,
	},
	{
		id: 'integration_openproject',
		name: 'OpenProject',
		href: OPENPROJECT,
		icon: '/apps/integration_openproject/img/app.svg',
		active: false,
	},
]

const LABELS = {
	pinned: 'Vastgezette apps',
	dropToPin: 'Laat los om vast te zetten',
	releaseToRemove: 'Laat los om te verwijderen',
	pinnedApp: '{app} staat nu vast in de bovenbalk.',
	unpinnedApp: '{app} is uit de bovenbalk gehaald.',
	pinFull: 'Je kunt maximaal {max} apps vastzetten.',
	pinSaveFailed: 'De vastgezette apps konden niet worden opgeslagen.',
	moved: '{app} staat nu op plaats {place} van {total}.',
}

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

async function tick() {
	for (let i = 0; i < 5; i++) {
		await Promise.resolve()
	}
}

async function loadScript() {
	vi.resetModules()
	delete window.thematiqAppMenuOpening
	await import('../../js/app-menu.js?t=' + Math.random())
	await tick()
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

function bar() {
	return document.querySelector('nav.thematiq-app-pins')
}

function pinned() {
	return Array.from(bar().querySelectorAll('a[data-thematiq-pin]')).map((a) =>
		a.getAttribute('data-thematiq-pin'),
	)
}

function altP(target) {
	target.dispatchEvent(
		new KeyboardEvent('keydown', {
			key: 'p',
			code: 'KeyP',
			altKey: true,
			bubbles: true,
			cancelable: true,
		}),
	)
}

describe('pinning an app that links to another program', () => {
	let posted

	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
		posted = []
		global.OC = { generateUrl: (url) => url, requestToken: 'token' }
		global.fetch = vi.fn((url, options) => {
			posted.push({ url, body: JSON.parse(options.body) })
			return Promise.resolve({ ok: true })
		})
	})

	afterEach(() => {
		vi.useRealTimers()
		if (window.thematiqAppMenuObserver) {
			window.thematiqAppMenuObserver.disconnect()
			delete window.thematiqAppMenuObserver
		}
		document.body.innerHTML = ''
		delete global.OCP
		delete global.OC
		delete global.fetch
	})

	it('stores the pin under the entry id and draws it again after a reload', async () => {
		const grid = page()
		installState({ labels: LABELS, order: [], pins: [] })
		await loadScript()

		const tile = grid.querySelector(`a[href="${OPENPROJECT}"]`)
		tile.focus()
		altP(tile)
		expect(pinned()).toEqual(['integration_openproject'])
		vi.advanceTimersByTime(500)
		expect(posted[0].body.pins).toEqual(['integration_openproject'])

		if (window.thematiqAppMenuObserver) {
			window.thematiqAppMenuObserver.disconnect()
			delete window.thematiqAppMenuObserver
		}
		page()
		installState({
			labels: LABELS,
			order: [],
			pins: posted[0].body.pins,
		})
		await loadScript()

		expect(pinned()).toEqual(['integration_openproject'])
		expect(
			bar()
				.querySelector('[data-thematiq-pin="integration_openproject"]')
				.getAttribute('href'),
		).toBe(OPENPROJECT)
	})
})
