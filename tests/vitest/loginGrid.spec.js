/**
 * @vitest-environment jsdom
 *
 * The login page's widget grid (src/loginGrid.js): the panel beside the form holds nextcloud-vue's
 * CnWidgetGrid in its public host mode, with thematiq's public login widgets. Only those mount;
 * every value is text.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

// The two swaps webpack.login-grid.config.js makes: no built-in widgets, the icon as a render function.
vi.mock(
	'@conduction/nextcloud-vue/dist/esm/components/CnWidgetGrid/builtInWidgets.js',
	() => import('../../src/loginGrid/noBuiltInWidgets.js'),
)
vi.mock(
	'vue-material-design-icons/AlertCircleOutline.vue',
	() => import('../../src/icons/AlertCircleOutline.js'),
)

let grid

beforeAll(async () => {
	window.__THEMATIQ_LOGIN_GRID_TEST__ = true
	grid = await import('../../src/loginGrid.js')
})

afterEach(() => {
	document.body.innerHTML = ''
	document.body.removeAttribute('data-thematiq-login-aside')
	document.body.removeAttribute('data-thematiq-login-grid')
	delete window.OCP
})

const KVK = {
	formSide: 'start',
	widgets: [
		{
			id: 'figures',
			widgetKey: 'login-figures',
			gridX: 0,
			gridY: 0,
			gridWidth: 12,
			gridHeight: 1,
			props: {
				figures: [
					{
						label: 'Vandaag',
						value: '1.248',
						caption: 'nieuwe inschrijvingen',
					},
					{ value: '1,6 dag' },
				],
			},
		},
		{
			id: 'feature',
			widgetKey: 'login-feature',
			gridX: 0,
			gridY: 1,
			gridWidth: 12,
			gridHeight: 1,
			props: {
				eyebrow: 'Werkplek',
				title: 'Alles op één plek',
				text: 'Zaken en registers',
			},
		},
	],
}

describe('login grid', () => {
	it('reads the grid from the login copy, and nothing without widgets', () => {
		const win = (copy) => ({
			OCP: {
				InitialState: {
					loadState: (app, key) =>
						app === 'thematiq' && key === 'login-copy' ? copy : null,
				},
			},
		})
		expect(grid.readGrid(win({ grid: KVK }))).toEqual(KVK)
		expect(grid.readGrid(win({ grid: { widgets: [] } }))).toBeNull()
		expect(grid.readGrid(win({ title: 'Inloggen' }))).toBeNull()
		expect(grid.readGrid({})).toBeNull()
	})

	it('draws the panel once, with the aside markup, and marks the page', async () => {
		const app = grid.mountLoginGrid(KVK)
		await nextTick()

		expect(grid.mountLoginGrid(KVK)).toBeNull()
		expect(document.querySelectorAll('aside.thematiq-login-aside')).toHaveLength(
			1,
		)
		expect(document.body.hasAttribute('data-thematiq-login-aside')).toBe(true)
		expect(document.body.getAttribute('data-thematiq-login-grid')).toBe('start')
		const cards = document.querySelectorAll(
			'.thematiq-login-grid .cn-grid__item .thematiq-login-aside__figure',
		)
		expect(cards).toHaveLength(2)
		expect(
			cards[0].querySelector('.thematiq-login-aside__value').textContent,
		).toBe('1.248')
		expect(
			document.querySelector(
				'.thematiq-login-aside__feature .thematiq-login-aside__title',
			).textContent,
		).toBe('Alles op één plek')
		app.unmount()
	})

	it('mounts only the public login widgets, and writes markup as text', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
		const app = grid.mountLoginGrid({
			formSide: 'end',
			widgets: [
				{
					id: 'x',
					widgetKey: 'login-feature',
					gridX: 0,
					gridY: 0,
					gridWidth: 12,
					gridHeight: 1,
					props: { title: '<img src=x onerror=alert(1)>' },
				},
				{
					id: 'y',
					widgetKey: 'markdown',
					gridX: 0,
					gridY: 1,
					gridWidth: 12,
					gridHeight: 1,
					props: { content: { markdown: '# Hoi' } },
				},
			],
		})
		await nextTick()

		expect(document.body.getAttribute('data-thematiq-login-grid')).toBe('end')
		expect(
			document.querySelector('.thematiq-login-aside__title').textContent,
		).toBe('<img src=x onerror=alert(1)>')
		expect(document.querySelector('.thematiq-login-aside img')).toBeNull()
		expect(document.querySelector('.cn-markdown-widget')).toBeNull()
		app.unmount()
		warn.mockRestore()
	})
})
