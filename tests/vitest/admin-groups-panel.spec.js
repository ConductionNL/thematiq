/**
 * @vitest-environment jsdom
 *
 * The house style per group panel (js/admin-groups-panel.js, the TqGroups
 * board): the counts from the rows admin.js draws, the default token set, the
 * Last change card and the header's Add connection.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const PAGE = `
	<section id="thematiq-page-header">
		<h1 class="thematiq-page-header__title">Themes and appearance</h1>
		<div id="thematiq-lead-line"></div>
		<div class="thematiq-tab-actions" id="thematiq-tab-actions"></div>
		<nav class="thematiq-page-header__crumbs"></nav>
		<p class="thematiq-page-header__intro"></p>
	</section>
	<div id="nldesign-settings">
		<select id="nldesign-token-set-select"><option value="a">Other</option><option value="z" selected> Zuiddrecht </option></select>
		<section class="thematiq-panel" data-thematiq-panel="groups" hidden>
			<span class="thematiq-groups-panel__delegated"></span>
			<strong class="thematiq-groups-panel__default"></strong>
			<strong class="thematiq-groups-panel__linked"></strong>
			<strong class="thematiq-groups-panel__delegated-count"></strong>
			<button type="button" id="nldesign-group-theming-add"></button>
			<input type="checkbox" data-field="delegated">
			<p class="thematiq-groups-panel__last-change">No group theme has changed yet.</p>
		</section>
	</div>
`

function send(rows) {
	document.dispatchEvent(
		new CustomEvent('thematiq:group-theming', { detail: { rows } }),
	)
}

describe('House style per group panel', () => {
	let added = []

	beforeEach(async () => {
		window.t = (app, text, vars) =>
			Object.keys(vars || {}).reduce(
				(acc, key) => acc.replace('{' + key + '}', vars[key]),
				text,
			)
		window.scrollTo = vi.fn()
		document.body.innerHTML = PAGE
		window.history.replaceState(null, '', window.location.pathname)
		for (const target of [window, document]) {
			const original = target.addEventListener.bind(target)
			vi.spyOn(target, 'addEventListener').mockImplementation(
				(type, listener, options) => {
					added.push([target, type, listener])
					original(type, listener, options)
				},
			)
		}
		vi.resetModules()
		await import('../../js/admin-panels.js?t=' + Math.random())
		await import('../../js/admin-groups-panel.js?t=' + Math.random())
		window.history.replaceState(null, '', '#groups')
		window.dispatchEvent(new HashChangeEvent('hashchange'))
	})

	afterEach(() => {
		vi.restoreAllMocks()
		added.forEach(([target, type, listener]) =>
			target.removeEventListener(type, listener),
		)
		added = []
		document.body.innerHTML = ''
		delete window.ThematiqPanels
		delete document.documentElement.dataset.thematiqOpenPanel
	})

	const text = (selector) => document.querySelector(selector).textContent

	it('opens with the title, the short crumb and the default token set', () => {
		expect(text('.thematiq-page-header__title')).toBe('Groups and apps')
		expect(text('[aria-current="page"]')).toBe('Groups and apps')
		expect(text('.thematiq-groups-panel__default')).toBe('Zuiddrecht')
	})

	it('counts the linked and the delegated groups', () => {
		const rows = [
			{ delegated: true },
			{ delegated: false },
			{ delegated: true },
			{},
		]
		send(rows)
		expect(text('#thematiq-lead-line')).toBe(
			'4 groups linked, 2 with delegated choice',
		)
		expect(text('.thematiq-groups-panel__delegated')).toBe(
			'2 of 4 groups choose themselves',
		)
		expect(text('.thematiq-groups-panel__linked')).toBe('4')
		rows[1].delegated = true
		document
			.querySelector('[data-field="delegated"]')
			.dispatchEvent(new Event('change', { bubbles: true }))
		expect(text('.thematiq-groups-panel__delegated-count')).toBe('3')
	})

	it('adds a row from the header button', () => {
		const clicked = vi.fn()
		document
			.getElementById('nldesign-group-theming-add')
			.addEventListener('click', clicked)
		const button = document.querySelector('#thematiq-tab-actions button')
		expect(button.textContent).toBe('Add connection')
		button.click()
		expect(clicked).toHaveBeenCalled()
	})

	const audit = (entries) =>
		document.dispatchEvent(
			new CustomEvent('thematiq:audit-rendered', { detail: { entries } }),
		)

	// @spec openspec/specs/per-group-theming/spec.md#scenario-an-administrator-sees-the-latest-sub-admin-choice
	it('names the latest sub-admin choice in Last change', () => {
		audit([
			{ action: 'toggle_changed', ts: '2026-10-04T08:00:00Z', actor: 'admin' },
			{
				action: 'token_set_changed',
				ts: '2026-10-03T10:42:00Z',
				actor: 'joke',
				delegated: true,
				group: 'Team Wilgenboom',
				old: 'a',
				new: 'z',
			},
			{
				action: 'group_theming_changed',
				ts: '2026-10-01T09:00:00Z',
				actor: 'admin',
			},
		])
		const line = text('.thematiq-groups-panel__last-change')
		expect(line).toContain(
			'Group theme changed by sub-admin joke: Team Wilgenboom from Other to Zuiddrecht.',
		)
		expect(line).toContain('2026')
	})

	it('puts Open log beside the Last change line, linking to the log panel', () => {
		const template = readFileSync(
			resolve(__dirname, '../../templates/settings/admin.php'),
			'utf8',
		)
		const start = template.indexOf(
			'aria-labelledby="thematiq-groups-last-change-title"',
		)
		expect(start).toBeGreaterThan(-1)
		const card = template.slice(start, template.indexOf('</section>', start))

		expect(card).toContain('thematiq-groups-panel__last-change')
		expect(card).toMatch(
			/<a href="#log"[^>]*>\s*<\?php p\(\$l->t\('Open log'\)\); \?>\s*<\/a>/,
		)
	})

	it('names an administrator save of the mapping, and keeps the empty line without one', () => {
		audit([
			{
				action: 'token_set_changed',
				ts: '2026-10-04T08:00:00Z',
				actor: 'admin',
			},
		])
		expect(text('.thematiq-groups-panel__last-change')).toBe(
			'No group theme has changed yet.',
		)
		audit([{ action: 'group_theming_changed', ts: 'bad', actor: 'admin' }])
		expect(text('.thematiq-groups-panel__last-change')).toBe(
			'Group themes changed by admin.',
		)
	})
})
