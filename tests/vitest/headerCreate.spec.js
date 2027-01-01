/**
 * @vitest-environment jsdom
 *
 * The Quick add button in the workplace top bar (MlInbox, ClWeek, TbBoard,
 * AppMenuQuickActions): js/header-create.js draws it before the bell on every
 * page while the Create button is on, and its menu lists the apps menu's own
 * Create actions.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 * @spec openspec/specs/workplace-quick-add/spec.md#requirement-every-page-shows-the-create-button-in-the-bar-req-tqqa-003
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const BAR =
	'<header id="header"><div class="header-end">'
	+ '<div id="notifications"></div><div id="contactsmenu"></div><nav id="user-menu"></nav>'
	+ '</div></header>'

function installState(openApp) {
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) =>
				app === 'core' && key === 'apps'
					? { [openApp]: { id: openApp, name: openApp, active: true } }
					: fallback,
		},
	}
}

async function loadScript() {
	vi.resetModules()
	await import('../../js/header-create.js?t=' + Math.random())
	await new Promise((resolve) => setTimeout(resolve, 0))
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('the Quick add button', () => {
	let ran

	beforeEach(() => {
		document.body.innerHTML = BAR
		global.t = (app, text) => text
		ran = []
		window.thematiqCreateActions = {
			button: true,
			title: 'Create',
			failed: 'The file could not be created.',
			list: vi.fn(() =>
				Promise.resolve([
					{
						name: 'New document',
						icon: 'M0 0',
						run: () => ran.push('document'),
					},
					{
						name: 'New spreadsheet',
						icon: 'M0 0',
						run: () => ran.push('spreadsheet'),
					},
				]),
			),
		}
	})

	afterEach(() => {
		document.body.innerHTML = ''
		delete global.OCP
		delete global.t
		delete window.thematiqCreateActions
	})

	it('marks a stroked icon as a line, so the header rules leave it unfilled', async () => {
		installState('mail')
		await loadScript()

		const svg = document.querySelector('#header .thematiq-quick-add__button svg')
		expect(svg.getAttribute('fill')).toBe('none')
		expect(svg.getAttribute('class')).toBe('thematiq-icon-line')
		// Every set, not only kvk: the Zuidwaard menu drew its funnel filled.
		const sheet = fs.readFileSync(
			path.resolve(__dirname, '../../css/header-workplace.css'),
			'utf8',
		)
		expect(sheet).toMatch(
			/body:not\(#body-login\):not\(#y\) #header \.thematiq-icon-line \*\s*\{\s*fill: none !important;/,
		)
	})

	it('sits before the bell, a 44px round button with a menu', async () => {
		installState('mail')
		await loadScript()

		const wrap = document.querySelector(
			'#header .header-end > .thematiq-quick-add',
		)
		expect(wrap.nextElementSibling.id).toBe('notifications')
		const button = wrap.querySelector('button')
		expect(button.getAttribute('aria-label')).toBe('Quick add')
		expect(button.getAttribute('aria-haspopup')).toBe('menu')
		expect(button.getAttribute('aria-expanded')).toBe('false')
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-nextcloud-34
	it('stands directly right of the search when the end of the bar holds it (Nextcloud 34)', async () => {
		document.body.innerHTML =
			'<header id="header"><div class="header-end">'
			+ '<div class="unified-search-menu"></div>'
			+ '<div id="notifications"></div><div id="contactsmenu"></div><nav id="user-menu"></nav>'
			+ '</div></header>'
		installState('mail')
		await loadScript()

		const wrap = document.querySelector('.thematiq-quick-add')
		expect(wrap.previousElementSibling.className).toBe('unified-search-menu')
		expect(wrap.nextElementSibling.id).toBe('notifications')
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-nextcloud-35
	it('stands directly right of the search in the centre column (Nextcloud 35)', async () => {
		document.body.innerHTML =
			'<header id="header"><div class="header-start"></div>'
			+ '<div class="header-center"><div id="unified-search"></div></div>'
			+ '<div class="header-end"><div id="notifications"></div><nav id="user-menu"></nav></div>'
			+ '</header>'
		installState('files')
		await loadScript()

		const wrap = document.querySelector('.thematiq-quick-add')
		expect(wrap.parentElement.className).toBe('header-center')
		expect(wrap.previousElementSibling.id).toBe('unified-search')
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-the-search-mounts-late
	it('follows the search again when Nextcloud mounts it after the button', async () => {
		document.body.innerHTML =
			'<header id="header"><div class="header-end">'
			+ '<div id="notifications"></div><nav id="user-menu"></nav>'
			+ '</div></header>'
		installState('deck')
		await loadScript()
		const wrap = document.querySelector('.thematiq-quick-add')
		expect(wrap.nextElementSibling.id).toBe('notifications')

		const search = document.createElement('div')
		search.className = 'unified-search-menu'
		const end = document.querySelector('#header .header-end')
		end.insertBefore(search, end.firstChild)
		await flush()

		expect(search.nextElementSibling).toBe(wrap)
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-calendar-gets-the-same-button-as-files
	it('draws the same button and the same entries on every app', async () => {
		const drawn = []
		for (const app of ['files', 'calendar', 'settings', 'dossiq']) {
			document.body.innerHTML = BAR
			installState(app)
			await loadScript()
			const wrap = document.querySelector(
				'#header .header-end > .thematiq-quick-add',
			)
			expect(wrap, app).not.toBeNull()
			expect(wrap.nextElementSibling.id).toBe('notifications')
			wrap.querySelector('button').click()
			await flush()
			drawn.push(
				Array.from(wrap.querySelectorAll('[role="menuitem"]')).map(
					(item) => item.textContent,
				),
			)
		}
		expect(drawn).toEqual(Array(4).fill(['New document', 'New spreadsheet']))
	})

	it('draws the button without asking for the actions, and asks once on the first open', async () => {
		installState('files')
		await loadScript()
		expect(document.querySelector('.thematiq-quick-add')).not.toBeNull()
		expect(window.thematiqCreateActions.list).not.toHaveBeenCalled()
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-the-create-button-switched-off
	it('is not drawn with the Create button switched off', async () => {
		window.thematiqCreateActions.button = false
		installState('files')
		await loadScript()
		document.dispatchEvent(new window.CustomEvent('thematiq:create-actions'))
		expect(document.querySelector('.thematiq-quick-add')).toBeNull()
	})

	it('waits for the apps menu to share its actions', async () => {
		const source = window.thematiqCreateActions
		delete window.thematiqCreateActions
		installState('calendar')
		await loadScript()
		expect(document.querySelector('.thematiq-quick-add')).toBeNull()

		window.thematiqCreateActions = source
		document.dispatchEvent(new window.CustomEvent('thematiq:create-actions'))
		expect(document.querySelector('.thematiq-quick-add')).not.toBeNull()
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-drawing-the-button-asks-nothing
	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-the-same-list-as-the-apps-menu
	it('lists the shared actions on the first open, fetched once, and runs one', async () => {
		installState('deck')
		await loadScript()

		const button = document.querySelector('.thematiq-quick-add__button')
		button.click()
		await flush()
		const menu = document.querySelector('.thematiq-quick-add__menu')
		expect(menu.hidden).toBe(false)
		expect(button.getAttribute('aria-expanded')).toBe('true')
		const items = Array.from(menu.querySelectorAll('[role="menuitem"]'))
		expect(items.map((item) => item.textContent)).toEqual([
			'New document',
			'New spreadsheet',
		])
		expect(document.activeElement).toBe(items[0])

		items[1].click()
		expect(ran).toEqual(['spreadsheet'])
		expect(menu.hidden).toBe(true)

		button.click()
		await flush()
		expect(window.thematiqCreateActions.list).toHaveBeenCalledTimes(1)
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-a-filled-icon
	it('draws a stroked entry icon as an outline and an entry without a stroke filled in the icon colour', async () => {
		window.thematiqCreateActions.list = vi.fn(() =>
			Promise.resolve([
				{
					name: 'Nieuwe e-mail',
					icon: 'M3 5h18v14H3zM3 5l9 7 9-7',
					stroke: 1.6,
					run: () => ran.push('mail'),
				},
				{ name: 'New document', icon: 'M0 0', run: () => ran.push('doc') },
			]),
		)
		installState('dossiq')
		await loadScript()
		document.querySelector('.thematiq-quick-add__button').click()
		await flush()

		const [envelope, filled] = Array.from(
			document.querySelectorAll(
				'.thematiq-quick-add__menu .thematiq-quick-add__mark svg',
			),
		)
		expect(envelope.getAttribute('fill')).toBe('none')
		expect(envelope.getAttribute('class')).toBe('thematiq-icon-line')
		expect(envelope.getAttribute('stroke')).toBe('currentColor')
		expect(envelope.getAttribute('stroke-width')).toBe('1.6')
		expect(filled.getAttribute('fill')).toBe('currentColor')
		expect(filled.hasAttribute('class')).toBe(false)
		expect(filled.hasAttribute('stroke')).toBe(false)
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-escape-closes
	it('closes on Escape and gives the focus back to the button', async () => {
		installState('mail')
		await loadScript()

		const button = document.querySelector('.thematiq-quick-add__button')
		button.click()
		await flush()
		const menu = document.querySelector('.thematiq-quick-add__menu')
		menu.dispatchEvent(
			new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
		)
		expect(menu.hidden).toBe(true)
		expect(document.activeElement).toBe(button)
	})

	it('says so when there is nothing to create', async () => {
		window.thematiqCreateActions.list = () => Promise.resolve([])
		installState('mail')
		await loadScript()

		document.querySelector('.thematiq-quick-add__button').click()
		await flush()
		expect(
			document.querySelector('.thematiq-quick-add__status').textContent,
		).toBe('Nothing to create here.')
	})

	it('moves through the items with the arrows, wrapping, and closes on Tab', async () => {
		installState('mail')
		await loadScript()
		document.querySelector('.thematiq-quick-add__button').click()
		await flush()
		const menu = document.querySelector('.thematiq-quick-add__menu')
		const items = Array.from(menu.querySelectorAll('[role="menuitem"]'))
		const key = (name) =>
			menu.dispatchEvent(
				new window.KeyboardEvent('keydown', { key: name, bubbles: true }),
			)

		key('ArrowDown')
		expect(document.activeElement).toBe(items[1])
		key('ArrowDown')
		expect(document.activeElement).toBe(items[0])
		key('ArrowUp')
		expect(document.activeElement).toBe(items[1])
		key('a')
		expect(menu.hidden).toBe(false)
		key('Tab')
		expect(menu.hidden).toBe(true)
	})

	it('closes on a second click of the button and on a click outside it', async () => {
		installState('mail')
		await loadScript()
		const button = document.querySelector('.thematiq-quick-add__button')
		const menu = document.querySelector('.thematiq-quick-add__menu')
		button.click()
		await flush()
		button.click()
		expect(menu.hidden).toBe(true)
		expect(button.getAttribute('aria-expanded')).toBe('false')

		button.click()
		await flush()
		menu.click()
		expect(menu.hidden).toBe(false)
		document.getElementById('notifications').click()
		expect(menu.hidden).toBe(true)
	})

	it('says there is nothing to create when the actions cannot be listed', async () => {
		window.thematiqCreateActions.list = () =>
			Promise.reject(new Error('offline'))
		installState('mail')
		await loadScript()
		document.querySelector('.thematiq-quick-add__button').click()
		await flush()
		await flush()
		expect(
			document.querySelector('.thematiq-quick-add__status').textContent,
		).toBe('Nothing to create here.')
	})

	it('opens again with the failure when an action reports one', async () => {
		window.thematiqCreateActions.list = () =>
			Promise.resolve([
				{ name: 'New document', icon: 'M0 0', run: (failed) => failed() },
			])
		installState('deck')
		await loadScript()
		const button = document.querySelector('.thematiq-quick-add__button')
		button.click()
		await flush()
		document.querySelector('.thematiq-quick-add__menu [role="menuitem"]').click()

		const menu = document.querySelector('.thematiq-quick-add__menu')
		expect(menu.hidden).toBe(false)
		expect(button.getAttribute('aria-expanded')).toBe('true')
		expect(menu.querySelector('.thematiq-quick-add__status').textContent).toBe(
			'The file could not be created.',
		)
	})

	it('puts the button back when Nextcloud re-renders the end of the bar', async () => {
		installState('calendar')
		await loadScript()
		const wrap = document.querySelector('.thematiq-quick-add')
		const end = document.querySelector('#header .header-end')
		end.remove()
		const fresh = document.createElement('div')
		fresh.className = 'header-end'
		fresh.innerHTML = '<div id="notifications"></div>'
		document.getElementById('header').appendChild(fresh)
		await flush()

		expect(fresh.firstElementChild).toBe(wrap)
		expect(wrap.nextElementSibling.id).toBe('notifications')
	})

	it('is not drawn without translations, and needs no apps state', async () => {
		installState('mail')
		delete global.t
		await loadScript()
		expect(document.querySelector('.thematiq-quick-add')).toBeNull()

		global.t = (app, text) => text
		delete global.OCP
		await loadScript()
		expect(document.querySelector('.thematiq-quick-add')).not.toBeNull()
	})

	it('waits for DOMContentLoaded while the page is loading', async () => {
		installState('mail')
		const readyState = vi
			.spyOn(document, 'readyState', 'get')
			.mockReturnValue('loading')
		await loadScript()
		expect(document.querySelector('.thematiq-quick-add')).toBeNull()

		readyState.mockReturnValue('complete')
		document.dispatchEvent(new Event('DOMContentLoaded'))
		expect(document.querySelector('.thematiq-quick-add')).not.toBeNull()
		readyState.mockRestore()
	})
	it('stays round and unlabelled unless the set asks for a written button', async () => {
		installState('mail')
		await loadScript()
		const button = document.querySelector('.thematiq-quick-add__button')
		expect(button.getAttribute('aria-label')).toBe('Quick add')
		expect(document.querySelector('.thematiq-quick-add__label')).toBeNull()
		expect(document.querySelector('.thematiq-quick-add--labelled')).toBeNull()
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-the-open-apps-own-words
	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-a-set-with-only-the-labelled-option
	it('writes the open app create label when the set asks for it', async () => {
		document.documentElement.style.setProperty(
			'--thematiq-quick-add-labelled',
			'1',
		)
		document.body.insertAdjacentHTML(
			'beforeend',
			'<div id="content"><div id="app-navigation-vue"><div class="app-navigation-new"><button> Nieuwe  zaak </button></div></div></div>',
		)
		try {
			installState('dossiq')
			await loadScript()
			const button = document.querySelector('.thematiq-quick-add__button')
			expect(button.hasAttribute('aria-label')).toBe(false)
			expect(
				button.querySelector('.thematiq-quick-add__label').textContent,
			).toBe('Nieuwe zaak')
			expect(
				document.querySelector('.thematiq-quick-add--labelled'),
			).not.toBeNull()
		} finally {
			document.documentElement.style.removeProperty(
				'--thematiq-quick-add-labelled',
			)
		}
	})

	it('falls back to the menu title when the open app has no create button', async () => {
		document.documentElement.style.setProperty(
			'--thematiq-quick-add-labelled',
			'1',
		)
		try {
			installState('mail')
			await loadScript()
			expect(
				document.querySelector('.thematiq-quick-add__label').textContent,
			).toBe('Create')
		} finally {
			document.documentElement.style.removeProperty(
				'--thematiq-quick-add-labelled',
			)
		}
	})
	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-the-conduction-new-set-on-a-dossiq-page
	it('writes the one generic word on every page when the set asks for it', async () => {
		document.documentElement.style.setProperty(
			'--thematiq-quick-add-labelled',
			'1',
		)
		document.documentElement.style.setProperty(
			'--thematiq-quick-add-generic-label',
			'1',
		)
		document.body.insertAdjacentHTML(
			'beforeend',
			'<div id="content"><div id="app-navigation-vue"><div class="app-navigation-new"><button>Nieuwe zaak</button></div></div></div>',
		)
		try {
			installState('dossiq')
			await loadScript()
			const button = document.querySelector('.thematiq-quick-add__button')
			expect(
				button.querySelector('.thematiq-quick-add__label').textContent,
			).toBe('New')
			expect(button.hasAttribute('aria-label')).toBe(false)
		} finally {
			document.documentElement.style.removeProperty(
				'--thematiq-quick-add-labelled',
			)
			document.documentElement.style.removeProperty(
				'--thematiq-quick-add-generic-label',
			)
		}
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-the-generic-option-alone
	it('keeps the generic word round and unlabelled without the labelled option', async () => {
		document.documentElement.style.setProperty(
			'--thematiq-quick-add-generic-label',
			'1',
		)
		try {
			installState('mail')
			await loadScript()
			expect(document.querySelector('.thematiq-quick-add__label')).toBeNull()
			expect(
				document
					.querySelector('.thematiq-quick-add__button')
					.getAttribute('aria-label'),
			).toBe('Quick add')
		} finally {
			document.documentElement.style.removeProperty(
				'--thematiq-quick-add-generic-label',
			)
		}
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-the-start-page-with-the-option
	it('hides the button on an app without its own create button when the set asks for it', async () => {
		document.documentElement.style.setProperty(
			'--thematiq-quick-add-own-only',
			'1',
		)
		try {
			installState('launchpad')
			await loadScript()
			const wrap = document.querySelector('.thematiq-quick-add')
			expect(wrap).not.toBeNull()
			expect(wrap.hidden).toBe(true)
			document.body.insertAdjacentHTML(
				'beforeend',
				'<div id="content"><div id="app-navigation-vue"><div class="app-navigation-new"><button>Nieuwe zaak</button></div></div></div>',
			)
			document.dispatchEvent(new Event('thematiq:create-actions'))
			expect(wrap.hidden).toBe(false)
		} finally {
			document.documentElement.style.removeProperty(
				'--thematiq-quick-add-own-only',
			)
		}
	})

	it('writes and shows the create action a page declares without app navigation', async () => {
		document.documentElement.style.setProperty(
			'--thematiq-quick-add-labelled',
			'1',
		)
		document.documentElement.style.setProperty(
			'--thematiq-quick-add-own-only',
			'1',
		)
		try {
			installState('launchpad')
			document.body.insertAdjacentHTML('beforeend', '<div id="content"></div>')
			await loadScript()
			const wrap = document.querySelector('.thematiq-quick-add')
			expect(wrap.hidden).toBe(true)
			document
				.getElementById('content')
				.insertAdjacentHTML(
					'beforeend',
					'<a hidden data-page-create href="/index.php/apps/pipelinq/leads?action=create"> Nieuwe  lead </a>',
				)
			await flush()
			expect(wrap.hidden).toBe(false)
			expect(
				wrap.querySelector('.thematiq-quick-add__label').textContent,
			).toBe('Nieuwe lead')
		} finally {
			document.documentElement.style.removeProperty(
				'--thematiq-quick-add-labelled',
			)
			document.documentElement.style.removeProperty(
				'--thematiq-quick-add-own-only',
			)
		}
	})

	it('prefers the app navigation create button over a declared one', async () => {
		document.documentElement.style.setProperty(
			'--thematiq-quick-add-labelled',
			'1',
		)
		document.body.insertAdjacentHTML(
			'beforeend',
			'<div id="content"><div id="app-navigation-vue"><div class="app-navigation-new"><button>Nieuwe zaak</button></div></div>'
				+ '<a hidden data-page-create href="/x">Nieuwe lead</a></div>',
		)
		try {
			installState('dossiq')
			await loadScript()
			expect(
				document.querySelector('.thematiq-quick-add__label').textContent,
			).toBe('Nieuwe zaak')
		} finally {
			document.documentElement.style.removeProperty(
				'--thematiq-quick-add-labelled',
			)
		}
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-a-set-without-the-option
	it('keeps the button on every app without the own-only option', async () => {
		installState('launchpad')
		await loadScript()
		expect(document.querySelector('.thematiq-quick-add').hidden).toBe(false)
	})
})
