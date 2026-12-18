/**
 * @vitest-environment jsdom
 *
 * The Used column of Your own token sets (js/admin-own-sets-panel.js): where
 * a set is used (active, groups, scheduled switches), and "Not used" for a set
 * with none of them instead of an empty cell (#2548).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */

import {
	afterAll,
	afterEach,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from 'vitest'

const PAGE = `
	<section id="thematiq-page-header">
		<h1 class="thematiq-page-header__title"></h1>
		<div id="thematiq-lead-line"></div>
		<div class="thematiq-tab-actions" id="thematiq-tab-actions"></div>
		<nav class="thematiq-page-header__crumbs"></nav>
		<p class="thematiq-page-header__intro"></p>
	</section>
	<div id="nldesign-settings">
		<select id="nldesign-token-set-select"><option value="nextcloud">Nextcloud</option></select>
		<section class="thematiq-panel" data-thematiq-panel="own-sets" hidden>
			<table><tbody>
				<tr class="nldesign-custom-set-row" data-set-id="custom-a"><td class="nldesign-custom-set-used">Active</td></tr>
				<tr class="nldesign-custom-set-row" data-set-id="custom-b"><td class="nldesign-custom-set-used"></td></tr>
				<tr class="nldesign-custom-set-row" data-set-id="custom-c"><td class="nldesign-custom-set-used"></td></tr>
			</tbody></table>
		</section>
	</div>
`

const GROUP_THEMING = {
	mapping: [
		{ group: 'auditors', tokenSet: 'custom-b' },
		{ group: 'staff', tokenSet: 'custom-b' },
	],
	groups: [{ id: 'auditors', displayName: 'Auditors' }],
}

const send = (type, detail) =>
	document.dispatchEvent(new CustomEvent(type, { detail }))
const used = (id) =>
	document.querySelector('[data-set-id="' + id + '"] .nldesign-custom-set-used')
		.textContent
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('Used column of the own sets', () => {
	let added = []
	let status = 200

	beforeEach(async () => {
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
			Promise.resolve({
				ok: status === 200,
				status,
				json: () =>
					Promise.resolve(
						status === 200 ? GROUP_THEMING : { message: 'Error' },
					),
			}),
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
		await import('../../js/admin-own-sets-panel.js?t=' + Math.random())
		window.history.replaceState(null, '', '#own-sets')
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
		delete window.OC
		delete window.fetch
		delete document.documentElement.dataset.thematiqOpenPanel
	})

	it('reads the group mapping when the panel opens', () => {
		expect(window.fetch).toHaveBeenCalledWith(
			'/index.php/apps/thematiq/settings/group-theming',
			{ headers: { requesttoken: 'token' } },
		)
	})

	it('says "Not used" only once groups and switches are known', async () => {
		send('thematiq:custom-sets', { sets: [] })
		expect(used('custom-c')).toBe('')
		await flush()
		expect(used('custom-c')).toBe('')
		send('thematiq:scheduled-switches', { switches: [] })
		expect(used('custom-c')).toBe('Not used')
	})

	it('lists the active set, its groups and its scheduled switches', async () => {
		await flush()
		send('thematiq:scheduled-switches', {
			switches: [
				{
					tokenSet: 'custom-a',
					startAt: '2027-03-02T06:00:00Z',
					status: 'planned',
				},
				{
					tokenSet: 'custom-c',
					startAt: '2027-03-02T06:00:00Z',
					status: 'done',
				},
			],
		})
		const day = new Date('2027-03-02T06:00:00Z').toLocaleDateString([], {
			day: 'numeric',
			month: 'short',
			year: 'numeric',
		})
		expect(used('custom-a')).toBe('Active, Scheduled for ' + day)
		expect(used('custom-b')).toBe('Group Auditors, Group staff')
		expect(used('custom-c')).toBe('Not used')
		send('thematiq:custom-sets', { sets: [] })
		expect(used('custom-a')).toBe('Active, Scheduled for ' + day)
		expect(used('custom-c')).toBe('Not used')
	})

	it('ignores a group mapping that arrives after a newer one', async () => {
		await flush()
		const answers = []
		window.fetch = vi.fn(
			() =>
				new Promise((resolve) => {
					answers.push((data) =>
						resolve({ ok: true, json: () => Promise.resolve(data) }),
					)
				}),
		)
		const go = (hash) => {
			window.history.replaceState(null, '', hash)
			window.dispatchEvent(new HashChangeEvent('hashchange'))
		}
		go('#')
		go('#own-sets')
		go('#')
		go('#own-sets')
		expect(window.fetch).toHaveBeenCalledTimes(2)
		send('thematiq:scheduled-switches', { switches: [] })
		answers[1]({ mapping: [] })
		await flush()
		answers[0]({ mapping: [{ group: 'old', tokenSet: 'custom-c' }] })
		await flush()
		expect(used('custom-c')).toBe('Not used')
	})

	describe.each([403, 500])('when group-theming answers %i', (code) => {
		let error

		// Before the outer beforeEach, which opens the panel.
		beforeAll(() => {
			status = code
			error = vi.spyOn(console, 'error').mockImplementation(() => {})
		})

		afterAll(() => {
			status = 200
		})

		it('marks no set "Not used"', async () => {
			await flush()
			send('thematiq:scheduled-switches', { switches: [] })
			expect(used('custom-a')).toBe('Active')
			expect(used('custom-b')).toBe('')
			expect(used('custom-c')).toBe('')
			expect(error).toHaveBeenCalledWith(
				'Error loading group mappings:',
				new Error('HTTP ' + code),
			)
		})
	})
})
