/**
 * @vitest-environment jsdom
 *
 * The Last change card of the house style per group panel
 * (js/admin-groups-panel.js) reads the log itself, so it names the latest
 * group theme change when Groups and apps is opened directly (#2560).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const PAGE = `
	<section id="thematiq-page-header">
		<h1 class="thematiq-page-header__title"></h1>
		<div id="thematiq-lead-line"></div>
		<div class="thematiq-tab-actions" id="thematiq-tab-actions"></div>
		<nav class="thematiq-page-header__crumbs"></nav>
		<p class="thematiq-page-header__intro"></p>
	</section>
	<div id="nldesign-settings">
		<section class="thematiq-panel" data-thematiq-panel="groups" hidden>
			<p class="thematiq-groups-panel__last-change">No group theme has changed yet.</p>
		</section>
	</div>
`

const card = () =>
	document.querySelector('.thematiq-groups-panel__last-change').textContent

describe('Last change of the groups panel', () => {
	let added = []
	let entries = []

	beforeEach(async () => {
		vi.useFakeTimers()
		window.t = (app, text, vars) =>
			Object.keys(vars || {}).reduce(
				(acc, key) => acc.replace('{' + key + '}', vars[key]),
				text,
			)
		window.scrollTo = vi.fn()
		window.OC = {
			generateUrl: (path) => '/index.php' + path,
			requestToken: 'token',
		}
		window.fetch = vi.fn(() =>
			Promise.resolve({ ok: true, json: () => Promise.resolve({ entries }) }),
		)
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
	})

	afterEach(() => {
		vi.useRealTimers()
		vi.restoreAllMocks()
		added.forEach(([target, type, listener]) =>
			target.removeEventListener(type, listener),
		)
		added = []
		entries = []
		document.body.innerHTML = ''
		delete window.ThematiqPanels
		delete window.OC
		delete window.fetch
		delete document.documentElement.dataset.thematiqOpenPanel
	})

	const openGroups = () => {
		window.history.replaceState(null, '', '#groups')
		window.dispatchEvent(new HashChangeEvent('hashchange'))
	}

	it('reads the log when the panel opens, without the Changes tab', async () => {
		entries = [
			{ action: 'toggle_changed', ts: '2026-10-04T08:00:00Z', actor: 'admin' },
			{
				action: 'group_theming_changed',
				ts: '2026-10-03T10:42:00Z',
				actor: 'admin',
				changed: ['auditors'],
			},
		]
		openGroups()
		expect(card()).toBe('No group theme has changed yet.')
		await vi.runAllTimersAsync()
		expect(window.fetch).toHaveBeenCalledTimes(1)
		expect(window.fetch).toHaveBeenCalledWith(
			'/index.php/apps/thematiq/settings/audit?limit=200',
			{ headers: { requesttoken: 'token' } },
		)
		expect(card()).toContain('Group themes changed by admin.')
		expect(card()).toContain('2026')
	})

	it('keeps the empty line when the log has no group change', async () => {
		entries = [
			{
				action: 'token_set_changed',
				ts: '2026-10-04T08:00:00Z',
				actor: 'admin',
			},
		]
		openGroups()
		await vi.runAllTimersAsync()
		expect(card()).toBe('No group theme has changed yet.')
	})

	it('reads it again after a save, not after a plain redraw', async () => {
		openGroups()
		await vi.runAllTimersAsync()
		entries = [{ action: 'group_theming_changed', ts: 'bad', actor: 'joke' }]
		document.dispatchEvent(
			new CustomEvent('thematiq:group-theming', { detail: { rows: [{}] } }),
		)
		await vi.runAllTimersAsync()
		expect(window.fetch).toHaveBeenCalledTimes(1)
		document.dispatchEvent(new CustomEvent('thematiq:group-theming-saved'))
		await vi.runAllTimersAsync()
		expect(window.fetch).toHaveBeenCalledTimes(2)
		expect(card()).toBe('Group themes changed by joke.')
	})

	it('ignores a response that arrives after a newer one', async () => {
		const answers = []
		window.fetch = vi.fn(
			() =>
				new Promise((resolve) => {
					answers.push((list) =>
						resolve({
							ok: true,
							json: () => Promise.resolve({ entries: list }),
						}),
					)
				}),
		)
		openGroups()
		document.dispatchEvent(new CustomEvent('thematiq:group-theming-saved'))
		answers[1]([{ action: 'group_theming_changed', ts: 'bad', actor: 'new' }])
		await vi.runAllTimersAsync()
		answers[0]([{ action: 'group_theming_changed', ts: 'bad', actor: 'old' }])
		await vi.runAllTimersAsync()
		expect(card()).toBe('Group themes changed by new.')
	})

	it('leaves the card as it was when the log answers with an error', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {})
		entries = [{ action: 'group_theming_changed', ts: 'bad', actor: 'admin' }]
		openGroups()
		await vi.runAllTimersAsync()
		expect(card()).toBe('Group themes changed by admin.')
		window.fetch = vi.fn(() =>
			Promise.resolve({
				ok: false,
				status: 500,
				json: () =>
					Promise.resolve({
						entries: [
							{
								action: 'group_theming_changed',
								ts: 'bad',
								actor: 'x',
							},
						],
					}),
			}),
		)
		document.dispatchEvent(new CustomEvent('thematiq:group-theming-saved'))
		await vi.runAllTimersAsync()
		expect(card()).toBe('Group themes changed by admin.')
		expect(error).toHaveBeenCalledWith(
			'Error loading the last group theme change:',
			new Error('HTTP 500'),
		)
	})
})
