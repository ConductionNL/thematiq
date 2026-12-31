/**
 * @vitest-environment jsdom
 *
 * The personal policy in the Menu settings dialog (apps-menu-personal-policy):
 * a person sees a fixed key read-only and the administrator's entries of an
 * additive list locked; an administrator chooses the policy per key and it is
 * saved with the defaults.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-menu-settings-show-what-a-person-may-not-change-req-tqpp-004
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const TEMPLATES = {
	moved: '{app} moved to place {place} of {total}.',
	previewSentence: '{shape}, {size} icons in {colour}, {payoff} and {tiles}.',
}
const LABELS = new Proxy({}, { get: (target, key) => TEMPLATES[key] || String(key) })

const DEFAULTS = {
	style: 'workplace',
	columns: 4,
	rows: 6,
	rowsAboveFold: 2,
	showCreateButton: true,
	showCreateRow: true,
	showContactsMenu: true,
	showExternalApps: true,
	shape: 'round',
	tiles: false,
	titles: true,
	topBarTitles: false,
	payoff: true,
	iconSize: 'large',
	iconColour: 'brand',
	order: [],
	pinned: [],
	hidden: [],
	externalApps: [],
}

const ENTRIES = [
	'launchpad',
	'dossiq',
	'files',
	'calendar',
	'deck',
	'notes',
	'mail',
].map((key, rank) => ({
	key,
	name: key.charAt(0).toUpperCase() + key.slice(1),
	icon: '/apps/' + key + '/img/app.svg',
	description: '',
	rank,
	external: false,
}))

function answer(admin, extra = {}) {
	const effective = {
		...DEFAULTS,
		pinned: ['files'],
		externalApps: [
			{
				id: 'adm',
				title: 'Wiki',
				payoff: '',
				url: 'https://wiki.example.org',
				icon: { library: 'book' },
				visible: true,
				order: 0,
				own: false,
			},
		],
	}
	const data = {
		labels: LABELS,
		library: { link: 'M0 0', book: 'M1 1', news: 'M2 2' },
		iconUrl: '/apps/thematiq/app-menu/icons/__id__',
		admin,
		effective,
		overrides: {},
		...extra,
	}
	if (admin) {
		data.defaults = { ...DEFAULTS, externalApps: [effective.externalApps[0]] }
		data.manageUrl = '/settings/apps'
	}
	return data
}

let requests
let reload

function installFetch(data, status = 200) {
	requests = []
	global.fetch = vi.fn((url, options = {}) => {
		requests.push({
			url,
			method: options.method,
			body:
				options.body && typeof options.body === 'string'
					? JSON.parse(options.body)
					: options.body,
		})
		const ok = options.method === 'GET' || status < 300
		return Promise.resolve({
			ok,
			status: ok ? 200 : status,
			json: () => Promise.resolve(options.method === 'GET' ? data : {}),
		})
	})
}

async function flush() {
	for (let i = 0; i < 10; i++) {
		await Promise.resolve()
	}
}

async function openDialog(data, opener) {
	installFetch(data)
	vi.resetModules()
	await import('../../js/dialogs/menu-settings-dialog.js?t=' + Math.random())
	await window.ThematiqMenuSettingsDialog.open({
		menu: { labels: LABELS },
		entries: ENTRIES,
		opener,
	})
	await flush()
	return document.querySelector('dialog.thematiq-menu-settings')
}

function row(dialog, key) {
	return dialog.querySelector('[data-key="' + key + '"]')
}

const FREE = {
	order: 'free',
	pinned: 'free',
	hidden: 'free',
	externalApps: 'free',
	showCreateButton: 'free',
	showCreateRow: 'free',
	showContactsMenu: 'free',
}

function withPolicy(admin, policy, adminValues = {}) {
	return answer(admin, {
		policy: { ...FREE, ...policy },
		adminValues: { ...DEFAULTS, ...adminValues },
	})
}

describe('the personal policy in Menu settings', () => {
	beforeEach(() => {
		global.OC = { generateUrl: (url) => url, requestToken: 'token' }
		reload = vi.fn()
		vi.spyOn(window, 'location', 'get').mockReturnValue({ reload })
		window.confirm = vi.fn(() => true)
		if (!HTMLDialogElement.prototype.showModal) {
			HTMLDialogElement.prototype.showModal = function () {
				this.setAttribute('open', '')
			}
		}
		if (!HTMLDialogElement.prototype.close) {
			HTMLDialogElement.prototype.close = function () {
				this.removeAttribute('open')
				this.dispatchEvent(new Event('close'))
			}
		}
	})

	afterEach(() => {
		document.body.innerHTML = ''
		delete window.ThematiqMenuSettingsDialog
		delete global.OC
		delete global.fetch
		vi.restoreAllMocks()
	})

	it('shows a fixed switch read-only with the note', async () => {
		const dialog = await openDialog(
			withPolicy(false, { showCreateRow: 'fixed' }),
		)
		dialog.querySelector('#thematiq-menu-settings-tab-configuration').click()

		const row = dialog.querySelector(
			'#thematiq-menu-settings-switch-showCreateRow',
		)
		expect(row.disabled).toBe(true)
		expect(row.closest('.thematiq-menu-settings__toggle').textContent).toContain(
			'policySetByAdmin',
		)
		const free = dialog.querySelector(
			'#thematiq-menu-settings-switch-showCreateButton',
		)
		expect(free.disabled).toBe(false)
		expect(
			free.closest('.thematiq-menu-settings__toggle').textContent,
		).not.toContain('policySetByAdmin')
	})

	// @spec openspec/specs/apps-menu-settings/spec.md#scenario-the-administrators-pins-are-locked
	it("locks the administrator's pins and hidden apps of an additive list", async () => {
		const data = withPolicy(
			false,
			{ pinned: 'additive', hidden: 'additive' },
			{ pinned: ['files'], hidden: ['notes'] },
		)
		data.effective.hidden = ['notes']
		const dialog = await openDialog(data)

		const adminPin = row(dialog, 'files').querySelector('[data-part="pin"]')
		expect(adminPin.disabled).toBe(true)
		expect(adminPin.getAttribute('title')).toBe('policySetByAdmin')
		expect(row(dialog, 'deck').querySelector('[data-part="pin"]').disabled).toBe(
			false,
		)
		expect(
			row(dialog, 'notes').querySelector('[data-part="show"]').disabled,
		).toBe(true)
		expect(
			row(dialog, 'mail').querySelector('[data-part="show"]').disabled,
		).toBe(false)
		expect(dialog.querySelector('[data-part="set-by-admin"]').textContent).toBe(
			'policySetByAdminItems',
		)

		row(dialog, 'deck').querySelector('[data-part="pin"]').click()
		dialog.querySelector('[data-part="save"]').click()
		await flush()
		const saved = requests.find((r) => r.method === 'POST')
		expect(saved.url).toBe('/apps/thematiq/app-menu/settings')
		expect(saved.body.settings.pinned).toEqual(['files', 'deck'])
	})

	it('locks the order and the external apps when they are fixed', async () => {
		const dialog = await openDialog(
			withPolicy(false, {
				order: 'fixed',
				pinned: 'fixed',
				externalApps: 'fixed',
			}),
		)

		expect(
			row(dialog, 'dossiq').querySelector('[data-part="up"]').disabled,
		).toBe(true)
		expect(
			row(dialog, 'dossiq').querySelector('[data-part="pin"]').disabled,
		).toBe(true)
		expect(dialog.querySelector('[data-part="add-external"]').disabled).toBe(
			true,
		)
	})

	it('leaves everything editable for a person when every key is free', async () => {
		const dialog = await openDialog(withPolicy(false, {}))

		expect(dialog.querySelector('[data-part="set-by-admin"]')).toBeNull()
		expect(
			row(dialog, 'dossiq').querySelector('[data-part="up"]').disabled,
		).toBe(false)
		expect(dialog.querySelector('[data-part="add-external"]').disabled).toBe(
			false,
		)
	})

	it('lets the administrator choose the policy per key and saves it with the defaults', async () => {
		const dialog = await openDialog(withPolicy(true, { hidden: 'additive' }))
		dialog.querySelector('#thematiq-menu-settings-tab-configuration').click()

		const selects = Array.from(dialog.querySelectorAll('select[data-policy]'))
		expect(selects.map((s) => s.getAttribute('data-policy'))).toEqual(
			Object.keys(FREE),
		)
		const options = (key) =>
			Array.from(
				dialog.querySelector('select[data-policy="' + key + '"]').options,
			).map((o) => o.value)
		expect(options('pinned')).toEqual(['free', 'additive', 'fixed'])
		expect(options('showCreateRow')).toEqual(['free', 'fixed'])
		expect(dialog.querySelector('select[data-policy="hidden"]').value).toBe(
			'additive',
		)

		const pinned = dialog.querySelector('select[data-policy="pinned"]')
		pinned.value = 'additive'
		pinned.dispatchEvent(new Event('change'))
		dialog.querySelector('[data-part="save"]').click()
		await flush()
		const saved = requests.find((r) => r.method === 'POST')
		expect(saved.url).toBe('/apps/thematiq/app-menu/defaults')
		expect(saved.body.settings.personalPolicy).toMatchObject({
			pinned: 'additive',
			hidden: 'additive',
			order: 'free',
		})
	})

	it("offers no policy choice in the person's own scope", async () => {
		const dialog = await openDialog(withPolicy(false, {}))
		dialog.querySelector('#thematiq-menu-settings-tab-configuration').click()

		expect(dialog.querySelector('select[data-policy]')).toBeNull()
	})
})
