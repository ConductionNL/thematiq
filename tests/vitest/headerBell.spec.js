/**
 * @vitest-environment jsdom
 *
 * The number of unread notifications on the bell (board kvk/Header):
 * js/header-bell.js writes it on the bell's button for a set that asks for it
 * with `--thematiq-bell-count: 1`, and asks nothing for any other set.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/bell-count/specs/workplace-layout/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const bar = (dot) =>
	'<header id="header"><div class="header-end"><div id="notifications">'
	+ '<button class="header-menu__trigger">'
	+ (dot ? '<span class="notification__dot"></span>' : '')
	+ '</button></div></div></header>'

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

async function loadScript() {
	vi.resetModules()
	await import('../../js/header-bell.js?t=' + Math.random())
	await flush()
	await flush()
}

function answer(count, ok = true) {
	return vi.fn(() =>
		Promise.resolve({
			ok,
			json: () => Promise.resolve({ count }),
		}),
	)
}

const trigger = () => document.querySelector('#notifications .header-menu__trigger')

describe('the number on the bell', () => {
	beforeEach(() => {
		window.OC = { webroot: '/nc', requestToken: 'token' }
	})

	afterEach(() => {
		document.documentElement.style.removeProperty('--thematiq-bell-count')
		delete window.OC
		delete window.fetch
		document.body.innerHTML = ''
	})

	it('asks nothing for a set that does not ask for the number', async () => {
		document.body.innerHTML = bar(true)
		window.fetch = answer(3)
		await loadScript()
		expect(window.fetch).not.toHaveBeenCalled()
		expect(trigger().hasAttribute('data-thematiq-bell-count')).toBe(false)
	})

	it('writes the number of unread notifications for a set that asks for it', async () => {
		document.documentElement.style.setProperty('--thematiq-bell-count', '1')
		document.body.innerHTML = bar(true)
		window.fetch = answer(3)
		await loadScript()
		expect(window.fetch).toHaveBeenCalledTimes(1)
		const [url, init] = window.fetch.mock.calls[0]
		expect(url).toBe('/nc/index.php/apps/thematiq/api/bell-count')
		expect(init.headers['OCS-APIREQUEST']).toBe('true')
		expect(init.headers.requesttoken).toBe('token')
		expect(trigger().getAttribute('data-thematiq-bell-count')).toBe('3')
	})

	it('writes 99+ above 99', async () => {
		document.documentElement.style.setProperty('--thematiq-bell-count', '1')
		document.body.innerHTML = bar(true)
		window.fetch = answer(120)
		await loadScript()
		expect(trigger().getAttribute('data-thematiq-bell-count')).toBe('99+')
	})

	it('asks nothing while the bell has no dot, and keeps the plain dot when the request fails', async () => {
		document.documentElement.style.setProperty('--thematiq-bell-count', '1')
		document.body.innerHTML = bar(false)
		window.fetch = answer(0, false)
		await loadScript()
		expect(window.fetch).not.toHaveBeenCalled()

		trigger().innerHTML = '<span class="notification__dot"></span>'
		await flush()
		await flush()
		expect(window.fetch).toHaveBeenCalledTimes(1)
		expect(trigger().hasAttribute('data-thematiq-bell-count')).toBe(false)
	})

	it('drops the number with the dot', async () => {
		document.documentElement.style.setProperty('--thematiq-bell-count', '1')
		document.body.innerHTML = bar(true)
		window.fetch = answer(2)
		await loadScript()
		expect(trigger().getAttribute('data-thematiq-bell-count')).toBe('2')

		trigger().innerHTML = ''
		await flush()
		expect(trigger().hasAttribute('data-thematiq-bell-count')).toBe(false)
	})
})

describe('the KVK bell', () => {
	const kvk = read('css/token-overrides/kvk.css')

	it('asks for the number and draws it in the 18px red badge with white figures', () => {
		expect(kvk).toMatch(/--thematiq-bell-count: 1;/)
		const selector =
			':root body:not(#body-login) #header #notifications .header-menu__trigger[data-thematiq-bell-count]:has(.notification__dot)::after {'
		const at = kvk.indexOf(selector)
		expect(at).toBeGreaterThan(-1)
		const rule = kvk.slice(at, kvk.indexOf('}', at))
		expect(rule).toMatch(/content: attr\(data-thematiq-bell-count\);/)
		expect(rule).toMatch(/min-width: 18px;/)
		expect(rule).toMatch(/color: var\(--thematiq-bell-unread-text\);/)
		expect(rule).toMatch(/font-size: 11px;/)
		expect(rule).toMatch(/font-weight: 700;/)
	})

	it('lets frankendesk draw the number white on its rouge badge (board frankendesk/Header)', () => {
		const sheet = read('css/token-overrides/frankendesk.css')
		expect(sheet).toMatch(/--thematiq-bell-count: 1;/)
		const selector =
			':root body:not(#body-login) #header #notifications .header-menu__trigger[data-thematiq-bell-count]:has(.notification__dot)::after {'
		const at = sheet.indexOf(selector)
		expect(at).toBeGreaterThan(-1)
		const rule = sheet.slice(at, sheet.indexOf('}', at))
		expect(rule).toMatch(/content: attr\(data-thematiq-bell-count\);/)
		expect(rule).toMatch(/color: var\(--thematiq-bell-unread-text\);/)
		expect(sheet).toMatch(
			/--thematiq-bell-unread: var\(--frankendesk-workplace-count\);/,
		)
		expect(rule).toMatch(/font-weight: 700;/)
	})

	it('lets zuidwaard draw the number white in the 18px red badge (board zuidwaard/Header)', () => {
		const sheet = read('css/token-overrides/zuidwaard.css')
		expect(sheet).toMatch(/--thematiq-bell-count: 1;/)
		const selector =
			':root body:not(#body-login) #header #notifications .header-menu__trigger[data-thematiq-bell-count]:has(.notification__dot)::after {'
		const at = sheet.indexOf(selector)
		expect(at).toBeGreaterThan(-1)
		const rule = sheet.slice(at, sheet.indexOf('}', at))
		expect(rule).toMatch(/content: attr\(data-thematiq-bell-count\);/)
		expect(rule).toMatch(/min-width: 18px;/)
		expect(rule).toMatch(/color: var\(--thematiq-bell-unread-text\);/)
		expect(rule).toMatch(/font-size: 11px;/)
		expect(rule).toMatch(/font-weight: 700;/)
	})

	it('leaves every other set on the plain dot', () => {
		// kvk, frankendesk, zuidwaard, rijkshuisstijl and conduction-new draw the count because their Header boards do.
		for (const sheet of fs.readdirSync(path.join(ROOT, 'css/token-overrides'))) {
			if (
				[
					'kvk.css',
					'frankendesk.css',
					'zuidwaard.css',
					'rijkshuisstijl.css',
					'conduction-new.css',
				].includes(sheet)
				|| !sheet.endsWith('.css')
			) {
				continue
			}
			expect(read('css/token-overrides/' + sheet), sheet).not.toMatch(
				/--thematiq-bell-count/,
			)
		}
		expect(read('css/header-workplace.css')).not.toMatch(/--thematiq-bell-count/)
	})
})

describe('the unread mark is red in every house style', () => {
	const DOT = ':has(.notification__dot)::after {'

	it('defaults the unread token to the set error red at zero specificity', () => {
		const sheet = read('css/error-contrast.css')
		const at = sheet.indexOf(':where(html) {')
		expect(at).toBeGreaterThan(-1)
		const rule = sheet.slice(at, sheet.indexOf('}', at))
		expect(rule).toMatch(
			/--thematiq-bell-unread: var\(--nldesign-color-error, var\(--color-error, #d70d0d\)\);/,
		)
		expect(rule).toMatch(
			/--thematiq-bell-unread-text: var\(--nldesign-component-button-error-color, #fff\);/,
		)
	})

	it("pins Nextcloud's own dot to the token on every other header", () => {
		const sheet = read('css/error-contrast.css')
		const at = sheet.indexOf('#header #notifications .notification__dot,')
		expect(at).toBeGreaterThan(-1)
		expect(sheet.slice(at, sheet.indexOf('}', at))).toMatch(
			/fill: var\(--thematiq-bell-unread\) !important;/,
		)
	})

	it('draws the workplace dot and every count badge with the token, never the accent or the badge colour', () => {
		const sheets = [
			'css/header-workplace.css',
			'css/token-overrides/kvk.css',
			'css/token-overrides/zuidwaard.css',
			'css/token-overrides/frankendesk.css',
		]
		for (const file of sheets) {
			const sheet = read(file)
			const at = sheet.indexOf(DOT)
			expect(at, file).toBeGreaterThan(-1)
			const rule = sheet.slice(at, sheet.indexOf('}', at))
			expect(rule, file).toMatch(
				/background-color: var\(--thematiq-bell-unread[,)]/,
			)
			expect(rule, file).not.toMatch(/accent|badge-background/)
		}
	})
})
