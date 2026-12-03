/**
 * @vitest-environment jsdom
 *
 * The login grid editor's widget form and preview (#2544): fields that fill their column, a date
 * field for the dates, a destructive Remove widget, and a placeholder for an empty widget.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick } from 'vue'

vi.mock(
	'@conduction/nextcloud-vue/dist/esm/components/CnWidgetGrid/CnWidgetGrid.vue.js',
	() => ({
		// The grid without GridStack: each widget through the registry, as CnWidgetGrid resolves it.
		default: {
			props: { widgets: Array, registry: Object },
			render() {
				return h(
					'div',
					{ class: 'grid' },
					this.widgets.map((w) =>
						h('div', { class: 'grid-stack-item-content' }, [
							h(this.registry[w.widgetKey], w.props),
						]),
					),
				)
			},
		},
	}),
)
vi.mock('gridstack/dist/gridstack.min.css', () => ({}))
vi.mock('../../src/loginGridEditor.css', () => ({}))

const css = readFileSync(resolve(__dirname, '../../src/loginGridEditor.css'), 'utf8')

let editor
let app
let root

beforeAll(async () => {
	window.__THEMATIQ_LOGIN_GRID_EDITOR_TEST__ = true
	editor = await import('../../src/loginGridEditor.js')
})

afterEach(() => {
	app?.unmount()
	root?.remove()
	app = undefined
})

/**
 * Mount a component on a fresh element.
 *
 * @param {object} component The component.
 * @return {HTMLElement} The element.
 */
function mount(component) {
	root = document.createElement('div')
	document.body.appendChild(root)
	app = createApp(component)
	app.mount(root)
	return root
}

/**
 * The editor with these widgets, mounted.
 *
 * @param {Array<object>} widgets The widgets.
 * @return {HTMLElement} The element.
 */
function mountEditor(widgets) {
	const state = editor.createEditor('kvk')
	state.widgets = widgets
	return mount(editor.editorComponent(state))
}

describe('login grid editor form', () => {
	it('shows a placeholder for a widget without content, and hides it once there is content', async () => {
		const el = mountEditor([
			{
				id: 'text-1',
				widgetKey: 'login-text',
				gridX: 0,
				gridY: 0,
				gridWidth: 12,
				gridHeight: 1,
				props: {},
			},
		])

		let preview = el.querySelector('.thematiq-login-editor__preview')
		expect(
			preview.firstElementChild.classList.contains(
				'thematiq-login-editor__placeholder',
			),
		).toBe(true)
		expect(preview.firstElementChild.textContent).toContain('Text or news')

		el.querySelector('#thematiq-login-editor-0-markdown-nl').value = 'Hallo'
		el.querySelector('#thematiq-login-editor-0-markdown-nl').dispatchEvent(
			new Event('input'),
		)
		await nextTick()

		preview = el.querySelector('.thematiq-login-editor__preview')
		expect(
			preview.firstElementChild.classList.contains('thematiq-login-widget'),
		).toBe(true)
		expect(
			preview.lastElementChild.classList.contains(
				'thematiq-login-editor__placeholder',
			),
		).toBe(true)
		// The stylesheet shows the placeholder only while it is the first element.
		expect(css).toMatch(
			/\.thematiq-login-editor__placeholder:not\(:first-child\)\s*\{\s*display:\s*none;/,
		)
	})

	it('labels every field once, translated fields as a group, and keeps the dates as date fields', () => {
		const el = mountEditor([
			{
				id: 'notice-1',
				widgetKey: 'login-notice',
				gridX: 0,
				gridY: 0,
				gridWidth: 12,
				gridHeight: 1,
				props: {},
			},
			{
				id: 'links-1',
				widgetKey: 'login-links',
				gridX: 0,
				gridY: 1,
				gridWidth: 12,
				gridHeight: 1,
				props: { links: [{}] },
			},
		])

		expect(el.querySelectorAll('label label')).toHaveLength(0)
		const group = el.querySelector(
			'[role="group"][aria-labelledby="thematiq-login-editor-0-title-label"]',
		)
		expect(group).not.toBeNull()
		expect(
			el.querySelector('#thematiq-login-editor-0-title-label').textContent,
		).toBe('Title')
		expect(
			[...group.querySelectorAll('input')].map((input) => input.id),
		).toEqual([
			'thematiq-login-editor-0-title-nl',
			'thematiq-login-editor-0-title-en',
		])
		expect(el.querySelector('#thematiq-login-editor-0-from').type).toBe('date')
		expect(el.querySelector('#thematiq-login-editor-0-until').type).toBe('date')
		expect(
			el.querySelector(
				'[aria-labelledby="thematiq-login-editor-1-links-0-label-label"]',
			),
		).not.toBeNull()
	})

	it('draws Remove widget as a destructive button of its own size', () => {
		const el = mountEditor([
			{
				id: 'text-1',
				widgetKey: 'login-text',
				gridX: 0,
				gridY: 0,
				gridWidth: 12,
				gridHeight: 1,
				props: {},
			},
		])

		const remove = el.querySelector('.thematiq-login-editor__remove')
		expect(remove.textContent).toBe('Remove widget')
		expect(css).toMatch(
			/\.thematiq-login-editor__remove\s*\{[^}]*justify-self:\s*start;[^}]*width:\s*auto;/,
		)
		expect(css).toMatch(
			/button\.button\.thematiq-login-editor__remove:not\(\.primary\)\s*\{[^}]*color:\s*var\(--color-error-text/,
		)
	})

	it("lets the inputs fill their column instead of Nextcloud's fixed 130px", () => {
		expect(css).toMatch(
			/\.thematiq-login-editor__widget input,\s*\.thematiq-login-editor__widget select,\s*\.thematiq-login-editor__widget textarea\s*\{[^}]*width:\s*100%;/,
		)
		expect(css).toMatch(
			/\.thematiq-login-editor__widget,\s*\.thematiq-login-editor__languages\s*\{[^}]*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\);/,
		)
	})

	it("draws the date fields as the page's other date fields", () => {
		const date = /input\[type='date'\]\s*\{([^}]*)\}/.exec(css)[1]
		expect(date).toMatch(/height:\s*40px;/)
		expect(date).toMatch(
			/border:\s*1px solid var\(--color-border-maxcontrast\);/,
		)
		expect(date).toMatch(/border-radius:\s*8px;/)
	})
})
