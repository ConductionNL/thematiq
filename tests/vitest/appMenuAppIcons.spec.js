/**
 * @vitest-environment jsdom
 *
 * An app's configured icon (app-menu-app-icons): `appIcons` in the menu state
 * replaces the app's own icon on its tile in the apps menu and on its pin in
 * the top bar, outlined at its stroke width or filled without one. Without it
 * both keep the app's own icon.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const APPS = ['launchpad', 'dossiq', 'files']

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
				+ `<span class="app-item__circle"><img class="app-item__icon" src="${app.icon}"></span>`
				+ `<span class="app-item__label">${app.name}</span></a>`,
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

function state(appIcons) {
	return {
		groups: [{ title: 'Apps', apps: APPS.map((id) => ({ id })) }],
		labels: { title: 'Apps' },
		order: [],
		pins: ['launchpad', 'dossiq'],
		settings: { columns: 4, rows: 6, rowsAboveFold: 3, topBarTitles: true },
		...(appIcons ? { appIcons } : {}),
	}
}

const tileIcon = (grid, id) =>
	grid
		.querySelector(`a.app-item[href="/index.php/apps/${id}/"] .app-item__circle`)
		.style.getPropertyValue('--thematiq-app-icon')

const pinIcon = (id) =>
	document
		.querySelector(
			`nav.thematiq-app-pins > a[href="/index.php/apps/${id}/"] .thematiq-app-pins__icon`,
		)
		.style.getPropertyValue('--thematiq-app-icon')

describe('an app’s configured icon', () => {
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

	it('paints the mask Nextcloud 35.0.4 draws on a tile, and leaves an app without a glyph', async () => {
		const grid = page()
		grid.querySelectorAll('.app-item__circle').forEach((circle) => {
			const mask = document.createElement('span')
			mask.className = 'app-icon__img'
			mask.style.setProperty('--app-icon-url', 'url("/own.svg")')
			circle.replaceWith(mask)
		})
		installState(state({ launchpad: { path: 'M3 6h18v12H3z' } }))
		await loadScript()

		const mask = (id) =>
			decodeURIComponent(
				grid
					.querySelector(
						`a.app-item[href="/index.php/apps/${id}/"] .app-icon__img`,
					)
					.style.getPropertyValue('--app-icon-url'),
			)
		expect(mask('launchpad')).toContain("d='M3 6h18v12H3z'")
		expect(mask('dossiq')).toBe('url("/own.svg")')
	})

	it('draws the configured path, outlined or filled, on its tile and its pin', async () => {
		const grid = page()
		installState(
			state({
				launchpad: { path: 'M3 10l9-7 9 7', stroke: 1.6 },
				files: { path: 'M3 6h18v12H3z' },
			}),
		)
		await loadScript()

		const outlined = decodeURIComponent(tileIcon(grid, 'launchpad'))
		expect(outlined).toContain("stroke-width='1.6'")
		expect(outlined).toContain("fill='none'")
		expect(outlined).toContain("d='M3 10l9-7 9 7'")
		const filled = decodeURIComponent(tileIcon(grid, 'files'))
		expect(filled).toContain("fill='black'")
		expect(filled).not.toContain('stroke')
		expect(tileIcon(grid, 'dossiq')).toBe('url("/apps/dossiq/img/app.svg")')
		expect(decodeURIComponent(pinIcon('launchpad'))).toContain(
			"d='M3 10l9-7 9 7'",
		)
		expect(pinIcon('dossiq')).toBe('url("/apps/dossiq/img/app.svg")')
	})

	it('ignores anything that is not path data', async () => {
		const grid = page()
		installState(state({ launchpad: { path: "M0 0'/><script>" } }))
		await loadScript()

		expect(tileIcon(grid, 'launchpad')).toBe(
			'url("/apps/launchpad/img/app.svg")',
		)
	})

	it('draws a configured path on an external app’s tile in place of its own icon', async () => {
		const grid = page()
		installState({
			...state({
				'external-ubo-register': {
					path: 'M8 10a3 3 0 1 0 0-6',
					stroke: 1.6,
				},
			}),
			external: {
				title: 'Systemen',
				apps: [
					{
						key: 'external-ubo-register',
						label: 'UBO-register',
						url: 'https://example.org/ubo',
						icon: 'M1 1h2v2H1z',
					},
					{
						key: 'external-other',
						label: 'Other',
						url: 'https://example.org/other',
						icon: 'M1 1h2v2H1z',
					},
				],
			},
		})
		await loadScript()

		const own = grid.querySelector(
			'a[data-thematiq-external="external-ubo-register"] svg',
		)
		expect(own.getAttribute('fill')).toBe('none')
		expect(own.getAttribute('stroke-width')).toBe('1.6')
		expect(own.querySelector('path').getAttribute('d')).toBe(
			'M8 10a3 3 0 1 0 0-6',
		)
		const other = grid.querySelector(
			'a[data-thematiq-external="external-other"] svg',
		)
		expect(other.getAttribute('fill')).toBe('currentColor')
		expect(other.querySelector('path').getAttribute('d')).toBe('M1 1h2v2H1z')
	})

	it('draws a tile of its own for a grouped app with an href that Nextcloud draws none for', async () => {
		const grid = page()
		const base = state({
			thematiq: { path: 'M12 3a9 9 0 1 0 0 18', stroke: 1.6 },
		})
		base.groups[0].apps.push({
			id: 'thematiq',
			title: 'Thema',
			description: 'huisstijl',
			href: '/index.php/settings/user/theming',
		})
		base.groups[0].apps.push({ id: 'other', href: 'https://example.org/' })
		installState(base)
		await loadScript()

		const tiles = grid.querySelectorAll('a[data-thematiq-link-tile]')
		expect(tiles).toHaveLength(1)
		expect(tiles[0].getAttribute('href')).toBe(
			'/index.php/settings/user/theming',
		)
		expect(tiles[0].querySelector('.app-item__label').textContent).toBe('Thema')
		expect(
			decodeURIComponent(
				tiles[0]
					.querySelector('.app-item__circle')
					.style.getPropertyValue('--thematiq-app-icon'),
			),
		).toContain("d='M12 3a9 9 0 1 0 0 18'")
		// files has a Nextcloud tile, so a link on it never adds a second one.
		expect(
			grid.querySelectorAll('a.app-item[href="/index.php/apps/files/"]'),
		).toHaveLength(1)
	})

	it('the kvk set gives thematiq a Thema link tile with its glyph (KvK shows Thema)', () => {
		const sets = JSON.parse(
			fs.readFileSync(
				path.resolve(__dirname, '../../token-sets.json'),
				'utf8',
			),
		)
		const menu = sets.find((set) => set.id === 'kvk').app_menu
		const thematiq = menu.groups
			.flatMap((group) => group.apps)
			.filter((app) => app.id === 'thematiq')
		expect(thematiq).toHaveLength(1)
		expect(thematiq[0].href).toBe('/index.php/settings/user/theming')
		expect(thematiq[0].title.nl).toBe('Thema')
		expect(menu.app_icons.thematiq.path).toMatch(/^M12 3a9 9 0 1 0 0 18/)
	})

	it('the kvk set gives the UBO register the board outline of two people at stroke 1.6', () => {
		const sets = JSON.parse(
			fs.readFileSync(
				path.resolve(__dirname, '../../token-sets.json'),
				'utf8',
			),
		)
		const icon = sets.find((set) => set.id === 'kvk').app_menu.app_icons[
			'external-ubo-register'
		]
		expect(icon.stroke).toBe(1.6)
		// Two heads and two shoulders: four subpaths.
		expect(icon.path.match(/M/g)).toHaveLength(4)
		expect(icon.path).toMatch(/^M8 10a3 3 0 1 0 0-6/)
	})

	it('keeps every app’s own icon without configured ones', async () => {
		const grid = page()
		installState(state(null))
		await loadScript()

		expect(tileIcon(grid, 'launchpad')).toBe(
			'url("/apps/launchpad/img/app.svg")',
		)
		expect(pinIcon('launchpad')).toBe('url("/apps/launchpad/img/app.svg")')
	})
})
