/**
 * @vitest-environment jsdom
 *
 * The header New menu draws a line between the groups of the shared create
 * list (create-menu-one-entry-per-kind 2.1, REQ-TQQA-023): files, then the
 * appointment, then the rest. A divider is no menu item, so the arrow keys
 * skip it, and the first entry of a list or of More gets none.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-quick-add/spec.md#requirement-the-new-menu-draws-a-line-between-groups-req-tqqa-023
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

const BAR =
	'<header id="header"><div class="header-end">'
	+ '<div id="notifications"></div><nav id="user-menu"></nav>'
	+ '</div></header>'

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

async function openMenu(entries) {
	window.thematiqCreateActions = {
		button: true,
		title: 'Create',
		failed: 'Failed.',
		list: () =>
			Promise.resolve(
				entries.map(([name, group]) => ({
					name,
					group,
					icon: 'M0 0',
					run: () => {},
				})),
			),
	}
	vi.resetModules()
	await import('../../js/header-create.js?t=' + Math.random())
	await flush()
	document.querySelector('.thematiq-quick-add__button').click()
	await flush()
	await flush()
}

/**
 * The direct children of a list, a divider written as "|".
 *
 * @param {Element} list The menu or the More group.
 * @return {Array<string>} Names and dividers in order.
 */
function read(list) {
	return Array.from(list.children)
		.filter((child) => child.matches('[role="menuitem"], [role="separator"]'))
		.map((child) =>
			child.getAttribute('role') === 'separator' ? '|' : child.textContent,
		)
}

describe('the New menu groups', () => {
	beforeEach(() => {
		document.body.innerHTML = BAR
		window.localStorage.clear()
		global.t = (app, text) => text
		global.OCP = { InitialState: { loadState: (a, k, fallback) => fallback } }
	})

	// @spec openspec/specs/workplace-quick-add/spec.md#scenario-a-line-between-the-files-and-the-appointment
	it('draws a line where the group changes, and none at the top of a list', async () => {
		await openMenu([
			['New document', 'files'],
			['New spreadsheet', 'files'],
			['New appointment', 'schedule'],
			['New lead', 'other'],
		])

		const menu = document.querySelector('.thematiq-quick-add__menu')
		expect(read(menu)).toEqual([
			'New document',
			'New spreadsheet',
			'|',
			'New appointment',
			'|',
			'New lead',
		])
		const divider = menu.querySelector('[role="separator"]')
		expect(divider.classList.contains('thematiq-quick-add__divider')).toBe(true)
		expect(menu.querySelectorAll('[role="menuitem"]')).toHaveLength(4)
	})

	it('draws no line at the top of More, nor for entries without a group', async () => {
		// Six files fill the menu; the seventh entry (an 'other') opens More.
		await openMenu(
			Array.from({ length: 9 }, (_, i) => [
				'Entry ' + i,
				i < 6 ? 'files' : 'other',
			]),
		)
		const more = document.querySelector('.thematiq-quick-add__more-group')
		expect(read(more)).toEqual(['Entry 6', 'Entry 7', 'Entry 8'])
		expect(document.querySelectorAll('[role="separator"]')).toHaveLength(0)

		document.body.innerHTML = BAR
		await openMenu([
			['New document', 'files'],
			['Plain', undefined],
			['New lead', 'other'],
		])
		expect(document.querySelectorAll('[role="separator"]')).toHaveLength(0)
	})
})
