/**
 * @vitest-environment jsdom
 *
 * The apps menu's fixed elements on the body (the name tooltip, the drop hint and the drag ghost)
 * are placed from the body's box, not the viewport's origin: with the environment marker on, the
 * body sits 22px down and is their containing block (#2583, css/environment-marker.css).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/environment-marker/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const APPS = ['files', 'mail', 'deck']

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
	pinnedApp: '{app} staat nu vast in de bovenbalk.',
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

async function loadScript() {
	vi.resetModules()
	delete window.thematiqAppMenuOpening
	await import('../../js/app-menu.js?t=' + Math.random())
	for (let i = 0; i < 5; i++) {
		await Promise.resolve()
	}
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
		top: 22,
		bottom: 90,
		width: 1440,
		height: 68,
	})
	return document.querySelector('.app-menu__grid')
}

/**
 * Put the body where the environment marker puts it: 22px down, to the bottom of the window.
 *
 * @param {number} bottom The body's bottom edge.
 * @return {void}
 */
function bodyBelowMarker(bottom = 768) {
	document.body.getBoundingClientRect = () => ({
		left: 0,
		right: 1440,
		top: 22,
		bottom,
		width: 1440,
		height: bottom - 22,
	})
}

function rect(top, left, size = 40) {
	return () => ({
		top,
		left,
		bottom: top + size,
		right: left + size,
		width: size,
		height: size,
	})
}

function pointer(target, type, x, y) {
	target.dispatchEvent(
		new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y }),
	)
}

describe('apps menu elements on a body moved by the environment marker', () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
		global.OC = { generateUrl: (url) => url, requestToken: 'token' }
		global.fetch = vi.fn(() => Promise.resolve({ ok: true }))
	})

	afterEach(() => {
		vi.useRealTimers()
		vi.restoreAllMocks()
		if (window.thematiqAppMenuObserver) {
			window.thematiqAppMenuObserver.disconnect()
			delete window.thematiqAppMenuObserver
		}
		if (window.thematiqAppMenuTip && window.thematiqAppMenuTip.off) {
			window.thematiqAppMenuTip.off()
		}
		delete window.thematiqAppMenuTip
		delete document.body.getBoundingClientRect
		document.body.innerHTML = ''
		delete document.elementsFromPoint
		delete global.OCP
		delete global.OC
		delete global.fetch
	})

	it("places the name tooltip under its entry in the body's coordinates", async () => {
		const grid = page()
		installState({
			labels: LABELS,
			order: [],
			pins: [],
			settings: { titles: false },
		})
		await loadScript()
		bodyBelowMarker()

		const mail = grid.querySelector('a[href*="/apps/mail/"]')
		mail.getBoundingClientRect = rect(100, 200)
		mail.focus()

		const tip = document.getElementById('thematiq-app-menu__tooltip')
		expect(tip.hidden).toBe(false)
		// 140 + 4 in the viewport is 122 in the body; 200 + 40 / 2 stays 220.
		expect(tip.style.top).toBe('122px')
		expect(tip.style.left).toBe('220px')
	})

	it('puts the tooltip above its entry where the body ends', async () => {
		const grid = page()
		installState({
			labels: LABELS,
			order: [],
			pins: [],
			settings: { titles: false },
		})
		await loadScript()
		bodyBelowMarker(300)

		const mail = grid.querySelector('a[href*="/apps/mail/"]')
		mail.getBoundingClientRect = rect(258, 200)
		mail.focus()

		// Below would end at 302, past the body's 300: above, at 258 - 4, is 232 in the body.
		expect(document.getElementById('thematiq-app-menu__tooltip').style.top).toBe(
			'232px',
		)
	})

	it('keeps the tooltip where it was without the marker', async () => {
		const grid = page()
		installState({
			labels: LABELS,
			order: [],
			pins: [],
			settings: { titles: false },
		})
		await loadScript()

		const mail = grid.querySelector('a[href*="/apps/mail/"]')
		mail.getBoundingClientRect = rect(100, 200)
		mail.focus()

		expect(document.getElementById('thematiq-app-menu__tooltip').style.top).toBe(
			'144px',
		)
	})

	it("places the drop hint and the drag ghost in the body's coordinates", async () => {
		const grid = page()
		installState({ labels: LABELS, order: [], pins: ['files'] })
		await loadScript()
		bodyBelowMarker()
		document.elementsFromPoint = () => []
		const own = HTMLElement.prototype.getBoundingClientRect
		vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
			function () {
				return this.classList.contains('thematiq-app-pins__drop')
					? rect(40, 300)()
					: own.call(this)
			},
		)

		const deck = grid.querySelector('a[href*="/apps/deck/"]')
		pointer(deck, 'pointerdown', 300, 300)
		pointer(document, 'pointermove', 300, 200)
		pointer(document, 'pointermove', 300, 50)

		const hint = document.querySelector('.thematiq-app-pins__drop-hint')
		// The slot's centre 320 and its bottom 80 + 6, less the body's 22.
		expect(hint.style.left).toBe('320px')
		expect(hint.style.top).toBe('64px')
		const ghost = document.querySelector('.thematiq-app-pins__ghost')
		// The pointer at 300, 50 plus 12, less the body's 22.
		expect(ghost.style.left).toBe('312px')
		expect(ghost.style.top).toBe('40px')

		pointer(document, 'pointerup', 300, 50)
	})
})
