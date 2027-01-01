/**
 * @vitest-environment jsdom
 *
 * The shared create list (the top bar's "+ Nieuw" and the Create row's More)
 * lists one entry per kind, each with its kind's icon and the label in the
 * person's language, files first, then the appointment, then the rest. Built
 * from the menu cloud.conduction.nl showed: 16 entries with whiteboard three
 * times, diagram twice and most entries without an icon.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-quick-add/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const DOCX =
	'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const PPTX =
	'application/vnd.openxmlformats-officedocument.presentationml.presentation'
const MORE_ICON_START = 'M16,12A2,2 0 0,1 18,10'

// Text first and eurooffice after another office app: the order must not decide.
const CREATORS = [
	{
		app: 'text',
		label: 'New text file',
		extension: '.md',
		mimetypes: ['text/markdown'],
		actionLabel: 'Create new text file',
	},
	{
		app: 'richdocuments',
		label: 'Documents',
		extension: '.docx',
		mimetypes: [DOCX],
	},
	{
		app: 'eurooffice',
		label: 'New document',
		extension: '.docx',
		mimetypes: [DOCX],
	},
	{
		app: 'eurooffice',
		label: 'New spreadsheet',
		extension: '.xlsx',
		mimetypes: [XLSX],
	},
	{
		app: 'eurooffice',
		label: 'New presentation',
		extension: '.pptx',
		mimetypes: [PPTX],
	},
	{
		app: 'whiteboard',
		label: 'New whiteboard',
		extension: '.whiteboard',
		mimetypes: ['application/vnd.excalidraw+json'],
	},
	{
		app: 'drawio',
		label: 'New Diagram',
		extension: '.drawio',
		mimetypes: ['application/x-drawio'],
	},
	{
		app: 'drawio',
		label: 'New Whiteboard',
		extension: '.dwb',
		mimetypes: ['application/x-drawio-wb'],
	},
]

const ACTIONS = [
	{ id: 'calendar-event', name: 'Event' },
	{ id: 'text-new', name: 'Text document' },
	{ id: 'wb', name: 'New whiteboard' },
	{ id: 'pres', name: 'Presentations' },
	{ id: 'sheets', name: 'Spreadsheets' },
	{ id: 'docs', name: 'Documents' },
	{ id: 'wb2', name: 'New Whiteboard' },
	{ id: 'dia', name: 'New Diagram' },
	{ id: 'talk', name: 'New conversation' },
]

const LABELS = {
	create: 'Nieuw',
	newDocument: 'Nieuw document',
	newSpreadsheet: 'Nieuwe spreadsheet',
	newPresentation: 'Nieuwe presentatie',
	newWhiteboard: 'Nieuw whiteboard',
	newDiagram: 'Nieuw diagram',
	newTextFile: 'Nieuw tekstbestand',
	newEvent: 'Nieuwe afspraak',
	more: 'Meer',
	createFailed: 'Het bestand kon niet worden gemaakt.',
}

function install() {
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) => {
				if (app === 'thematiq' && key === 'app-menu') {
					return {
						labels: LABELS,
						order: [],
						settings: { showCreateRow: false, showCreateButton: true },
					}
				}
				if (app === 'core' && key === 'navigationActions') {
					return ACTIONS
				}
				return fallback
			},
		},
	}
}

async function load() {
	vi.resetModules()
	delete window.thematiqAppMenuOpening
	await import('../../js/app-menu.js?t=' + Math.random())
	for (let i = 0; i < 20; i++) {
		await Promise.resolve()
	}
	await new Promise((resolve) => setTimeout(resolve, 0))
}

describe('the shared create list', () => {
	let requests

	beforeEach(() => {
		requests = []
		global.OC = { webroot: '', requestToken: 'token', generateUrl: (url) => url }
		global.fetch = vi.fn((url, options = {}) => {
			requests.push({ url, options })
			const body =
				url.indexOf('/templates/create') !== -1
					? { ocs: { data: { fileid: 42 } } }
					: { ocs: { data: CREATORS } }
			return Promise.resolve({
				ok: true,
				status: 200,
				json: () => Promise.resolve(body),
			})
		})
		document.body.innerHTML =
			'<button class="app-menu__waffle" aria-expanded="true"></button>'
			+ '<div class="app-menu__popover-base"><div class="app-menu__popover"><div class="app-menu__grid">'
			+ '<a class="app-item" role="menuitem" href="/index.php/apps/files/"><span class="app-item__circle"></span><span class="app-item__label">files</span></a>'
			+ '</div></div></div>'
		delete window.thematiqAppMenuCreators
		install()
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

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-the-appointment-after-the-files
	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-three-whiteboard-apps-make-one-entry
	it("lists each kind once, in the person's language, files first", async () => {
		await load()
		const entries = await window.thematiqCreateActions.list()
		expect(entries.map((entry) => entry.name)).toEqual([
			'Nieuw document',
			'Nieuwe spreadsheet',
			'Nieuwe presentatie',
			'Nieuw whiteboard',
			'Nieuw diagram',
			'Nieuw tekstbestand',
			'Nieuwe afspraak',
			'New conversation',
		])
		expect(entries.map((entry) => entry.group)).toEqual([
			'files',
			'files',
			'files',
			'files',
			'files',
			'files',
			'schedule',
			'other',
		])
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-no-more-icon
	it('gives every entry an icon and none the generic "..." icon', async () => {
		await load()
		const entries = await window.thematiqCreateActions.list()
		entries.forEach((entry) => {
			expect(typeof entry.icon).toBe('string')
			expect(entry.icon.length).toBeGreaterThan(10)
			expect(entry.icon.startsWith(MORE_ICON_START)).toBe(false)
		})
		const icons = entries.slice(0, 7).map((entry) => entry.icon)
		expect(new Set(icons).size).toBe(7)
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-eurooffice-creates-the-document
	it('creates an office document with eurooffice when it is installed', async () => {
		await load()
		const entries = await window.thematiqCreateActions.list()
		await entries[0].run(() => {})
		const create = requests.filter(
			(request) => request.url.indexOf('/templates/create') !== -1,
		)
		expect(create.length).toBe(1)
		expect(String(create[0].options.body)).toContain('.docx')
		expect(String(create[0].options.body)).toContain('New document')
	})
})
