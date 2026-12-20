/**
 * @vitest-environment jsdom
 *
 * The header New menu shows the most-picked entries first and folds the rest
 * under More (thematiq-new-menu-1220): an app's create actions (Nextcloud 35
 * app-menu actions such as New lead, New customer ticket, New case) reach the
 * menu through the shared list, More opens with Enter or Arrow Right and
 * closes with Escape or Arrow Left.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-quick-add/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const BAR =
	'<header id="header"><div class="header-end">'
	+ '<div id="notifications"></div><nav id="user-menu"></nav>'
	+ '</div></header>'

const NAMES = [
	'New document',
	'New spreadsheet',
	'New presentation',
	'New whiteboard',
	'New diagram',
	'New text file',
	'New appointment',
	'New lead',
	'New customer ticket',
	'New case',
]

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

async function openMenu() {
	vi.resetModules()
	await import('../../js/header-create.js?t=' + Math.random())
	await flush()
	document.querySelector('.thematiq-quick-add__button').click()
	await flush()
	await flush()
}

function shown() {
	return Array.from(
		document.querySelectorAll('.thematiq-quick-add__menu > [role="menuitem"]'),
	).map((item) => item.textContent)
}

function folded() {
	return Array.from(
		document.querySelectorAll(
			'.thematiq-quick-add__more-group > [role="menuitem"]',
		),
	).map((item) => item.textContent)
}

function key(name) {
	document.activeElement.dispatchEvent(
		new window.KeyboardEvent('keydown', { key: name, bubbles: true }),
	)
}

describe('the New menu with More', () => {
	let ran

	beforeEach(() => {
		document.body.innerHTML = BAR
		window.localStorage.clear()
		global.t = (app, text) => text
		global.OCP = { InitialState: { loadState: (a, k, fallback) => fallback } }
		ran = []
		window.thematiqCreateActions = {
			button: true,
			title: 'Create',
			failed: 'Failed.',
			list: () =>
				Promise.resolve(
					NAMES.map((name) => ({
						name,
						icon: 'M0 0',
						run: () => ran.push(name),
					})),
				),
		}
	})

	afterEach(() => {
		document.body.innerHTML = ''
		delete global.OCP
		delete global.t
		delete window.thematiqCreateActions
	})

	it("shows six entries, then More holding the rest, including the apps' own create actions", async () => {
		await openMenu()

		expect(shown()).toEqual([...NAMES.slice(0, 6), 'More'])
		expect(folded()).toEqual(NAMES.slice(6))
		const more = document.querySelector('.thematiq-quick-add__more')
		const group = document.querySelector('.thematiq-quick-add__more-group')
		expect(more.getAttribute('aria-expanded')).toBe('false')
		expect(more.getAttribute('aria-controls')).toBe(group.id)
		expect(group.hidden).toBe(true)
	})

	it('opens More with Arrow Right, moves into it, and Escape folds it back onto More', async () => {
		await openMenu()
		const more = document.querySelector('.thematiq-quick-add__more')
		const group = document.querySelector('.thematiq-quick-add__more-group')
		more.focus()

		key('ArrowRight')
		expect(group.hidden).toBe(false)
		expect(more.getAttribute('aria-expanded')).toBe('true')
		expect(document.activeElement.textContent).toBe('New appointment')

		key('ArrowDown')
		expect(document.activeElement.textContent).toBe('New lead')

		key('Escape')
		expect(group.hidden).toBe(true)
		expect(document.activeElement).toBe(more)
		// The menu itself stays open; a second Escape closes it.
		expect(document.querySelector('.thematiq-quick-add__menu').hidden).toBe(
			false,
		)
		key('Escape')
		expect(document.querySelector('.thematiq-quick-add__menu').hidden).toBe(true)
	})

	it("opens More with Enter (the button's click) and skips folded entries while closed", async () => {
		await openMenu()
		const more = document.querySelector('.thematiq-quick-add__more')
		more.focus()
		key('ArrowDown')
		// Closed: from More the arrow wraps to the first entry, not into the fold.
		expect(document.activeElement.textContent).toBe('New document')

		more.focus()
		more.click()
		expect(
			document.querySelector('.thematiq-quick-add__more-group').hidden,
		).toBe(false)
		expect(document.activeElement.textContent).toBe('New appointment')
		key('ArrowLeft')
		expect(document.activeElement).toBe(more)
	})

	it('puts the entries this person picks most first', async () => {
		await openMenu()
		document.querySelector('.thematiq-quick-add__more').click()
		const ticket = Array.from(
			document.querySelectorAll(
				'.thematiq-quick-add__more-group > [role="menuitem"]',
			),
		).find((item) => item.textContent === 'New customer ticket')
		ticket.click()
		expect(ran).toEqual(['New customer ticket'])

		document.body.innerHTML = BAR
		await openMenu()
		expect(shown()[0]).toBe('New customer ticket')
		expect(shown().slice(1, 6)).toEqual(NAMES.slice(0, 5))
	})

	it('draws no More with six entries or fewer', async () => {
		const list = window.thematiqCreateActions.list
		window.thematiqCreateActions.list = () =>
			list().then((entries) => entries.slice(0, 6))
		await openMenu()
		expect(shown()).toEqual(NAMES.slice(0, 6))
		expect(document.querySelector('.thematiq-quick-add__more')).toBeNull()
	})
})
