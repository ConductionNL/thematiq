/**
 * @vitest-environment jsdom
 *
 * A person collapses the app navigation to a column of icons: js/navigation-collapse.js draws
 * one button on every NcAppNavigation, keeps the choice per browser, and the sheet keeps the
 * column at 68 px under the pointer.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/navigation-collapse/specs/workplace-layout/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const ATTR = 'data-thematiq-navigation'
const KEY = 'thematiq-navigation'

const NAVIGATION =
	'<div class="app-navigation"><div id="app-navigation-vue">'
	+ '<ul><li class="app-navigation-entry--collapsible"><a class="app-navigation-entry-link">'
	+ '<span class="app-navigation-entry__name">Folders</span></a></li>'
	+ '<li><a href="/apps/files" class="app-navigation-entry-link">'
	+ '<span class="app-navigation-entry__name">All files</span></a></li></ul>'
	+ '<div id="app-settings"><div id="app-settings__header"><button>Settings</button></div></div>'
	+ '</div></div>'

const flush = () => new Promise((resolve) => setTimeout(resolve, 30))
const button = () => document.querySelector('.thematiq-nav-collapse')

async function load(width = 1440) {
	window.innerWidth = width
	vi.resetModules()
	await import('../../js/navigation-collapse.js?t=' + Math.random())
	await flush()
}

describe('the collapse button', () => {
	beforeEach(() => {
		window.t = (app, text) => (text === 'Expand menu' ? 'Menu uitklappen' : text === 'Collapse menu' ? 'Menu inklappen' : text)
		window.localStorage.clear()
		document.documentElement.removeAttribute(ATTR)
		document.body.innerHTML = NAVIGATION
	})

	afterEach(() => {
		document.body.innerHTML = ''
		document.documentElement.removeAttribute(ATTR)
		delete window.t
	})

	it('collapses, says so on the button and remembers it', async () => {
		await load()
		expect(button().getAttribute('aria-controls')).toBe('app-navigation-vue')
		expect(button().getAttribute('aria-expanded')).toBe('true')
		expect(button().getAttribute('title')).toBe('Menu inklappen')

		button().click()

		expect(document.documentElement.getAttribute(ATTR)).toBe('collapsed')
		expect(window.localStorage.getItem(KEY)).toBe('collapsed')
		expect(button().getAttribute('aria-expanded')).toBe('false')
		expect(button().getAttribute('aria-label')).toBe('Menu uitklappen')

		button().click()

		expect(document.documentElement.hasAttribute(ATTR)).toBe(false)
		expect(window.localStorage.getItem(KEY)).toBeNull()
	})

	it('is collapsed before the app draws its navigation', async () => {
		window.localStorage.setItem(KEY, 'collapsed')
		document.body.innerHTML = ''

		await load()
		expect(document.documentElement.getAttribute(ATTR)).toBe('collapsed')
		expect(button()).toBeNull()

		document.body.innerHTML = NAVIGATION
		await flush()

		expect(button().getAttribute('aria-expanded')).toBe('false')
	})

	it('opens first for an entry that only unfolds others and for the settings', async () => {
		window.localStorage.setItem(KEY, 'collapsed')
		await load()

		document.querySelector('[href="/apps/files"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))
		expect(document.documentElement.getAttribute(ATTR)).toBe('collapsed')

		document.querySelector('.app-navigation-entry--collapsible a').dispatchEvent(new MouseEvent('click', { bubbles: true }))
		expect(document.documentElement.hasAttribute(ATTR)).toBe(false)

		button().click()
		document.querySelector('#app-settings__header button').dispatchEvent(new MouseEvent('click', { bubbles: true }))
		expect(document.documentElement.hasAttribute(ATTR)).toBe(false)
		expect(window.localStorage.getItem(KEY)).toBeNull()
	})

	it('keeps the names for assistive technology and gives a tooltip', async () => {
		window.localStorage.setItem(KEY, 'collapsed')
		await load()

		const link = document.querySelector('[href="/apps/files"]')
		link.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))

		expect(link.getAttribute('title')).toBe('All files')
		expect(link.querySelector('.app-navigation-entry__name').textContent).toBe('All files')
	})

	it('follows a change made in another tab', async () => {
		await load()

		window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: 'collapsed' }))
		expect(document.documentElement.getAttribute(ATTR)).toBe('collapsed')
		expect(button().getAttribute('aria-expanded')).toBe('false')

		window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: null }))
		expect(document.documentElement.hasAttribute(ATTR)).toBe(false)
	})

	it('draws no button below 1024 px', async () => {
		await load(800)

		expect(button()).toBeNull()
	})
})

describe('the collapse sheet', () => {
	const css = fs.readFileSync(path.join(ROOT, 'css/navigation-collapse.css'), 'utf8')

	it('stays collapsed under the pointer while Mail folds its own rail', () => {
		const rule = css.slice(css.indexOf(":root[data-thematiq-navigation='collapsed'] .app-navigation:has"))
		const block = rule.slice(0, rule.indexOf('}'))

		expect(block).toContain('--thematiq-rail: 0 !important')
		expect(block).toContain('--thematiq-rail-armed: 0 !important')
		expect(block).toContain('width: 68px !important')
	})
})
