/**
 * @vitest-environment jsdom
 *
 * The login grid editor (src/loginGridEditor.js, change login-widget-grid 9c): texts per language,
 * new widgets on a free row, the preview in one language, and save/reset through the admin
 * endpoint with the refused fields shown per widget.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

vi.mock(
	'@conduction/nextcloud-vue/dist/esm/components/CnWidgetGrid/builtInWidgets.js',
	() => import('../../src/loginGrid/noBuiltInWidgets.js'),
)
vi.mock(
	'vue-material-design-icons/AlertCircleOutline.vue',
	() => import('../../src/icons/AlertCircleOutline.js'),
)
vi.mock('gridstack/dist/gridstack.min.css', () => ({}))
vi.mock('../../src/loginGridEditor.css', () => ({}))

let editor

beforeAll(async () => {
	window.__THEMATIQ_LOGIN_GRID_EDITOR_TEST__ = true
	editor = await import('../../src/loginGridEditor.js')
})

afterEach(() => {
	vi.unstubAllGlobals()
})

/**
 * A fetch that answers each call with the next of these.
 *
 * @param {Array<{status: number, data: object}>} answers The answers.
 * @return {Function} The mock.
 */
function answering(answers) {
	const calls = []
	const fetch = vi.fn(async (url, init) => {
		calls.push({
			url,
			method: init.method,
			body: init.body ? JSON.parse(init.body) : undefined,
		})
		const next = answers.shift()
		return { status: next.status, json: async () => next.data }
	})
	fetch.calls = calls
	vi.stubGlobal('fetch', fetch)
	return fetch
}

describe('login grid editor', () => {
	it('keeps texts per language', () => {
		expect(editor.inLanguage('Overal', 'en')).toBe('Overal')
		expect(editor.inLanguage({ nl: 'Hallo' }, 'en')).toBe('')
		expect(editor.withLanguage('Overal', 'en', 'Everywhere')).toEqual({
			nl: 'Overal',
			en: 'Everywhere',
		})
		expect(
			editor.previewProps(
				{
					title: { nl: 'Nieuws', en: 'News' },
					links: [{ label: { nl: 'Hulp' }, url: '/help' }],
				},
				'nl',
			),
		).toEqual({ title: 'Nieuws', links: [{ label: 'Hulp', url: '/help' }] })
	})

	it('adds a widget under the others with a free id', () => {
		const widgets = [
			{
				id: 'text-1',
				widgetKey: 'login-text',
				gridX: 0,
				gridY: 0,
				gridWidth: 12,
				gridHeight: 2,
			},
		]
		expect(editor.newWidget('login-text', widgets)).toMatchObject({
			id: 'text-2',
			gridY: 2,
			gridWidth: 12,
		})
	})

	it('loads the override, saves the grid, and shows refused fields per widget', async () => {
		const fetch = answering([
			{
				status: 200,
				data: {
					default: { widgets: [] },
					override: {
						formSide: 'end',
						widgets: [
							{
								id: 'links-1',
								widgetKey: 'login-links',
								gridX: 0,
								gridY: 0,
								gridWidth: 12,
								gridHeight: 1,
								props: {},
							},
						],
					},
				},
			},
			{
				status: 400,
				data: {
					errors: [
						{ path: 'widgets[0].props.links[0].url', reason: 'address' },
					],
				},
			},
		])
		const state = editor.createEditor('kvk')

		await state.load('kvk')
		await state.save()

		expect(state.formSide).toBe('end')
		expect(state.hasOverride).toBe(true)
		expect(fetch.calls[1]).toMatchObject({
			method: 'PUT',
			body: { grid: { formSide: 'end' } },
		})
		expect(fetch.calls[1].url).toContain('/settings/login-grid/kvk')
		expect(state.errorsFor(0)).toHaveLength(1)
		expect(state.errorsFor(1)).toHaveLength(0)
	})

	it('reads nothing while its panel is closed, then the sets and the grid once it opens', async () => {
		vi.resetModules()
		await import('../../js/lib/whenShown.js?t=' + Math.random())
		window.OCP = {
			InitialState: {
				loadState: (app, key, fallback) =>
					app === 'thematiq' && key === 'currentTokenSet'
						? 'kvk'
						: fallback,
			},
		}
		document.body.innerHTML =
			'<section data-thematiq-panel="layout" hidden><div id="thematiq-login-grid-editor"></div></section>'
		const fetch = answering([
			{ status: 200, data: { tokenSets: [{ id: 'kvk', name: 'KVK' }] } },
			{ status: 200, data: { default: { widgets: [] }, override: null } },
		])
		const mounted = editor.mountEditor()
		for (let i = 0; i < 4; i++) {
			await new Promise((resolve) => setTimeout(resolve, 0))
		}
		expect(fetch.calls).toHaveLength(0)

		document.querySelector('section').hidden = false
		await mounted
		expect(fetch.calls.map((call) => call.url)).toEqual([
			expect.stringContaining('/api/token-sets'),
			expect.stringContaining('/settings/login-grid/kvk'),
		])
		delete window.ThematiqWhenShown
		delete window.OCP
		document.body.innerHTML = ''
	})
})
