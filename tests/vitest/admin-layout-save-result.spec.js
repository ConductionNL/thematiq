/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin.js: how saving the layout options ends. A stored
 * save says so with thematiq:layout-saved; a refusal names the refused option
 * by its label with a reason, and tells the Layout panel which control it was
 * with thematiq:layout-save-failed.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-navigation-width-is-an-admin-option
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import layerSwap from '../../js/lib/layerSwap.js'

const URL_LAYOUT = '/index.php/apps/thematiq/settings/layout'

let answer
let toast

/** Globals admin.js reads at load time; POST /settings/layout answers with `answer`. */
function installGlobals() {
	global.t = (app, text, vars) =>
		text.replace(/{(\w+)}/g, (match, key) =>
			vars && key in vars ? String(vars[key]) : match,
		)
	global.n = (app, singular, plural, count) => (count === 1 ? singular : plural)
	toast = vi.fn()
	global.OC = {
		generateUrl: (url) => '/index.php' + url,
		linkTo: (app, path) => path,
		filePath: (app, type, file) =>
			'/custom_apps/' + app + '/' + type + '/' + file,
		requestToken: 'test-token',
		Notification: { showTemporary: vi.fn() },
		dialogs: { confirm: vi.fn() },
	}
	global.OCP = {
		InitialState: { loadState: (app, key, fallback) => fallback },
		Toast: { message: toast },
	}
	window.OCP = global.OCP
	window.NldesignLayerSwap = layerSwap
	global.fetch = vi.fn((url, options = {}) => {
		if (url === URL_LAYOUT && options.method === 'POST') {
			if (answer instanceof Error) {
				return Promise.reject(answer)
			}
			return Promise.resolve({
				ok: answer.status === 'ok',
				status: answer.status === 'ok' ? 200 : 400,
				json: () => Promise.resolve(answer),
			})
		}
		return Promise.resolve({
			ok: true,
			status: 200,
			json: () => Promise.resolve({}),
			headers: { get: () => null },
		})
	})
}

/** Flush pending promise chains. */
async function flush(rounds = 8) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

describe('admin.js layout save result', () => {
	let events
	const record = (event) => events.push(event)

	beforeEach(async () => {
		installGlobals()
		events = []
		document.head.innerHTML = ''
		document.body.innerHTML = `
			<div id="nldesign-settings" class="section">
				<label for="thematiq-workplace-layout">Workplace layout</label>
				<select id="thematiq-workplace-layout"><option value=""></option><option value="light">Light</option></select>
				<select id="thematiq-brand-stripe"><option value=""></option></select>
				<label for="thematiq-navigation-width-input">Navigation width in pixels</label>
				<input type="number" id="thematiq-navigation-width-input" min="200" max="480" value="">
			</div>
		`
		vi.resetModules()
		await import('../../js/admin.js?t=' + Math.random())
		await flush()
		;['thematiq:layout-saved', 'thematiq:layout-save-failed'].forEach((type) => {
			document.addEventListener(type, record)
		})
	})

	afterEach(() => {
		;['thematiq:layout-saved', 'thematiq:layout-save-failed'].forEach((type) => {
			document.removeEventListener(type, record)
		})
		document.head.innerHTML = ''
		document.body.innerHTML = ''
		delete window.OCP
		delete window.NldesignLayerSwap
		vi.restoreAllMocks()
	})

	async function change(id, value) {
		document.getElementById(id).value = value
		document.getElementById(id).dispatchEvent(new Event('change'))
		await flush()
	}

	it('says a stored save with thematiq:layout-saved', async () => {
		answer = { status: 'ok', resolved: {} }
		await change('thematiq-workplace-layout', 'light')
		expect(events.map((event) => event.type)).toEqual(['thematiq:layout-saved'])
		expect(toast).toHaveBeenCalledWith('Applied.')
	})

	it('names a refused width by its label, with the range, and tells the panel', async () => {
		answer = {
			error: 'Unknown layout option',
			field: 'navigationWidth',
			reason: 'Use a width from 200 to 480 pixels, or leave it empty to follow the theme.',
		}
		await change('thematiq-navigation-width-input', '100')
		expect(toast).toHaveBeenCalledWith(
			'Navigation width in pixels was not saved: Use a width from 200 to 480 pixels.',
		)
		expect(events).toHaveLength(1)
		expect(events[0].type).toBe('thematiq:layout-save-failed')
		expect(events[0].detail).toEqual({
			field: 'navigationWidth',
			controlId: 'thematiq-navigation-width-input',
			reason: 'Use a width from 200 to 480 pixels.',
		})
	})

	it('names another refused option with a general reason', async () => {
		answer = { error: 'Unknown layout option', field: 'workplaceLayout' }
		await change('thematiq-workplace-layout', 'light')
		expect(toast).toHaveBeenCalledWith(
			'Workplace layout was not saved: Choose one of the options, or follow the theme.',
		)
		expect(events[0].detail.controlId).toBe('thematiq-workplace-layout')
	})

	it('says a failed request with thematiq:layout-save-failed, naming no control', async () => {
		answer = new Error('network down')
		vi.spyOn(console, 'error').mockImplementation(() => {})
		await change('thematiq-workplace-layout', 'light')
		expect(toast).toHaveBeenCalledWith('Failed to save setting.')
		expect(events.map((event) => event.type)).toEqual([
			'thematiq:layout-save-failed',
		])
		expect(events[0].detail).toEqual({
			field: null,
			controlId: null,
			reason: '',
		})
	})

	it('says a stored save before drawing the page', async () => {
		answer = { status: 'ok', resolved: {} }
		const order = []
		document.addEventListener(
			'thematiq:layout-saved',
			() => order.push('saved'),
			{
				once: true,
			},
		)
		toast.mockImplementation(() => order.push('toast'))
		await change('thematiq-workplace-layout', 'light')
		expect(order).toEqual(['saved', 'toast'])
	})

	it('falls back to the general failure for a field it does not know', async () => {
		answer = { error: 'Unknown layout option' }
		await change('thematiq-workplace-layout', 'light')
		expect(toast).toHaveBeenCalledWith('Failed to save setting.')
		expect(events[0].detail).toEqual({
			field: null,
			controlId: null,
			reason: '',
		})
	})
})
