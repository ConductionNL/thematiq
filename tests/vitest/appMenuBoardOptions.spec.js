/**
 * @vitest-environment jsdom
 *
 * The set's apps menu options (apps-menu-board-options): the external apps in
 * an open section of their own with the set's heading, the drag hint beside
 * the title, the settings label and the footer's count. Without them the menu
 * is arranged as before.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/apps-menu-board-options/specs/workplace-layout/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

function installState(state) {
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) =>
				app === 'thematiq' && key === 'app-menu' ? state : fallback,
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

function tile(id, { outlined = false, href } = {}) {
	return (
		`<a class="app-item${outlined ? ' app-item--outlined' : ''}" role="menuitem" tabindex="-1" href="${href || '/index.php/apps/' + id + '/'}">`
		+ `<span class="app-item__circle"><img class="app-item__icon" src="/apps/${id}/img/app.svg"></span>`
		+ `<span class="app-item__label">${id}</span></a>`
	)
}

const APPS = [
	'launchpad',
	'dossiq',
	'pipelinq',
	'files',
	'calendar',
	'mail',
	'spreed',
	'learniq',
	'decidiq',
	'thematiq',
	'contacts',
]

function openMenu() {
	document.body.innerHTML =
		'<button class="app-menu__waffle" aria-expanded="true"></button>'
		+ '<div class="app-menu__popover-base"><div class="app-menu__popover"><div class="app-menu__grid">'
		+ APPS.map((id) => tile(id)).join('')
		+ tile('more-apps', { outlined: true, href: '/index.php/settings/apps' })
		+ '</div></div></div>'
	return document.querySelector('.app-menu__grid')
}

const EXTERNAL = {
	title: 'Externe apps',
	note: 'opent in een nieuw tabblad',
	apps: ['hr', 'mijn', 'ubo', 'dep'].map((key) => ({
		key: 'external-' + key,
		label: key,
		line: 'Systeem',
		url: 'https://' + key + '.example.org',
		icon: 'M4 4h16v16H4z',
	})),
}

function menu(extra = {}) {
	return {
		groups: [
			{
				title: 'Werk',
				apps: APPS.map((id) => ({ id, description: 'regel ' + id })),
			},
		],
		external: EXTERNAL,
		manageLabel: 'Apps beheren',
		labels: {
			title: 'Apps',
			allApps: 'Meer',
			hideApps: 'Minder',
			dragHint: 'Sleep een app om de volgorde te wijzigen.',
			moveHint: 'Alt met een pijltjestoets verplaatst de app.',
		},
		order: [],
		settings: { columns: 4, rows: 6, rowsAboveFold: 2 },
		...extra,
	}
}

// The board's menu: three rows above the fold hold the eleven apps.
const BOARD = {
	settings: { columns: 4, rows: 6, rowsAboveFold: 3 },
	externalOpen: true,
	externalTitle: 'KVK-systemen',
	hintPlace: 'title',
	hint: 'Sleep een app naar de bovenbalk om hem vast te zetten',
	settingsLabel: 'Appmenu instellen',
	count: '{apps} apps, {systems} systemen',
}

const visible = (grid, selector) =>
	Array.from(grid.querySelectorAll(selector)).filter(
		(el) => !el.hasAttribute('data-thematiq-folded'),
	)

describe('the set options of the apps menu', () => {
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
		delete window.ThematiqMenuSettingsDialog
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-the-external-apps-stay-open-with-a-count
	it('keeps the external apps open under the set heading and counts the entries', async () => {
		const grid = openMenu()
		installState(menu(BOARD))
		await loadScript()

		const external = visible(grid, ':scope > a[data-thematiq-external]')
		expect(external).toHaveLength(4)
		const heading = grid.querySelector('[data-thematiq-row="external"]')
		expect(heading.hasAttribute('data-thematiq-folded')).toBe(false)
		expect(heading.querySelector('h2').textContent).toBe('KVK-systemen')
		// The external apps follow the apps, after the heading.
		const lastApp = Math.max(
			...visible(
				grid,
				':scope > a.app-item:not([data-thematiq-external]):not([data-thematiq-outlined])',
			).map((a) => Number(a.style.order)),
		)
		expect(Number(heading.style.order)).toBeGreaterThan(lastApp)
		expect(
			external.every(
				(a) => Number(a.style.order) > Number(heading.style.order),
			),
		).toBe(true)
		// Eleven apps fit the twelve places above the fold: no toggle.
		const toggle = grid.querySelector('[data-thematiq-row="toggle"]')
		expect(toggle === null || toggle.hasAttribute('data-thematiq-folded')).toBe(
			true,
		)
		expect(grid.querySelector('.thematiq-app-menu__count').textContent).toBe(
			'11 apps, 4 systemen',
		)
	})

	it('puts the hint beside the title and labels the settings button', async () => {
		window.ThematiqMenuSettingsDialog = { open: vi.fn() }
		const grid = openMenu()
		const state = menu(BOARD)
		state.labels.menuSettings = 'Menu-instellingen'
		installState(state)
		await loadScript()

		const row = grid.querySelector('[data-thematiq-row="title"]')
		expect(row.getAttribute('data-thematiq-hint-place')).toBe('title')
		expect(row.querySelector('.thematiq-app-menu__title-hint').textContent).toBe(
			BOARD.hint,
		)
		expect(row.querySelector('.hidden-visually').textContent).toBe(
			'Alt met een pijltjestoets verplaatst de app.',
		)
		const footer = grid.querySelector('[data-thematiq-row="footer"]')
		expect(footer.querySelector('.thematiq-app-menu__hint')).toBeNull()
		expect(
			footer.querySelector('.thematiq-app-menu__settings').textContent,
		).toBe('Appmenu instellen')
		expect(footer.lastElementChild.className).toBe('thematiq-app-menu__count')
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-a-configured-title-names-the-panel
	it('names the panel with the menu title and keeps the hint beside it', async () => {
		const grid = openMenu()
		installState(
			menu({
				...BOARD,
				title: 'Apps van de werkplek',
				hint: 'Ministerie van Voorbeeldzaken',
			}),
		)
		await loadScript()

		const row = grid.querySelector('[data-thematiq-row="title"]')
		expect(row.querySelector('h2').textContent).toBe('Apps van de werkplek')
		expect(row.getAttribute('data-thematiq-hint-place')).toBe('title')
		expect(row.querySelector('.thematiq-app-menu__title-hint').textContent).toBe(
			'Ministerie van Voorbeeldzaken',
		)
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-without-a-title-the-panel-keeps-apps
	it('keeps "Apps" as the title without a menu title', async () => {
		const grid = openMenu()
		installState(menu(BOARD))
		await loadScript()

		expect(
			grid.querySelector('[data-thematiq-row="title"] h2').textContent,
		).toBe('Apps')
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-zuiddrechts-menu-is-unchanged
	it('arranges the menu as before without the options', async () => {
		const grid = openMenu()
		installState(menu())
		await loadScript()

		// Eight above the fold, the rest and every external app folded.
		expect(visible(grid, ':scope > a[data-thematiq-external]')).toHaveLength(0)
		expect(
			grid.querySelector('[data-thematiq-row="external"] h2').textContent,
		).toBe('Externe apps')
		expect(
			grid
				.querySelector('[data-thematiq-row="toggle"]')
				.hasAttribute('data-thematiq-folded'),
		).toBe(false)
		const footer = grid.querySelector('[data-thematiq-row="footer"]')
		expect(
			footer.querySelector('.thematiq-app-menu__hint').textContent,
		).toContain('Sleep een app om de volgorde te wijzigen.')
		expect(footer.querySelector('.thematiq-app-menu__count')).toBeNull()
		expect(
			grid
				.querySelector('[data-thematiq-row="title"]')
				.hasAttribute('data-thematiq-hint-place'),
		).toBe(false)
	})
})
