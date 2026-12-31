/**
 * @vitest-environment jsdom
 *
 * The workplace top bar (the DqHeader board): js/header-user.js puts the name and
 * the role of the signed-in person in Nextcloud's account menu, and
 * css/header-workplace.css only hides Nextcloud's own avatar once the label is
 * there.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

function installState(state) {
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) =>
				app === 'thematiq' && key === 'header-user' && state !== undefined
					? state
					: fallback,
		},
	}
}

async function loadScript() {
	vi.resetModules()
	await import('../../js/header-user.js?t=' + Math.random())
	await new Promise((resolve) => setTimeout(resolve, 0))
}

const BAR =
	'<header id="header"><div class="header-end">'
	+ '<div id="notifications"></div>'
	+ '<nav id="user-menu" class="header-menu account-menu">'
	+ '<button class="header-menu__trigger" aria-label="Settings menu"><span class="account-menu__avatar"></span></button>'
	+ '</nav></div></header>'

describe('the name and the role in the top bar', () => {
	beforeEach(() => {
		document.body.innerHTML = BAR
	})

	afterEach(() => {
		document.body.innerHTML = ''
		delete global.OCP
	})

	it('puts the initials, the name and the role first in the account menu, hidden from assistive technology', async () => {
		installState({ name: 'Pieter Jansen', role: 'Woo-coördinator' })
		await loadScript()

		const chip = document.querySelector('#user-menu > .thematiq-user-chip')
		expect(chip).not.toBeNull()
		expect(document.getElementById('user-menu').firstElementChild).toBe(chip)
		expect(chip.getAttribute('aria-hidden')).toBe('true')
		expect(chip.querySelector('.thematiq-user-chip__avatar').textContent).toBe(
			'PJ',
		)
		expect(chip.querySelector('.thematiq-user-chip__name').textContent).toBe(
			'Pieter Jansen',
		)
		expect(chip.querySelector('.thematiq-user-chip__role').textContent).toBe(
			'Woo-coördinator',
		)
		expect(
			document
				.getElementById('header')
				.hasAttribute('data-thematiq-user-chip'),
		).toBe(true)
		// The real menu button stays, with its own name.
		expect(
			document
				.querySelector('#user-menu .header-menu__trigger')
				.getAttribute('aria-label'),
		).toBe('Settings menu')
	})

	it('shows the name alone when the profile names no role', async () => {
		installState({ name: 'admin', role: '' })
		await loadScript()

		expect(
			document.querySelector('.thematiq-user-chip__avatar').textContent,
		).toBe('A')
		expect(document.querySelector('.thematiq-user-chip__role')).toBeNull()
		expect(
			document
				.querySelector('#user-menu .header-menu__trigger')
				.getAttribute('title'),
		).toBe('admin')
	})

	it("carries the full name and role as the menu button's title, for a label the sheet cuts at 150px", async () => {
		installState({
			name: 'Ellen Vink',
			role: 'Kantoor en personeelszaken',
		})
		await loadScript()

		expect(
			document
				.querySelector('#user-menu .header-menu__trigger')
				.getAttribute('title'),
		).toBe('Ellen Vink, Kantoor en personeelszaken')
		// The button keeps its own accessible name.
		expect(
			document
				.querySelector('#user-menu .header-menu__trigger')
				.getAttribute('aria-label'),
		).toBe('Settings menu')
	})

	it('writes the name as text, never as markup', async () => {
		installState({
			name: '<img src=x onerror=alert(1)> Jansen',
			role: '<b>role</b>',
		})
		await loadScript()

		expect(document.querySelector('.thematiq-user-chip img')).toBeNull()
		expect(document.querySelector('.thematiq-user-chip b')).toBeNull()
		expect(document.querySelector('.thematiq-user-chip__role').textContent).toBe(
			'<b>role</b>',
		)
	})

	it('shows an uploaded picture instead of the initials (thematiq#3545)', async () => {
		window.oc_userconfig = { avatar: { version: 7 } }
		installState({
			name: 'Pieter Jansen',
			role: '',
			avatar: '/index.php/avatar/pieter/128',
		})
		await loadScript()

		const avatar = document.querySelector('.thematiq-user-chip__avatar')
		const img = avatar.querySelector('img.thematiq-user-chip__photo')
		expect(img).not.toBeNull()
		expect(img.getAttribute('src')).toBe('/index.php/avatar/pieter/128?v=7')
		expect(img.getAttribute('alt')).toBe('')
		expect(avatar.classList.contains('thematiq-user-chip__avatar--photo')).toBe(
			true,
		)
		expect(avatar.textContent).toBe('')
		// Pinned to the hexagon's box, not centred by the flex row.
		expect(avatar.style.position).toBe('relative')
		expect(img.style.position).toBe('absolute')
		delete window.oc_userconfig
	})

	it('falls back to the initials when the picture does not load', async () => {
		installState({
			name: 'Pieter Jansen',
			role: '',
			avatar: '/index.php/avatar/pieter/128',
		})
		await loadScript()

		const avatar = document.querySelector('.thematiq-user-chip__avatar')
		expect(avatar.querySelector('img').getAttribute('src')).toBe(
			'/index.php/avatar/pieter/128',
		)
		avatar.querySelector('img').dispatchEvent(new Event('error'))
		expect(avatar.querySelector('img')).toBeNull()
		expect(avatar.textContent).toBe('PJ')
		expect(avatar.classList.contains('thematiq-user-chip__avatar--photo')).toBe(
			false,
		)
	})

	it('keeps the initials for a generated avatar (no picture URL)', async () => {
		installState({ name: 'Pieter Jansen', role: '', avatar: '' })
		await loadScript()

		const avatar = document.querySelector('.thematiq-user-chip__avatar')
		expect(avatar.querySelector('img')).toBeNull()
		expect(avatar.textContent).toBe('PJ')
	})

	it('sizes the picture to fill the avatar shape', async () => {
		installState({ name: 'Pieter Jansen', role: '', avatar: '/a/p/128' })
		await loadScript()

		const avatar = document.querySelector('.thematiq-user-chip__avatar')
		const img = avatar.querySelector('img')
		expect(img.style.width).toBe('100%')
		expect(img.style.height).toBe('100%')
		expect(img.style.objectFit).toBe('cover')
		expect(avatar.style.overflow).toBe('hidden')
	})

	it('leaves the bar alone without a person or without an account menu', async () => {
		installState(undefined)
		await loadScript()
		expect(document.querySelector('.thematiq-user-chip')).toBeNull()
		expect(
			document
				.getElementById('header')
				.hasAttribute('data-thematiq-user-chip'),
		).toBe(false)

		document.body.innerHTML = '<header id="header"></header>'
		installState({ name: 'Pieter Jansen', role: '' })
		await loadScript()
		expect(
			document
				.getElementById('header')
				.hasAttribute('data-thematiq-user-chip'),
		).toBe(false)
	})

	it('puts the label back when the account menu re-renders without it', async () => {
		installState({ name: 'Pieter Jansen', role: 'Woo-coördinator' })
		await loadScript()

		document.querySelector('.thematiq-user-chip').remove()
		await new Promise((resolve) => setTimeout(resolve, 0))
		expect(
			document.querySelectorAll('#user-menu > .thematiq-user-chip'),
		).toHaveLength(1)
	})
})

describe('the workplace bar sheet', () => {
	const rules = []
	postcss.parse(read('css/header-workplace.css')).walkRules((rule) => {
		const decls = {}
		rule.walkDecls((decl) => {
			decls[decl.prop] = decl.value
		})
		rules.push({
			selector: rule.selector.replace(/\s+/g, ' '),
			decls,
			node: rule,
		})
	})

	it('hides the avatar and stretches the menu button only once the label is there', () => {
		const touching = rules.filter((rule) =>
			/account-menu__avatar|#user-menu > \.header-menu__trigger/.test(
				rule.selector,
			),
		)
		expect(touching.length).toBeGreaterThan(0)
		for (const rule of touching) {
			for (const selector of postcss.list.comma(rule.selector)) {
				expect(selector, selector).toContain(
					'#header[data-thematiq-user-chip]',
				)
			}
		}
	})

	it('writes no colour literal: every colour reads a token or a Nextcloud variable', () => {
		const literal = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i
		for (const rule of rules) {
			for (const [prop, value] of Object.entries(rule.decls)) {
				if (/color|background|fill|stroke|border/.test(prop)) {
					expect(
						literal.test(value),
						`${rule.selector} { ${prop}: ${value} }`,
					).toBe(false)
				}
			}
		}
	})

	it('never reaches the login page', () => {
		// A nested rule is guarded by the rule it sits in.
		const guarded = (rule) => {
			for (let node = rule.node.parent; node; node = node.parent) {
				if (node.type === 'rule') {
					return true
				}
			}
			return false
		}
		for (const rule of rules) {
			if (guarded(rule)) {
				continue
			}
			for (const selector of postcss.list.comma(rule.selector)) {
				expect(
					/body:not\(#body-login\)|#header \.thematiq-user-chip/.test(
						selector,
					),
					selector,
				).toBe(true)
			}
		}
	})
})

describe('the Replay walkthrough entry in the account menu', () => {
	const MENU =
		'<header id="header"><div class="header-end">'
		+ '<nav id="user-menu" class="header-menu account-menu">'
		+ '<button class="header-menu__trigger" aria-expanded="true"></button>'
		+ '<div id="header-menu-user-menu"><ul class="account-menu__list">'
		+ '<li class="list-item__wrapper account-menu-entry" data-v-1=""><div class="list-item"><a id="settings" href="/settings/user"><img src="/x.svg"><div class="list-item-content__main"><div class="list-item-content__name">Personal settings</div></div></a></div></li>'
		+ '<li class="list-item__wrapper account-menu-entry" data-v-1=""><div class="list-item"><a id="help" href="/settings/help" target="_self"><img src="/h.svg"><div class="list-item-content__main"><div class="list-item-content__name">Help &amp; privacy</div></div></a></div></li>'
		+ '<li class="list-item__wrapper account-menu-entry" data-v-1=""><div class="list-item"><a id="logout" href="/logout"><div class="list-item-content__main"><div class="list-item-content__name">Log out</div></div></a></div></li>'
		+ '</ul></div></nav></div></header>'

	function menuState(walkthrough) {
		global.OCP = {
			InitialState: {
				loadState: (app, key, fallback) =>
					app === 'thematiq' && key === 'app-menu'
						? { walkthrough }
						: fallback,
			},
		}
	}

	const names = () =>
		Array.from(document.querySelectorAll('#header-menu-user-menu li')).map(
			(li) => li.textContent.trim(),
		)

	afterEach(() => {
		document.body.innerHTML = ''
		delete global.OCP
		delete window.thematiqAppMenuReplay
	})

	it('puts the entry directly under Help, looking like its neighbours, and starts the tour', async () => {
		document.body.innerHTML = MENU
		menuState({ replayLabel: 'Replay walkthrough' })
		window.thematiqAppMenuReplay = vi.fn()
		await loadScript()
		expect(names()).toEqual([
			'Personal settings',
			'Help & privacy',
			'Replay walkthrough',
			'Log out',
		])
		const entry = document.getElementById('thematiq-replay-walkthrough')
		expect(entry.closest('li').getAttribute('data-v-1')).toBe('')
		expect(entry.querySelector('img')).toBeNull()
		entry.click()
		expect(window.thematiqAppMenuReplay).toHaveBeenCalledTimes(1)
		expect(
			document
				.querySelector('#user-menu .header-menu__trigger')
				.getAttribute('aria-expanded'),
		).toBe('true')
	})

	it('puts the entry last when Help is not there, and back after a re-render', async () => {
		document.body.innerHTML = MENU
		document.getElementById('help').closest('li').remove()
		menuState({ replayLabel: 'Replay walkthrough' })
		await loadScript()
		expect(names()).toEqual([
			'Personal settings',
			'Log out',
			'Replay walkthrough',
		])
		document.querySelector('#thematiq-replay-walkthrough').closest('li').remove()
		await new Promise((resolve) => setTimeout(resolve, 0))
		expect(names()).toContain('Replay walkthrough')
	})

	// @spec openspec/specs/apps-menu-walkthrough/spec.md#scenario-the-classic-style-has-no-tour-entry
	it('draws no entry without the tour state (the classic style)', async () => {
		document.body.innerHTML = MENU
		menuState(undefined)
		await loadScript()
		expect(document.getElementById('thematiq-replay-walkthrough')).toBeNull()
	})
})

// @spec openspec/specs/workplace-layout/spec.md
describe("a header menu's popup state (axe aria-allowed-attr)", () => {
	const SEARCH =
		'<header id="header"><search class="unified-search-input--mobile">'
		+ '<div class="header-menu" aria-haspopup="dialog" aria-expanded="false">'
		+ '<button type="button" class="header-menu__trigger" aria-label="Search"></button>'
		+ '</div></search></header>'

	afterEach(() => {
		document.body.innerHTML = ''
		delete global.OCP
	})

	it('moves aria-haspopup and aria-expanded from the div to its button', async () => {
		document.body.innerHTML = SEARCH
		await loadScript()
		const menu = document.querySelector('.header-menu')
		const trigger = menu.querySelector('.header-menu__trigger')
		expect(menu.hasAttribute('aria-haspopup')).toBe(false)
		expect(menu.hasAttribute('aria-expanded')).toBe(false)
		expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
		expect(trigger.getAttribute('aria-expanded')).toBe('false')
	})

	it('follows the menu when it opens and writes the state on the div again', async () => {
		document.body.innerHTML = SEARCH
		await loadScript()
		const menu = document.querySelector('.header-menu')
		menu.setAttribute('aria-expanded', 'true')
		await new Promise((resolve) => setTimeout(resolve, 0))
		expect(menu.hasAttribute('aria-expanded')).toBe(false)
		expect(
			menu
				.querySelector('.header-menu__trigger')
				.getAttribute('aria-expanded'),
		).toBe('true')
	})

	it('leaves a menu with its own role alone', async () => {
		document.body.innerHTML = SEARCH.replace(
			'class="header-menu"',
			'class="header-menu" role="combobox"',
		)
		await loadScript()
		expect(
			document.querySelector('.header-menu').getAttribute('aria-haspopup'),
		).toBe('dialog')
	})
})
