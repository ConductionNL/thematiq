/**
 * @vitest-environment jsdom
 *
 * Navigation collapse: js/navigation-collapse.js folds the app navigation to a
 * column of icons, keeps the choice per browser, follows other tabs, opens on a
 * click on the settings, and leaves a narrow window to Nextcloud's own panel.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const ATTR = 'data-thematiq-nav-collapsed'
const KEY = 'thematiq.navigation.collapsed'

const page = () => {
	document.body.innerHTML
		= '<nav id="app-navigation-vue" class="app-navigation">'
		+ '<ul><li><a href="#">Files</a></li></ul>'
		+ '<div class="app-navigation__settings"><button id="settings">Settings</button></div>'
		+ '</nav>'
}

function viewport(wide) {
	window.matchMedia = vi.fn(() => ({
		matches: wide,
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
	}))
}

async function load(wide = true) {
	viewport(wide)
	vi.resetModules()
	await import('../../js/navigation-collapse.js?t=' + Math.random())
}

beforeEach(() => {
	window.localStorage.clear()
	document.documentElement.removeAttribute(ATTR)
	// Observers of earlier loads see this page too: they must find a narrow window.
	viewport(false)
	page()
})

afterEach(() => {
	document.body.innerHTML = ''
})

describe('navigation collapse', () => {
	it('shows a button that says it is expanded', async () => {
		await load()
		const button = document.querySelector('.thematiq-nav-collapse')
		expect(button).not.toBeNull()
		expect(button.getAttribute('aria-expanded')).toBe('true')
		expect(button.getAttribute('aria-label')).toBe('Collapse menu')
	})

	it('collapses on a click and says Expand menu', async () => {
		await load()
		const button = document.querySelector('.thematiq-nav-collapse')
		button.click()
		expect(document.documentElement.getAttribute(ATTR)).toBe('1')
		expect(button.getAttribute('aria-expanded')).toBe('false')
		expect(button.getAttribute('aria-label')).toBe('Expand menu')
		expect(window.localStorage.getItem(KEY)).toBe('1')
	})

	it('draws the next page collapsed from the stored choice', async () => {
		window.localStorage.setItem(KEY, '1')
		await load()
		expect(document.documentElement.getAttribute(ATTR)).toBe('1')
	})

	it('opens when the settings are clicked', async () => {
		window.localStorage.setItem(KEY, '1')
		await load()
		document.getElementById('settings').click()
		expect(document.documentElement.getAttribute(ATTR)).toBeNull()
		expect(window.localStorage.getItem(KEY)).toBe('0')
	})

	it('follows another tab', async () => {
		await load()
		window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: '1' }))
		expect(document.documentElement.getAttribute(ATTR)).toBe('1')
		window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: '0' }))
		expect(document.documentElement.getAttribute(ATTR)).toBeNull()
	})

	it('leaves a narrow window to Nextcloud', async () => {
		window.localStorage.setItem(KEY, '1')
		await load(false)
		expect(document.querySelector('.thematiq-nav-collapse')).toBeNull()
		expect(document.documentElement.getAttribute(ATTR)).toBeNull()
	})
})
