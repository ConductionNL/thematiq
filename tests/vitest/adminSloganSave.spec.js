/**
 * @vitest-environment jsdom
 *
 * The hide-slogan checkbox saves on change: one POST with a boolean, and the
 * page confirms only after the server answered ok.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let requests = []
let answer = { status: 'ok' }
let toasts = []

async function flush(rounds = 10) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

async function mount() {
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) =>
				({
					tokenSets: [{ id: 'rijkshuisstijl', name: 'Rijkshuisstijl' }],
					currentTokenSet: 'rijkshuisstijl',
					activePreview: null,
					iconPackSource: '',
				})[key] ?? fallback,
		},
		Toast: { message: (text) => toasts.push(text) },
	}
	global.t = (app, text) => text
	global.n = (app, singular, plural, count) => (count === 1 ? singular : plural)
	global.OC = {
		generateUrl: (url) => url,
		linkTo: (app, path) => path,
		filePath: (app, type, file) => '/apps/' + app + '/' + type + '/' + file,
		requestToken: 'test-token',
		Notification: { showTemporary: vi.fn() },
		dialogs: { confirm: vi.fn() },
	}
	global.fetch = vi.fn((url, options = {}) => {
		requests.push({ url, method: options.method || 'GET', body: options.body })
		const body =
			url.indexOf('/settings/overrides?') !== -1
				? { overrides: {}, registry: {}, tabs: {}, internal: {} }
				: answer
		return Promise.resolve({
			ok: true,
			status: 200,
			json: () => Promise.resolve(body),
		})
	})
	document.body.innerHTML = `
		<div id="nldesign-settings" class="section">
			<select id="nldesign-token-set-select">
				<option value="rijkshuisstijl" data-design-system="nldesign" selected>Rijkshuisstijl</option>
			</select>
			<span id="nldesign-design-system-badge"></span>
			<input type="checkbox" id="nldesign-hide-slogan">
		</div>
		<div class="nldesign-preview" id="nldesign-preview"></div>
		<div id="nldesign-token-editor"></div>
	`
	vi.resetModules()
	await import('../../js/lib/tokenTransforms.js?t=' + Math.random())
	await import('../../js/admin.js?t=' + Math.random())
	await flush()
}

const toggle = async (checked) => {
	const box = document.getElementById('nldesign-hide-slogan')
	box.checked = checked
	box.dispatchEvent(new window.Event('change', { bubbles: true }))
	await flush()
}

const sloganPosts = () =>
	requests.filter((request) => request.url.indexOf('/settings/slogan') !== -1)

describe('the hide-slogan checkbox', () => {
	beforeEach(() => {
		requests = []
		toasts = []
		answer = { status: 'ok' }
	})

	afterEach(() => {
		document.body.innerHTML = ''
		document.head.innerHTML = ''
		vi.restoreAllMocks()
	})

	// @spec openspec/specs/hide-slogan/spec.md#scenario-checkbox-change-triggers-save
	it('posts the choice as a boolean when it changes', async () => {
		await mount()

		await toggle(true)
		await toggle(false)

		expect(sloganPosts().map((request) => request.method)).toEqual([
			'POST',
			'POST',
		])
		expect(sloganPosts().map((request) => JSON.parse(request.body))).toEqual([
			{ hideSlogan: true },
			{ hideSlogan: false },
		])
	})

	it('confirms only after the server said ok, and reports a refusal', async () => {
		await mount()

		await toggle(true)
		expect(toasts).toContain('Applied. Visible on the login page.')

		toasts = []
		answer = { status: 'error' }
		await toggle(false)
		expect(toasts).toEqual(['Failed to save setting.'])
	})

	// @spec openspec/specs/hide-slogan/spec.md#scenario-setting-change-not-immediate
	it('adds no stylesheet to the page that saves it: the slogan is hidden from the next load on', async () => {
		await mount()
		const styled = () =>
			document.querySelectorAll('link[href*="hide-slogan"], style').length

		const before = styled()
		await toggle(true)

		expect(sloganPosts()).toHaveLength(1)
		expect(styled()).toBe(before)
		expect(document.head.innerHTML).not.toContain('hide-slogan')
		expect(document.head.innerHTML).not.toContain('guest-box')
	})
})
