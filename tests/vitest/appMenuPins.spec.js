/**
 * @vitest-environment jsdom
 *
 * Pinned apps in the workplace top bar: js/app-menu.js draws the person's
 * pins after the grid button, pins an app dragged onto the bar or with Alt+P,
 * unpins a pin dragged off the bar or with Alt+P, and saves the pins.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/apps-menu-pins/spec.md
 */

import * as fs from 'fs'
import * as path from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const APPS = ['files', 'dossiq', 'calendar', 'pipelinq', 'mail', 'contacts', 'deck']

const CORE_APPS = APPS.map((id) => ({
	id,
	name: id.charAt(0).toUpperCase() + id.slice(1),
	href: '/index.php/apps/' + id + '/',
	icon: '/apps/' + id + '/img/app.svg',
	active: id === 'files',
}))

const LABELS = {
	pinned: 'Vastgezette apps',
	dropToPin: 'Laat los om vast te zetten',
	releaseToRemove: 'Laat los om te verwijderen',
	pinnedApp: '{app} staat nu vast in de bovenbalk.',
	unpinnedApp: '{app} is uit de bovenbalk gehaald.',
	pinFull: 'Je kunt maximaal {max} apps vastzetten.',
	pinSaveFailed: 'De vastgezette apps konden niet worden opgeslagen.',
	moved: '{app} staat nu op plaats {place} van {total}.',
}

function installState(state) {
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) => {
				if (app === 'thematiq' && key === 'app-menu') {
					return state
				}
				if (app === 'core' && key === 'apps') {
					return CORE_APPS
				}
				return fallback
			},
		},
	}
}

async function tick() {
	for (let i = 0; i < 5; i++) {
		await Promise.resolve()
	}
}

async function loadScript() {
	vi.resetModules()
	delete window.thematiqAppMenuOpening
	await import('../../js/app-menu.js?t=' + Math.random())
	await tick()
}

function page() {
	document.body.innerHTML =
		'<header id="header"><div class="header-start"><a id="nextcloud"></a>'
		+ '<nav class="app-menu"><button class="app-menu__waffle" aria-expanded="true"></button></nav>'
		+ '</div><div class="header-end"></div></header>'
		+ '<div class="app-menu__popover-base"><div class="app-menu__popover"><div class="app-menu__grid">'
		+ APPS.map(
			(id) =>
				`<a class="app-item" role="menuitem" tabindex="-1" href="/index.php/apps/${id}/">`
				+ `<span class="app-item__circle"></span><span class="app-item__label">${id}</span></a>`,
		).join('')
		+ '</div></div></div>'
	document.getElementById('header').getBoundingClientRect = () => ({
		left: 0,
		right: 1440,
		top: 0,
		bottom: 68,
		width: 1440,
		height: 68,
	})
	return document.querySelector('.app-menu__grid')
}

function bar() {
	return document.querySelector('nav.thematiq-app-pins')
}

function pinned() {
	return Array.from(bar().querySelectorAll('a[data-thematiq-pin]')).map((a) =>
		a.getAttribute('data-thematiq-pin'),
	)
}

function live() {
	return document.getElementById('thematiq-app-pins-live').textContent
}

function altP(target) {
	const event = new KeyboardEvent('keydown', {
		key: 'p',
		code: 'KeyP',
		altKey: true,
		bubbles: true,
		cancelable: true,
	})
	target.dispatchEvent(event)
	return event
}

function pointer(target, type, x, y) {
	target.dispatchEvent(
		new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y }),
	)
}

describe('pinned apps in the top bar', () => {
	let posted

	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
		posted = []
		global.OC = { generateUrl: (url) => url, requestToken: 'token' }
		global.fetch = vi.fn((url, options) => {
			posted.push({ url, body: JSON.parse(options.body) })
			return Promise.resolve({ ok: true })
		})
	})

	afterEach(() => {
		vi.useRealTimers()
		vi.restoreAllMocks()
		if (window.thematiqAppMenuObserver) {
			window.thematiqAppMenuObserver.disconnect()
			delete window.thematiqAppMenuObserver
		}
		document.body.innerHTML = ''
		delete document.elementsFromPoint
		delete global.OCP
		delete global.OC
		delete global.fetch
	})

	it('draws the stored pins after the grid button and leaves out what it cannot link', async () => {
		page()
		installState({ labels: LABELS, order: [], pins: ['deck', 'gone', 'files'] })
		await loadScript()

		expect(bar().previousElementSibling.classList.contains('app-menu')).toBe(
			true,
		)
		expect(bar().getAttribute('aria-label')).toBe('Vastgezette apps')
		expect(pinned()).toEqual(['deck', 'files'])
		const deck = bar().querySelector('[data-thematiq-pin="deck"]')
		expect(deck.getAttribute('aria-label')).toBe('Deck')
		expect(deck.getAttribute('href')).toBe('/index.php/apps/deck/')
		expect(
			bar()
				.querySelector('[data-thematiq-pin="files"]')
				.getAttribute('aria-current'),
		).toBe('page')
	})

	it('takes the current mark off the open app on a page that names itself, only when the sheets ask', async () => {
		page()
		installState({ labels: LABELS, order: [], pins: ['files', 'deck'] })
		await loadScript()
		const current = () =>
			bar()
				.querySelector('[data-thematiq-pin="files"]')
				.getAttribute('aria-current')

		document.documentElement.setAttribute('data-page-name', 'Dashboard')
		await tick()
		expect(current()).toBe('page')

		bar().style.setProperty('--thematiq-pin-current-on-named-page', 'none')
		document.documentElement.setAttribute('data-page-name', 'Mijn dashboard')
		await tick()
		expect(current()).toBeNull()

		document.documentElement.removeAttribute('data-page-name')
		await tick()
		expect(current()).toBe('page')
	})

	it('takes the current mark off every pin when the sheets set --thematiq-pin-current: none', async () => {
		page()
		installState({ labels: LABELS, order: [], pins: ['files', 'deck'] })
		await loadScript()
		const current = () =>
			bar()
				.querySelector('[data-thematiq-pin="files"]')
				.getAttribute('aria-current')
		expect(current()).toBe('page')

		bar().style.setProperty('--thematiq-pin-current', 'none')
		bar().setAttribute('data-thematiq-pins', '')
		window.dispatchEvent(new Event('resize'))
		document.documentElement.setAttribute('data-page-name', 'x')
		await tick()
		document.documentElement.removeAttribute('data-page-name')
		await tick()
		expect(current()).toBeNull()
	})

	it("draws frankendesk's Dossiq pin on its case list like the other pins, without aria-current", async () => {
		// The frankendesk sheet's own pin-row rule, read from the shipped file.
		const sheet = fs.readFileSync(
			path.resolve(__dirname, '../../css/token-overrides/frankendesk.css'),
			'utf8',
		)
		const rule = sheet
			.replace(/\/\*[\s\S]*?\*\//g, '')
			.match(
				/[^{}]*\.thematiq-app-pins\s*\{[^{}]*--thematiq-pin-current:\s*none;[^{}]*\}/,
			)
		expect(rule, 'frankendesk asks for no current pin').not.toBeNull()
		const style = document.createElement('style')
		style.textContent = rule[0]
		document.head.appendChild(style)
		CORE_APPS.forEach((app) => {
			app.active = app.id === 'dossiq'
		})
		try {
			page()
			installState({
				labels: LABELS,
				order: [],
				pins: ['files', 'dossiq', 'deck'],
			})
			await loadScript()

			expect(pinned()).toEqual(['files', 'dossiq', 'deck'])
			const pins = Array.from(bar().querySelectorAll('a[data-thematiq-pin]'))
			pins.forEach((a) =>
				expect(
					a.hasAttribute('aria-current'),
					a.getAttribute('data-thematiq-pin'),
				).toBe(false),
			)
			const dossiq = bar().querySelector('[data-thematiq-pin="dossiq"]')
			expect(dossiq.getAttribute('href')).toBe('/index.php/apps/dossiq/')
			expect(dossiq.className).toBe(pins[0].className)
		} finally {
			style.remove()
			CORE_APPS.forEach((app) => {
				app.active = app.id === 'files'
			})
		}
	})

	it('marks the top bar while it holds pins, so the sheets need no #header:has()', async () => {
		page()
		installState({ labels: LABELS, order: [], pins: ['files', 'deck'] })
		await loadScript()
		const header = document.getElementById('header')
		expect(header.hasAttribute('data-thematiq-pinned')).toBe(true)
		expect(header.hasAttribute('data-thematiq-pins-titled')).toBe(false)
	})

	it('leaves the top bar unmarked without pins', async () => {
		page()
		installState({ labels: LABELS, order: [], pins: [] })
		await loadScript()
		const header = document.getElementById('header')
		expect(header.hasAttribute('data-thematiq-pinned')).toBe(false)
	})

	it("reads the pin row's computed style once, not on every change under body", async () => {
		page()
		installState({ labels: LABELS, order: [], pins: ['files', 'deck'] })
		await loadScript()
		const row = bar()
		const spy = vi.spyOn(window, 'getComputedStyle')
		for (let i = 0; i < 10; i++) {
			document.body.appendChild(document.createElement('div'))
			await tick()
		}
		expect(spy.mock.calls.filter(([el]) => el === row)).toHaveLength(0)
		document.documentElement.setAttribute('data-page-name', 'Mijn dashboard')
		await tick()
		expect(spy.mock.calls.filter(([el]) => el === row)).toHaveLength(1)
		spy.mockRestore()
		document.documentElement.removeAttribute('data-page-name')
	})

	it('draws a pin for a grouped app with a local href (a link tile)', async () => {
		page()
		installState({
			labels: LABELS,
			order: [],
			pins: ['files', 'docs', 'nowhere'],
			groups: [
				{
					title: 'Apps',
					apps: [
						{ id: 'docs', title: 'Docs', href: '/docs/' },
						{
							id: 'nowhere',
							title: 'Nowhere',
							href: 'https://example.org/',
						},
					],
				},
			],
		})
		await loadScript()

		const docs = bar().querySelector('[data-thematiq-pin="docs"]')
		expect(docs).not.toBeNull()
		expect(docs.getAttribute('href')).toBe('/docs/')
		expect(docs.getAttribute('aria-label')).toBe('Docs')
		expect(docs.getAttribute('aria-current')).toBeNull()
		expect(bar().querySelector('[data-thematiq-pin="nowhere"]')).toBeNull()
	})

	it('pins an app whose navigation entry links to another program, under the id the server knows', async () => {
		const address = 'https://openproject.example.org'
		CORE_APPS.push({
			id: 'integration_openproject',
			name: 'OpenProject',
			href: address,
			icon: '',
			active: false,
		})
		try {
			const grid = page()
			const tile = document.createElement('a')
			tile.className = 'app-item'
			tile.setAttribute('href', address)
			tile.setAttribute('tabindex', '-1')
			tile.innerHTML = '<span class="app-item__label">OpenProject</span>'
			grid.appendChild(tile)
			installState({
				groups: [],
				external: null,
				labels: LABELS,
				pins: ['files'],
			})
			await loadScript()

			tile.focus()
			altP(tile)
			vi.runAllTimers()

			expect(pinned()).toEqual(['files', 'integration_openproject'])
			expect(posted[0].body).toEqual({
				pins: ['files', 'integration_openproject'],
			})
			expect(
				bar().querySelector('[data-thematiq-pin="integration_openproject"]')
					.href,
			).toBe(address + '/')
		} finally {
			CORE_APPS.pop()
		}
	})

	it('hides the bar without pins', async () => {
		page()
		installState({ labels: LABELS, order: [], pins: [] })
		await loadScript()

		expect(bar().hidden).toBe(true)
	})

	it('pins and unpins the focused app with Alt+P, says so and saves', async () => {
		const grid = page()
		installState({ labels: LABELS, order: [], pins: [] })
		await loadScript()

		const mail = grid.querySelector('a[href*="/apps/mail/"]')
		mail.focus()
		expect(altP(mail).defaultPrevented).toBe(true)
		expect(pinned()).toEqual(['mail'])
		expect(live()).toBe('mail staat nu vast in de bovenbalk.')
		vi.advanceTimersByTime(500)
		expect(posted).toEqual([
			{ url: '/apps/thematiq/app-menu/pins', body: { pins: ['mail'] } },
		])

		altP(mail)
		expect(pinned()).toEqual([])
		expect(live()).toBe('mail is uit de bovenbalk gehaald.')
		vi.advanceTimersByTime(500)
		expect(posted[1].body.pins).toEqual([])
	})

	it('pins at most six apps', async () => {
		const grid = page()
		installState({
			labels: LABELS,
			order: [],
			pins: ['files', 'dossiq', 'calendar', 'pipelinq', 'mail', 'contacts'],
		})
		await loadScript()

		const deck = grid.querySelector('a[href*="/apps/deck/"]')
		deck.focus()
		altP(deck)
		expect(pinned()).toHaveLength(6)
		expect(live()).toBe('Je kunt maximaal 6 apps vastzetten.')
	})

	it('shows the chip and no drop slot when an app is dragged over a full bar, and pins nothing on release', async () => {
		const grid = page()
		installState({
			labels: LABELS,
			order: [],
			pins: ['files', 'dossiq', 'calendar', 'pipelinq', 'mail', 'contacts'],
		})
		await loadScript()
		document.elementsFromPoint = () => []

		const deck = grid.querySelector('a[href*="/apps/deck/"]')
		pointer(deck, 'pointerdown', 300, 300)
		pointer(document, 'pointermove', 300, 200)
		pointer(document, 'pointermove', 300, 30)
		expect(bar().querySelector('.thematiq-app-pins__drop')).toBeNull()
		expect(document.querySelector('.thematiq-app-pins__drop-hint')).toBeNull()
		expect(
			document.querySelector('.thematiq-app-pins__ghost-hint').textContent,
		).toBe('Je kunt maximaal 6 apps vastzetten.')

		pointer(document, 'pointerup', 300, 30)
		expect(document.querySelector('.thematiq-app-pins__ghost')).toBeNull()
		expect(pinned()).toHaveLength(6)
		expect(pinned()).not.toContain('deck')
		vi.advanceTimersByTime(500)
		expect(posted.filter((p) => p.url.endsWith('/pins'))).toHaveLength(0)
	})

	it('takes over pins changed in OpenProject, and sends nothing back', async () => {
		page()
		let answer = { pins: ['mail', 'files'] }
		global.fetch = vi.fn((url, options) => {
			posted.push({ url, body: JSON.parse(options.body) })
			return Promise.resolve({ ok: true, json: () => Promise.resolve(answer) })
		})
		installState({
			labels: LABELS,
			order: [],
			pins: ['files'],
			pinsShared: true,
		})
		await loadScript()
		await tick()
		expect(posted.map((p) => p.url)).toEqual([
			'/apps/thematiq/app-menu/pins/sync',
		])
		expect(pinned()).toEqual(['mail', 'files'])
		vi.advanceTimersByTime(500)
		expect(posted).toHaveLength(1)

		answer = { pins: null }
		document.dispatchEvent(new Event('visibilitychange'))
		await tick()
		expect(posted).toHaveLength(2)
		expect(pinned()).toEqual(['mail', 'files'])
	})

	it('keeps a pin the person changed while OpenProject was asked', async () => {
		const grid = page()
		let give
		global.fetch = vi.fn(() => new Promise((resolve) => (give = resolve)))
		installState({
			labels: LABELS,
			order: [],
			pins: ['files'],
			pinsShared: true,
		})
		await loadScript()
		const deck = grid.querySelector('a[href*="/apps/deck/"]')
		deck.focus()
		altP(deck)
		give({ ok: true, json: () => Promise.resolve({ pins: ['mail'] }) })
		await tick()
		expect(pinned()).toEqual(['files', 'deck'])
	})

	it('asks nobody when the pins are not shared', async () => {
		page()
		installState({ labels: LABELS, order: [], pins: ['files'] })
		await loadScript()
		expect(posted).toEqual([])
	})

	it('pins an app dragged onto the bar, with a drop slot and its hint', async () => {
		const grid = page()
		installState({ labels: LABELS, order: [], pins: ['files'] })
		await loadScript()
		document.elementsFromPoint = () => []

		const deck = grid.querySelector('a[href*="/apps/deck/"]')
		pointer(deck, 'pointerdown', 300, 300)
		pointer(document, 'pointermove', 300, 200)
		expect(deck.hasAttribute('data-thematiq-dragging')).toBe(true)
		expect(bar().querySelector('.thematiq-app-pins__drop')).toBeNull()

		pointer(document, 'pointermove', 300, 30)
		expect(bar().querySelector('.thematiq-app-pins__drop')).not.toBeNull()
		expect(
			document.querySelector('.thematiq-app-pins__drop-hint[role="status"]')
				.textContent,
		).toBe('Laat los om vast te zetten')
		expect(
			document.querySelector('.thematiq-app-pins__ghost').textContent,
		).toContain('Deck')

		pointer(document, 'pointerup', 300, 30)
		expect(bar().querySelector('.thematiq-app-pins__drop')).toBeNull()
		expect(document.querySelector('.thematiq-app-pins__ghost')).toBeNull()
		expect(document.querySelector('.thematiq-app-pins__drop-hint')).toBeNull()
		expect(pinned()).toEqual(['files', 'deck'])
		vi.advanceTimersByTime(500)
		expect(posted.filter((p) => p.url.endsWith('/pins'))[0].body.pins).toEqual([
			'files',
			'deck',
		])
	})

	it('unpins a pin dragged off the bar, with its hint, and the drag does not open the app', async () => {
		page()
		installState({ labels: LABELS, order: [], pins: ['files', 'deck'] })
		await loadScript()
		bar().getBoundingClientRect = () => ({
			left: 100,
			right: 200,
			top: 14,
			bottom: 54,
		})

		const deck = bar().querySelector('[data-thematiq-pin="deck"]')
		pointer(deck, 'pointerdown', 170, 30)
		pointer(document, 'pointermove', 170, 300)
		expect(deck.hasAttribute('data-thematiq-dragging')).toBe(true)
		const ghost = document.querySelector('.thematiq-app-pins__ghost')
		expect(
			ghost.querySelector('.thematiq-app-pins__ghost-hint').textContent,
		).toBe('Laat los om te verwijderen')

		pointer(document, 'pointerup', 170, 300)
		expect(pinned()).toEqual(['files'])
		expect(live()).toBe('Deck is uit de bovenbalk gehaald.')
	})

	it('keeps a pin released back on the bar', async () => {
		page()
		installState({ labels: LABELS, order: [], pins: ['files', 'deck'] })
		await loadScript()
		bar().getBoundingClientRect = () => ({
			left: 100,
			right: 200,
			top: 14,
			bottom: 54,
		})

		const deck = bar().querySelector('[data-thematiq-pin="deck"]')
		pointer(deck, 'pointerdown', 170, 30)
		pointer(document, 'pointermove', 170, 300)
		pointer(document, 'pointermove', 150, 30)
		expect(document.querySelector('.thematiq-app-pins__ghost-hint').hidden).toBe(
			true,
		)
		pointer(document, 'pointerup', 150, 30)
		expect(pinned()).toEqual(['files', 'deck'])

		const opened = vi.fn()
		deck.addEventListener('click', opened)
		const click = new MouseEvent('click', { bubbles: true, cancelable: true })
		deck.dispatchEvent(click)
		expect(click.defaultPrevented).toBe(true)
	})

	/** Give each drawn pin a 100px-wide box in drawn order, as a flex row would. */
	function layOut() {
		const original = HTMLElement.prototype.getBoundingClientRect
		vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
			function () {
				if (this.matches('nav.thematiq-app-pins')) {
					return { left: 0, right: 1000, width: 1000, top: 14, bottom: 54 }
				}
				if (!this.hasAttribute('data-thematiq-pin')) {
					return original.call(this)
				}
				const i = Array.from(this.parentNode.children).indexOf(this)
				return {
					left: i * 100,
					right: i * 100 + 100,
					width: 100,
					top: 14,
					bottom: 54,
				}
			},
		)
		// jsdom has no layout, so the fold judged every pin unseen before the boxes existed.
		Array.from(bar().querySelectorAll('a[data-thematiq-pin]')).forEach((a) => {
			a.inert = false
			a.removeAttribute('data-thematiq-folded')
		})
	}

	it('moves a pin dragged along the bar, says so and saves the order', async () => {
		page()
		installState({ labels: LABELS, order: [], pins: ['files', 'deck', 'mail'] })
		await loadScript()
		layOut()

		const files = bar().querySelector('[data-thematiq-pin="files"]')
		pointer(files, 'pointerdown', 50, 30)
		pointer(document, 'pointermove', 150, 30)
		pointer(document, 'pointermove', 260, 30)
		expect(pinned()).toEqual(['deck', 'mail', 'files'])

		pointer(document, 'pointerup', 260, 30)
		expect(pinned()).toEqual(['deck', 'mail', 'files'])
		expect(live()).toBe('Files staat nu op plaats 3 van 3.')
		vi.advanceTimersByTime(500)
		expect(posted.filter((p) => p.url.endsWith('/pins'))[0].body.pins).toEqual([
			'deck',
			'mail',
			'files',
		])
	})

	it('keeps a pin released on the bar after the last one', async () => {
		page()
		installState({ labels: LABELS, order: [], pins: ['files', 'deck'] })
		await loadScript()
		layOut()

		const files = bar().querySelector('[data-thematiq-pin="files"]')
		pointer(files, 'pointerdown', 50, 30)
		pointer(document, 'pointermove', 150, 30)
		pointer(document, 'pointermove', 900, 30)
		pointer(document, 'pointerup', 900, 30)
		expect(pinned()).toEqual(['deck', 'files'])
	})

	it('keeps the place of a pin that is not drawn', async () => {
		page()
		installState({
			labels: LABELS,
			order: [],
			pins: ['files', 'nosuchapp', 'deck'],
		})
		await loadScript()
		expect(pinned()).toEqual(['files', 'deck'])
		layOut()

		const deck = bar().querySelector('[data-thematiq-pin="deck"]')
		pointer(deck, 'pointerdown', 150, 30)
		pointer(document, 'pointermove', 100, 30)
		pointer(document, 'pointermove', 20, 30)
		pointer(document, 'pointerup', 20, 30)
		expect(pinned()).toEqual(['deck', 'files'])
		vi.advanceTimersByTime(500)
		expect(posted.filter((p) => p.url.endsWith('/pins'))[0].body.pins).toEqual([
			'deck',
			'nosuchapp',
			'files',
		])
	})

	it('changes nothing when a pin drag along the bar is cancelled', async () => {
		page()
		installState({ labels: LABELS, order: [], pins: ['files', 'deck', 'mail'] })
		await loadScript()
		layOut()

		const files = bar().querySelector('[data-thematiq-pin="files"]')
		pointer(files, 'pointerdown', 50, 30)
		pointer(document, 'pointermove', 150, 30)
		pointer(document, 'pointermove', 260, 30)
		expect(pinned()).toEqual(['deck', 'mail', 'files'])
		pointer(document, 'pointercancel', 260, 30)
		expect(pinned()).toEqual(['files', 'deck', 'mail'])
		vi.advanceTimersByTime(500)
		expect(posted.filter((p) => p.url.endsWith('/pins'))).toHaveLength(0)
	})

	it('moves a pin with Alt and an arrow key and unpins it with Alt+P', async () => {
		page()
		installState({ labels: LABELS, order: [], pins: ['files', 'deck', 'mail'] })
		await loadScript()

		const files = bar().querySelector('[data-thematiq-pin="files"]')
		files.focus()
		files.dispatchEvent(
			new KeyboardEvent('keydown', {
				key: 'ArrowRight',
				altKey: true,
				bubbles: true,
				cancelable: true,
			}),
		)
		expect(pinned()).toEqual(['deck', 'files', 'mail'])
		expect(live()).toBe('Files staat nu op plaats 2 van 3.')
		const moved = bar().querySelector('[data-thematiq-pin="files"]')
		expect(document.activeElement).toBe(moved)

		altP(moved)
		expect(pinned()).toEqual(['deck', 'mail'])
		expect(document.activeElement.getAttribute('data-thematiq-pin')).toBe('mail')
	})

	it('re-folds when a pin changes size, not only when the row does', async () => {
		const observed = []
		let callback = null
		global.ResizeObserver = class {
			constructor(cb) {
				callback = cb
			}

			observe(el) {
				observed.push(el)
			}

			disconnect() {
				observed.length = 0
			}
		}
		page()
		installState({ labels: LABELS, order: [], pins: ['deck', 'mail'] })
		await loadScript()

		const pins = Array.from(bar().querySelectorAll('a[data-thematiq-pin]'))
		expect(observed).toContain(bar())
		pins.forEach((a) => expect(observed).toContain(a))

		// A web font narrows the pins: their own sizes change, the clamped
		// row's does not; the fold runs again and writes the new row width.
		pins.forEach((a) =>
			Object.defineProperty(a, 'offsetWidth', {
				value: 60,
				configurable: true,
			}),
		)
		callback([{ target: pins[1] }])
		expect(bar().style.width).toBe('120px')
		delete global.ResizeObserver
	})

	it("gives the row its pins' drawn widths, fractions included, so the last pin does not fold", async () => {
		let callback = null
		global.ResizeObserver = class {
			constructor(cb) {
				callback = cb
			}

			observe() {}

			disconnect() {}
		}
		page()
		installState({ labels: LABELS, order: [], pins: ['deck', 'mail'] })
		await loadScript()

		// offsetWidth rounds a 72.3px pin to 72: summed, the row came out a
		// fraction short, the last pin wrapped and folded. The drawn width counts.
		const pins = Array.from(bar().querySelectorAll('a[data-thematiq-pin]'))
		pins.forEach((a) => {
			Object.defineProperty(a, 'offsetWidth', {
				value: 72,
				configurable: true,
			})
			a.getBoundingClientRect = () => ({
				width: 72.3,
				height: 40,
				top: 0,
				bottom: 40,
				left: 0,
				right: 72.3,
			})
		})
		callback([{ target: pins[1] }])
		expect(parseFloat(bar().style.width)).toBeGreaterThanOrEqual(72.3 * 2)
		delete global.ResizeObserver
	})

	it('re-folds after a web font narrows the pins: the row asks for less and the last pin unfolds; a settled bar changes nothing', async () => {
		let callback = null
		global.ResizeObserver = class {
			constructor(cb) {
				callback = cb
			}

			observe() {}

			disconnect() {}
		}
		page()
		installState({
			labels: LABELS,
			order: [],
			pins: ['files', 'dossiq', 'calendar', 'pipelinq', 'mail'],
		})
		await loadScript()

		// The bar leaves the row at most 400px; each pin is `width` wide.
		let width = 100
		const row = bar()
		row.getBoundingClientRect = () => {
			const asked = parseFloat(row.style.width) || 0
			const right = Math.min(asked, 400)
			return { width: right, height: 40, top: 0, bottom: 40, left: 0, right }
		}
		const pins = Array.from(row.querySelectorAll('a[data-thematiq-pin]'))
		expect(pins).toHaveLength(5)
		pins.forEach((a, i) => {
			Object.defineProperty(a, 'offsetWidth', {
				get: () => width,
				configurable: true,
			})
			a.getBoundingClientRect = () => ({
				width,
				height: 40,
				top: 0,
				bottom: 40,
				left: i * width,
				right: (i + 1) * width,
			})
		})
		const folded = () => pins.map((a) => a.hasAttribute('data-thematiq-folded'))

		// The fallback font: five 100px pins in a 400px row, the last folded.
		callback([{ target: row }])
		expect(row.style.width).toBe('500px')
		expect(folded()).toEqual([false, false, false, false, true])
		expect(pins[4].inert).toBe(true)

		// The web font loads: only the pins change size, the fold runs again,
		// writes the row's new width and unfolds the last pin.
		width = 80
		callback([{ target: pins[4] }])
		expect(row.style.width).toBe('400px')
		expect(folded()).toEqual([false, false, false, false, false])
		expect(pins[4].inert).toBe(false)

		// A settled bar: the fold runs, but writes no width and toggles no pin.
		const writes = vi.spyOn(Element.prototype, 'toggleAttribute')
		const style = vi.spyOn(row.style, 'width', 'set')
		callback([{ target: row }])
		expect(row.style.width).toBe('400px')
		expect(folded()).toEqual([false, false, false, false, false])
		expect(writes).not.toHaveBeenCalled()
		expect(style).not.toHaveBeenCalled()
		writes.mockRestore()
		delete global.ResizeObserver
	})
})
