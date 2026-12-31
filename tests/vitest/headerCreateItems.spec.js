/**
 * @vitest-environment jsdom
 *
 * The create menu's own entries: a set or an administrator names what the
 * top bar's create menu offers (`create_items`), and js/app-menu.js shares
 * those in place of the Files creators: the open app's own create action, a
 * Files kind, or a page, each left out when its target is missing.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/header-create-items/specs/workplace-quick-add/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const DOCX =
	'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

const LABELS = { create: 'Nieuw maken', createFailed: 'Mislukt.' }

const ITEMS = [
	{ own: true, path: 'M12 5v14M5 12h14', stroke: 1.6 },
	{
		href: '/apps/mail/',
		app: 'mail',
		label: 'Nieuwe e-mail',
		path: 'M3 6h18v12H3z',
		stroke: 1.6,
	},
	{ kind: 'document', label: 'Nieuw document' },
	{ kind: 'whiteboard', label: 'Nieuw whiteboard' },
	{ href: '/apps/calendar/', app: 'calendar', label: 'Nieuwe afspraak' },
	{ href: '/apps/contacts/', label: 'Nieuw contact' },
]

function installState(state, apps) {
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) => {
				if (app === 'thematiq' && key === 'app-menu') {
					return state
				}
				if (app === 'core' && key === 'apps') {
					return apps
				}
				return fallback
			},
		},
	}
}

async function flush() {
	for (let i = 0; i < 20; i++) {
		await Promise.resolve()
	}
	await new Promise((resolve) => setTimeout(resolve, 0))
}

async function loadScript() {
	vi.resetModules()
	delete window.thematiqAppMenuOpening
	await import('../../js/app-menu.js?t=' + Math.random())
	await flush()
}

describe('the create menu names its own entries', () => {
	let requests

	beforeEach(() => {
		requests = []
		global.OC = { webroot: '', requestToken: 'token' }
		global.fetch = vi.fn((url) => {
			requests.push(url)
			return Promise.resolve({
				ok: true,
				status: 200,
				json: () =>
					Promise.resolve({
						ocs: {
							data: [
								{
									app: 'onlyoffice',
									label: 'New document',
									extension: '.docx',
									mimetypes: [DOCX],
								},
							],
						},
					}),
			})
		})
		delete window.thematiqAppMenuCreators
	})

	afterEach(() => {
		if (window.thematiqAppMenuObserver) {
			window.thematiqAppMenuObserver.disconnect()
			delete window.thematiqAppMenuObserver
		}
		delete window.thematiqAppMenuCreators
		delete window.thematiqCreateActions
		document.body.innerHTML = ''
		delete global.OCP
		delete global.OC
		delete global.fetch
		vi.restoreAllMocks()
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-the-kvk-menu-on-a-dossiq-page
	it('lists the written entries in order, leaving out what is missing here', async () => {
		document.body.innerHTML =
			'<div id="app-navigation-vue"><div class="app-navigation-new"><button type="button"> Nieuwe zaak </button></div></div>'
		installState(
			{
				labels: LABELS,
				order: [],
				settings: { showCreateButton: true },
				createItems: ITEMS,
			},
			[
				{ id: 'mail', href: '/apps/mail/' },
				{ id: 'dossiq', href: '/apps/dossiq/' },
			],
		)
		await loadScript()

		const entries = await window.thematiqCreateActions.list()
		// No whiteboard creator, calendar not in the navigation.
		expect(entries.map((entry) => entry.name)).toEqual([
			'Nieuwe zaak',
			'Nieuwe e-mail',
			'Nieuw document',
			'Nieuw contact',
		])
		expect(entries[0].icon).toBe('M12 5v14M5 12h14')
		expect(entries[0].stroke).toBe(1.6)
		expect(entries[3].stroke).toBeUndefined()
	})

	it("runs the open app's own create button", async () => {
		document.body.innerHTML =
			'<div id="app-navigation-vue"><div class="app-navigation-new"><button type="button">Nieuwe zaak</button></div></div>'
		const clicked = vi.fn()
		document
			.querySelector('.app-navigation-new button')
			.addEventListener('click', clicked)
		installState(
			{
				labels: LABELS,
				order: [],
				settings: { showCreateButton: true },
				createItems: [ITEMS[0]],
			},
			[],
		)
		await loadScript()

		const entries = await window.thematiqCreateActions.list()
		entries[0].run()
		expect(clicked).toHaveBeenCalledTimes(1)
	})

	it('takes the create action a page declares as its own, and follows it', async () => {
		document.body.innerHTML =
			'<div id="content"><a hidden data-page-create href="/index.php/apps/pipelinq/leads?action=create"> Nieuwe  lead </a></div>'
		const clicked = vi.fn((event) => event.preventDefault())
		document
			.querySelector('[data-page-create]')
			.addEventListener('click', clicked)
		installState(
			{
				labels: LABELS,
				order: [],
				settings: { showCreateButton: true },
				createItems: [ITEMS[0], ITEMS[5]],
			},
			[],
		)
		await loadScript()

		const entries = await window.thematiqCreateActions.list()
		expect(entries.map((entry) => entry.name)).toEqual([
			'Nieuwe lead',
			'Nieuw contact',
		])
		entries[0].run()
		expect(clicked).toHaveBeenCalledTimes(1)
	})

	it('leaves the own entry out on a page of an app without a create button, and asks Files nothing without a kind', async () => {
		installState(
			{
				labels: LABELS,
				order: [],
				settings: { showCreateButton: true },
				createItems: [ITEMS[0], ITEMS[5]],
			},
			[],
		)
		await loadScript()

		const entries = await window.thematiqCreateActions.list()
		expect(entries.map((entry) => entry.name)).toEqual(['Nieuw contact'])
		expect(requests).toEqual([])
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-nieuwe-lead-on-a-pipelinq-page
	it("leaves out a written entry with the open app's own name, so nothing is listed twice", async () => {
		document.body.innerHTML =
			'<div id="app-navigation-vue"><div class="app-navigation-new"><button type="button"> Nieuwe lead </button></div></div>'
		const clicked = vi.fn()
		document
			.querySelector('.app-navigation-new button')
			.addEventListener('click', clicked)
		const company = [
			ITEMS[0],
			{
				href: '/apps/pipelinq/',
				app: 'pipelinq',
				label: 'Nieuwe lead',
				path: 'M4 4h16l-6 8v6l-4 2v-8z',
				stroke: 1.6,
			},
			{ href: '/apps/planninq/', app: 'planninq', label: 'Nieuwe klus' },
		]
		installState(
			{
				labels: LABELS,
				order: [],
				settings: { showCreateButton: true },
				createItems: company,
			},
			[
				{ id: 'pipelinq', href: '/apps/pipelinq/' },
				{ id: 'planninq', href: '/apps/planninq/' },
			],
		)
		await loadScript()

		const entries = await window.thematiqCreateActions.list()
		expect(entries.map((entry) => entry.name)).toEqual([
			'Nieuwe lead',
			'Nieuwe klus',
		])
		// The one Nieuwe lead is the app's own action, not the page.
		expect(entries[0].icon).toBe('M12 5v14M5 12h14')
		entries[0].run()
		expect(clicked).toHaveBeenCalledTimes(1)
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-nieuwe-lead-on-a-page-without-an-own-button
	it('keeps a written entry on a page whose app has no create button of its own', async () => {
		installState(
			{
				labels: LABELS,
				order: [],
				settings: { showCreateButton: true },
				createItems: [
					ITEMS[0],
					{
						href: '/apps/pipelinq/',
						app: 'pipelinq',
						label: 'Nieuwe lead',
					},
				],
			},
			[{ id: 'pipelinq', href: '/apps/pipelinq/' }],
		)
		await loadScript()

		const entries = await window.thematiqCreateActions.list()
		expect(entries.map((entry) => entry.name)).toEqual(['Nieuwe lead'])
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-another-set-keeps-its-menu
	it('keeps the Files creators without written entries', async () => {
		installState(
			{
				labels: { ...LABELS, newDocument: 'Nieuw document' },
				order: [],
				settings: { showCreateButton: true },
			},
			[],
		)
		await loadScript()

		const entries = await window.thematiqCreateActions.list()
		expect(entries.map((entry) => entry.name)).toEqual(['Nieuw document'])
	})
})
