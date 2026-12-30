/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/navigation-collapse.js: the button that collapses an app's
 * navigation to icons, for every app, remembered per browser.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-person-collapses-the-app-navigation-to-icons
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const NAVIGATION = `
	<div class="app-navigation">
		<nav id="app-navigation-vue" class="app-navigation__content">
			<ul>
				<li class="app-navigation-entry-wrapper"><a id="files" class="app-navigation-entry-link" href="/files" title="All files"><span class="app-navigation-entry__name">All files</span></a></li>
				<li class="app-navigation-entry-wrapper app-navigation-entry--collapsible"><a id="shares" class="app-navigation-entry-link" href="/shares">Shares</a></li>
				<li class="app-navigation-entry-wrapper app-navigation-entry--collapsible"><a id="data" class="app-navigation-entry-link" href="#">Data</a></li>
			</ul>
			<button id="new"><span class="button-vue__text"> New case</span></button>
			<div class="_container_a1"><div class="_header_b2"><button id="settings">Settings</button></div><div class="_content_c3"></div></div>
		</nav>
	</div>`

const listeners = []
const root = document.documentElement
const button = () => document.querySelector('.thematiq-nav-collapse')
const collapsed = () => root.getAttribute('data-thematiq-navigation') === 'collapsed'
const load = () => import('../../js/navigation-collapse.js?t=' + Math.random())
const settle = () => new Promise((resolve) => setTimeout(resolve, 40))

beforeEach(() => {
	vi.stubGlobal('t', (app, text) => text)
	for (const target of [document, window]) {
		const add = target.addEventListener.bind(target)
		vi.spyOn(target, 'addEventListener').mockImplementation(
			(type, fn, options) => {
				listeners.push([target, type, fn, options])
				add(type, fn, options)
			},
		)
	}
	document.body.innerHTML = NAVIGATION
})

afterEach(() => {
	listeners
		.splice(0)
		.forEach(([target, type, fn, options]) =>
			target.removeEventListener(type, fn, options),
		)
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
	window.localStorage.clear()
	root.removeAttribute('data-thematiq-navigation')
	document.body.innerHTML = ''
})

describe('the button that collapses the navigation', () => {
	it('collapses, says so on the button and remembers it', async () => {
		await load()
		expect(button().getAttribute('aria-expanded')).toBe('true')
		expect(button().getAttribute('aria-label')).toBe('Collapse menu')

		button().click()
		expect(collapsed()).toBe(true)
		expect(button().getAttribute('aria-expanded')).toBe('false')
		expect(button().getAttribute('aria-label')).toBe('Expand menu')
		expect(window.localStorage.getItem('thematiq-navigation')).toBe('collapsed')

		button().click()
		expect(collapsed()).toBe(false)
		expect(window.localStorage.getItem('thematiq-navigation')).toBe(null)
	})

	it('is collapsed before the app draws its navigation', async () => {
		document.body.innerHTML = ''
		window.localStorage.setItem('thematiq-navigation', 'collapsed')
		await load()
		expect(collapsed()).toBe(true)
		expect(button()).toBe(null)

		document.body.innerHTML = NAVIGATION
		await settle()
		expect(document.querySelectorAll('.thematiq-nav-collapse')).toHaveLength(1)
		expect(button().getAttribute('aria-expanded')).toBe('false')
	})

	it('draws nothing on a page without an app navigation', async () => {
		document.body.innerHTML = '<div class="app-navigation"></div>'
		await load()
		expect(button()).toBe(null)
	})

	it('opens first for an entry that only unfolds others and for the settings', async () => {
		await load()
		for (const [id, opens] of [
			['files', false],
			['shares', false],
			['new', false],
			['data', true],
			['settings', true],
		]) {
			root.setAttribute('data-thematiq-navigation', 'collapsed')
			const control = document.getElementById(id)
			control.addEventListener('click', (event) => event.preventDefault())
			control.click()
			expect(collapsed(), id).toBe(!opens)
		}
	})

	it('names a button by its text while collapsed', async () => {
		await load()
		const control = document.getElementById('new')
		const over = () =>
			control.dispatchEvent(new Event('pointerover', { bubbles: true }))
		over()
		expect(control.title).toBe('')
		button().click()
		over()
		expect(control.title).toBe('New case')
	})

	it('follows another tab of the browser', async () => {
		await load()
		window.dispatchEvent(
			new StorageEvent('storage', {
				key: 'thematiq-navigation',
				newValue: 'collapsed',
			}),
		)
		expect(collapsed()).toBe(true)
		expect(button().getAttribute('aria-expanded')).toBe('false')
	})
})
