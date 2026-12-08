/**
 * @vitest-environment jsdom
 *
 * The counts of the Theming panels go through Nextcloud's plural `n()`, so one
 * own set or one linked group reads in the singular (#2546), and the Own sets
 * total follows a set made or deleted without a reload.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const HEADER = `
	<section id="thematiq-page-header">
		<h1 class="thematiq-page-header__title"></h1>
		<div id="thematiq-lead-line"></div>
		<div class="thematiq-tab-actions" id="thematiq-tab-actions"></div>
		<nav class="thematiq-page-header__crumbs"></nav>
		<p class="thematiq-page-header__intro"></p>
	</section>
`

const fill = (text, vars) =>
	Object.keys(vars || {}).reduce(
		(acc, key) => acc.replace('{' + key + '}', vars[key]),
		text,
	)

let added = []

/**
 * Load the panels and one panel script on a page, with `t()` and `n()` as
 * Nextcloud gives them.
 *
 * @param {string} page The page body.
 * @param {string} script The panel script.
 * @param {string} hash The panel to open.
 */
async function open(page, script, hash) {
	window.t = (app, text, vars) => fill(text, vars)
	window.n = vi.fn((app, one, more, count, vars) =>
		fill(count === 1 ? one : more, vars).replace('%n', count),
	)
	window.scrollTo = vi.fn()
	document.body.innerHTML = page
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
	await import('../../js/' + script + '?t=' + Math.random())
	window.history.replaceState(null, '', '#' + hash)
	window.dispatchEvent(new HashChangeEvent('hashchange'))
}

const send = (type, detail) =>
	document.dispatchEvent(new CustomEvent(type, { detail }))
const lead = () => document.querySelector('#thematiq-lead-line').textContent

afterEach(() => {
	vi.restoreAllMocks()
	added.forEach(([target, type, listener]) =>
		target.removeEventListener(type, listener),
	)
	added = []
	document.body.innerHTML = ''
	delete window.ThematiqPanels
	delete window.n
	delete document.documentElement.dataset.thematiqOpenPanel
})

describe('Own sets count', () => {
	beforeEach(() =>
		open(
			HEADER
				+ `<div id="nldesign-settings">
				<select id="nldesign-token-set-select">
					<option value="nextcloud">Nextcloud</option>
					<option value="zuiddrecht">Zuiddrecht</option>
					<option value="custom-a">Elections</option>
				</select>
				<section class="thematiq-panel" data-thematiq-panel="own-sets" hidden>
					<span class="thematiq-own-sets-panel__count"></span>
				</section>
			</div>`,
			'admin-own-sets-panel.js',
			'own-sets',
		),
	)

	it('uses the singular for one own set, through n()', () => {
		send('thematiq:custom-sets', { sets: [{ id: 'custom-a' }] })
		expect(lead()).toBe('1 own set, 3 token sets in total')
		expect(window.n).toHaveBeenCalledWith(
			'thematiq',
			'%n own set, {total} token sets in total',
			'%n own sets, {total} token sets in total',
			1,
			{ total: 3 },
			{ escape: false },
		)
	})

	it('counts a set just made or deleted before the picker is redrawn', () => {
		send('thematiq:custom-sets', { sets: [{ id: 'custom-a' }] })
		send('thematiq:custom-sets', {
			sets: [{ id: 'custom-a' }, { id: 'custom-b' }],
		})
		expect(lead()).toBe('2 own sets, 4 token sets in total')
		send('thematiq:custom-sets', { sets: [] })
		expect(lead()).toBe('0 own sets, 2 token sets in total')
	})
})

describe('Groups linked count', () => {
	beforeEach(() =>
		open(
			HEADER
				+ `<div id="nldesign-settings">
				<section class="thematiq-panel" data-thematiq-panel="groups" hidden></section>
			</div>`,
			'admin-groups-panel.js',
			'groups',
		),
	)

	it('uses the singular for one linked group', () => {
		send('thematiq:group-theming', { rows: [{ delegated: false }] })
		expect(lead()).toBe('1 group linked, 0 with delegated choice')
		send('thematiq:group-theming', { rows: [{}, { delegated: true }] })
		expect(lead()).toBe('2 groups linked, 1 with delegated choice')
	})

	it('falls back to the English forms without n()', () => {
		delete window.n
		send('thematiq:group-theming', { rows: [{}] })
		expect(lead()).toBe('1 group linked, 0 with delegated choice')
	})
})

describe('Token sets table count', () => {
	async function load(list) {
		window.n = vi.fn((app, one, more, count, vars) =>
			fill(count === 1 ? one : more, vars).replace('%n', count),
		)
		window.t = (app, text, vars) => fill(text, vars)
		window.OC = { generateUrl: (path) => '/index.php' + path }
		window.OCP = {
			InitialState: {
				loadState: (app, key) => (key === 'tokenSets' ? list : 'a'),
			},
		}
		document.body.innerHTML = `
			<select id="nldesign-token-set-select"><option value="a">A</option></select>
			<section id="thematiq-token-sets">
				<span class="thematiq-token-sets__count"></span>
				<input class="thematiq-token-sets__search">
				<button class="thematiq-token-sets__own"></button>
				<table><thead><tr><th data-column="name"><button>Name</button></th></tr></thead><tbody></tbody></table>
				<span class="thematiq-token-sets__shown"></span>
				<button class="thematiq-token-sets__more">Show more</button>
			</section>`
		vi.resetModules()
		await import('../../js/admin-token-sets-table.js?t=' + Math.random())
		return document.querySelector('.thematiq-token-sets__count').textContent
	}

	it('uses the singular for one own set and the plural otherwise', async () => {
		const shipped = { id: 'a', name: 'A', design_system: 'nldesign' }
		const own = (id) => ({ id, name: id, design_system: 'nldesign' })
		expect(await load([shipped, own('custom-x')])).toMatch(
			/^2 of 2 token sets, of which 1 own set\. /,
		)
		expect(await load([shipped, own('custom-x'), own('custom-y')])).toMatch(
			/^3 of 3 token sets, of which 2 own sets\. /,
		)
	})
})
