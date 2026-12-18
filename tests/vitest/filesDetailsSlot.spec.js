/**
 * @vitest-environment jsdom
 *
 * The Files details slot: js/files-details-slot.js draws the token set's
 * chip next to the file name and its note at the end of the named tab.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/files-details-slot/specs/files-details-slot/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

function installState(state) {
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) =>
				app === 'thematiq'
				&& key === 'files-details-slot'
				&& state !== undefined
					? state
					: fallback,
		},
	}
}

async function loadScript() {
	vi.resetModules()
	await import('../../js/files-details-slot.js?t=' + Math.random())
	await tick()
}

function tick() {
	return new Promise((resolve) => setTimeout(resolve, 5))
}

function sidebar(fileName) {
	return (
		'<aside id="app-sidebar-vue" class="app-sidebar">'
		+ '<header class="app-sidebar-header"><div class="app-sidebar-header__mainname-container">'
		+ '<h2 class="app-sidebar-header__mainname" title="'
		+ fileName
		+ '">'
		+ fileName
		+ '</h2>'
		+ '</div></header>'
		+ '<div class="app-sidebar-tabs__content">'
		+ '<section id="tab-sharing" role="tabpanel"><p>Delen</p></section>'
		+ '</div></aside>'
	)
}

const COMPONENTS = [
	{
		type: 'note',
		tab: 'sharing',
		title: 'EU-dataresidentie',
		text: 'Dit bestand staat op servers in Nederland, onder EU-recht.',
		linkLabel: 'Hoe je gegevens beschermd worden',
		linkUrl: 'https://example.org/',
	},
	{ type: 'chip', label: 'EU Docs', extensions: ['docx', 'odt'], tone: 'primary' },
	{ type: 'chip', label: 'EU Spreadsheet', extensions: ['xlsx'], tone: 'primary' },
]

describe('the Files details slot', () => {
	afterEach(() => {
		if (window.thematiqFilesDetailsSlotObserver) {
			window.thematiqFilesDetailsSlotObserver.disconnect()
			delete window.thematiqFilesDetailsSlotObserver
		}
		document.body.innerHTML = ''
		delete global.OCP
	})

	it('puts the chip for the file extension next to the name', async () => {
		document.body.innerHTML = sidebar('Migratieplan Lindt.docx')
		installState(COMPONENTS)
		await loadScript()

		const chips = document.querySelectorAll('.thematiq-files-slot-chip')
		expect(chips).toHaveLength(1)
		expect(chips[0].textContent).toBe('EU Docs')
		expect(
			chips[0].classList.contains('thematiq-files-slot-chip--primary'),
		).toBe(true)
		expect(
			chips[0].previousElementSibling.classList.contains(
				'app-sidebar-header__mainname',
			),
		).toBe(true)
	})

	it('draws the note once, at the end of the named tab, as plain text', async () => {
		document.body.innerHTML = sidebar('Plan.docx')
		installState([{ ...COMPONENTS[0], text: '<img src=x onerror=alert(1)>' }])
		await loadScript()
		await tick()

		const notes = document.querySelectorAll(
			'#tab-sharing .thematiq-files-slot-note',
		)
		expect(notes).toHaveLength(1)
		expect(notes[0].getAttribute('role')).toBe('note')
		expect(document.querySelector('#tab-sharing').lastElementChild).toBe(
			notes[0],
		)
		expect(notes[0].querySelector('img')).toBeNull()
		expect(
			notes[0].querySelector('.thematiq-files-slot-note__text').textContent,
		).toBe('<img src=x onerror=alert(1)>')
		const link = notes[0].querySelector('a')
		expect(link.getAttribute('href')).toBe('https://example.org/')
		expect(link.rel).toBe('noopener noreferrer')
	})

	it('follows the sidebar to another file and drops a chip that no longer applies', async () => {
		document.body.innerHTML = sidebar('Plan.docx')
		installState(COMPONENTS)
		await loadScript()
		expect(document.querySelector('.thematiq-files-slot-chip').textContent).toBe(
			'EU Docs',
		)

		const name = document.querySelector('.app-sidebar-header__mainname')
		name.setAttribute('title', 'Begroting.xlsx')
		name.textContent = 'Begroting.xlsx'
		await tick()
		expect(document.querySelector('.thematiq-files-slot-chip').textContent).toBe(
			'EU Spreadsheet',
		)

		name.setAttribute('title', 'Logo.png')
		name.textContent = 'Logo.png'
		await tick()
		expect(document.querySelector('.thematiq-files-slot-chip')).toBeNull()
	})

	it('draws a note when its tab opens later', async () => {
		document.body.innerHTML = sidebar('Plan.docx').replace(
			'<section id="tab-sharing" role="tabpanel"><p>Delen</p></section>',
			'',
		)
		installState(COMPONENTS)
		await loadScript()
		expect(document.querySelector('.thematiq-files-slot-note')).toBeNull()

		const section = document.createElement('section')
		section.id = 'tab-sharing'
		document.querySelector('.app-sidebar-tabs__content').appendChild(section)
		await tick()
		expect(
			document.querySelectorAll('#tab-sharing .thematiq-files-slot-note'),
		).toHaveLength(1)
	})

	it('does nothing without components', async () => {
		document.body.innerHTML = sidebar('Plan.docx')
		installState([])
		await loadScript()

		expect(document.querySelector('.thematiq-files-slot-chip')).toBeNull()
		expect(document.querySelector('.thematiq-files-slot-note')).toBeNull()
		expect(window.thematiqFilesDetailsSlotObserver).toBeUndefined()
	})
})

describe('the Office EU set lists its Files details components', () => {
	it('draws the footer line once, right after the file list, as plain text', async () => {
		document.body.innerHTML =
			'<div id="app-content-vue"><div class="files-list"></div></div>'
		installState([{ type: 'footer', text: '<b>Opgeslagen in de EU</b>' }])
		await loadScript()
		await tick()

		const lines = document.querySelectorAll('.thematiq-files-slot-footer')
		expect(lines).toHaveLength(1)
		expect(
			lines[0].previousElementSibling.classList.contains('files-list'),
		).toBe(true)
		expect(lines[0].querySelector('b')).toBeNull()
		expect(lines[0].textContent).toBe('<b>Opgeslagen in de EU</b>')
	})

	it('puts the footer line back when Files redraws the list', async () => {
		document.body.innerHTML =
			'<div id="app-content-vue"><div class="files-list"></div></div>'
		installState([{ type: 'footer', text: 'Opgeslagen in de EU' }])
		await loadScript()
		document.querySelector('#app-content-vue').innerHTML =
			'<div class="files-list"></div>'
		await tick()

		const lines = document.querySelectorAll('.thematiq-files-slot-footer')
		expect(lines).toHaveLength(1)
		expect(
			lines[0].previousElementSibling.classList.contains('files-list'),
		).toBe(true)
	})

	it('draws no footer line where there is no file list', async () => {
		document.body.innerHTML = sidebar('Plan.docx')
		installState([{ type: 'footer', text: 'Opgeslagen in de EU' }])
		await loadScript()

		expect(document.querySelector('.thematiq-files-slot-footer')).toBeNull()
	})

	const sets = JSON.parse(
		fs.readFileSync(path.resolve(__dirname, '../../token-sets.json'), 'utf8'),
	)
	const officeeu = sets.find((set) => set.id === 'officeeu')

	it('has the data residency note under Sharing, in Dutch and English', () => {
		const note = officeeu.files_details.components.find((c) => c.type === 'note')
		expect(note.tab).toBe('sharing')
		expect(note.title.nl).toBe('EU-dataresidentie')
		expect(note.text.en.length).toBeGreaterThan(0)
	})

	it('has a product chip for documents, spreadsheets and presentations', () => {
		const chips = officeeu.files_details.components.filter(
			(c) => c.type === 'chip',
		)
		expect(chips.map((c) => c.label)).toEqual([
			'EU Docs',
			'EU Spreadsheet',
			'EU Presentation',
		])
		expect(chips[0].extensions).toContain('docx')
	})

	it('has the EU footer line under the file list, in Dutch and English', () => {
		const footer = officeeu.files_details.components.find(
			(c) => c.type === 'footer',
		)
		expect(footer.text.nl).toBe(
			'Opgeslagen in de EU, versleuteld onderweg en in rust',
		)
		expect(footer.text.en).toBe(
			'Stored in the EU, encrypted in transit and at rest',
		)
	})

	it('is the only set that lists any, so the slot stays a no-op elsewhere', () => {
		expect(sets.filter((set) => set.files_details).map((set) => set.id)).toEqual(
			['officeeu'],
		)
	})
})
