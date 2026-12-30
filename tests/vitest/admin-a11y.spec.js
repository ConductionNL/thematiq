/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin.js — the admin settings page script.
 *
 * admin.js is a vanilla-JS IIFE (no exports, no module system): it wires
 * itself up to the real settings-page DOM on load. There is nothing to
 * `import` and call directly, so these tests build the minimal DOM fixture
 * the script expects (mirroring templates/settings/admin.php), stub the
 * Nextcloud globals it relies on (OC, t, fetch), (re-)import the script
 * fresh per test via `vi.resetModules()`, and then drive it exactly the way
 * a user would — dispatching real DOM events — and assert on the resulting
 * DOM state. This is black-box behavioural coverage, not a refactor of the
 * script into testable units.
 *
 * Focus: the keyboard-accessibility behaviour added for the hand-rolled
 * overlay dialogs and the app-theming dropdown (WCAG 2.1.1 Keyboard / 2.4.3
 * Focus Order) — role/aria-modal wiring, initial focus placement, Tab focus
 * trapping, Escape-to-close, and focus restoration to the triggering
 * control. These behaviours have no server round-trip of their own beyond
 * the fetches already required to reach the dialog, so they are safe to
 * assert against in an offline jsdom environment.
 *
 * @spec openspec/specs/admin-panel-accessibility/spec.md#scenario-theming-sync-dialog-traps-focus-and-closes-on-escape
 * @spec openspec/specs/admin-panel-accessibility/spec.md#scenario-apply-token-set-dialog-traps-focus-and-closes-on-escape
 * @spec openspec/specs/admin-panel-accessibility/spec.md#scenario-the-preview-switch-is-operated-with-the-arrow-keys
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-js-test-coverage/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** Build the minimal settings-page DOM the script expects, per token-set config. */
/**
 * Stand in for Nextcloud's initial-state channel.
 *
 * js/admin.js reads its server data through `OCP.InitialState.loadState()`
 * (ADR-004), so a fixture has to hand it over the same way the settings page
 * does. The `data-*` attributes these fixtures used to carry no longer reach
 * the script, and the template no longer emits them.
 *
 * @param {object} state Initial-state keys as provided by lib/Settings/Admin.php.
 */
function installInitialState(state) {
	global.OCP = Object.assign(global.OCP || {}, {
		InitialState: {
			loadState: (app, key, fallback) =>
				Object.prototype.hasOwnProperty.call(state, key)
					? state[key]
					: fallback,
		},
	})
}

function buildDom(tokenSets, currentTokenSet) {
	installInitialState({
		tokenSets,
		currentTokenSet,
		activePreview: null,
		iconPackSource: '',
	})
	document.body.innerHTML = `
		<div id="nldesign-settings" class="section">
			<select id="nldesign-token-set-select" name="nldesign-token-set">
				${tokenSets.map((ts) => `<option value="${ts.id}" data-design-system="nldesign"${ts.id === currentTokenSet ? ' selected' : ''}>${ts.name}</option>`).join('')}
			</select>
			<span id="nldesign-design-system-badge"></span>
			<input type="checkbox" id="nldesign-hide-slogan">
			<input type="checkbox" id="nldesign-show-menu-labels">
		</div>
		<div class="nldesign-preview" id="nldesign-preview"></div>
		<div class="nldesign-app-theming" id="nldesign-app-theming">
			<div id="nldesign-app-theming-list"></div>
			<span id="nldesign-app-theming-count"></span>
			<button type="button" id="nldesign-app-theming-more" aria-controls="nldesign-app-theming-list" hidden>Show more</button>
			<button type="button" id="nldesign-app-theming-save">Save</button>
			<span id="nldesign-app-theming-feedback"></span>
		</div>
	`
}

/** Minimal OC / t / n globals admin.js reads at load and call time. */
function installGlobals() {
	global.t = (app, text, params) => {
		if (params === undefined) {
			return text
		}
		return Object.keys(params).reduce(
			(acc, key) => acc.replace('{' + key + '}', params[key]),
			text,
		)
	}
	global.n = (app, singular, plural, count) => (count === 1 ? singular : plural)
	global.OC = {
		generateUrl: (url) => url,
		linkTo: (app, path) => path,
		requestToken: 'test-token',
		Notification: { showTemporary: vi.fn() },
		dialogs: { confirm: vi.fn() },
	}
}

/** Route a fetch() call to canned JSON based on a URL substring. */
function installFetchRouter(routes) {
	global.fetch = vi.fn((url) => {
		for (const [match, body] of routes) {
			if (url.indexOf(match) !== -1) {
				return Promise.resolve({
					status: 200,
					json: () => Promise.resolve(body),
				})
			}
		}
		return Promise.resolve({ status: 200, json: () => Promise.resolve({}) })
	})
}

/**
 * Flush pending promise chains. A `setTimeout(0)` macrotask boundary drains
 * every microtask queued before it, so a handful of iterations is enough to
 * settle even a multi-hop fetch -> .then(json) -> .then(handler) -> fetch...
 * chain (each hop needs more than one microtask tick to resolve and adopt).
 */
async function flush(rounds = 8) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

/** (Re-)import js/admin.js as a fresh module instance, running its IIFE against the current DOM. */
async function loadAdminScript() {
	vi.resetModules()
	// The page loads js/lib/appTheming.js and js/lib/themingPlan.js before
	// admin.js; so does the fixture.
	await import('../../js/lib/appTheming.js')
	await import('../../js/lib/themingPlan.js')
	await import('../../js/dialogs/admin-dialog.js?t=' + Math.random())
	await import('../../js/dialogs/theming-update-dialog.js?t=' + Math.random())
	await import('../../js/admin.js?t=' + Math.random())
	// admin.js's fetch-driven init calls (initAppTheming, etc.) resolve
	// asynchronously; flush them before assertions run.
	await flush()
}

const TOKEN_SETS = [
	{
		id: 'rijkshuisstijl',
		name: 'Rijkshuisstijl',
		theming: { primary_color: '#111111', background_color: '#222222' },
	},
	{
		id: 'gemeente-demo',
		name: 'Gemeente Demo',
		theming: { primary_color: '#0000ff', background_color: '#ffff00' },
	},
]

describe('admin.js keyboard accessibility', () => {
	beforeEach(() => {
		installGlobals()
	})

	afterEach(() => {
		document.body.innerHTML = ''
		vi.restoreAllMocks()
	})

	describe('theming sync dialog', () => {
		/**
		 * @param {(select: HTMLSelectElement) => void} [beforeTrigger] Runs after
		 *   the DOM/script are ready but before the change event that opens the
		 *   dialog fires — lets a test grab/focus an element beforehand.
		 */
		async function openThemingDialog(beforeTrigger) {
			buildDom(TOKEN_SETS, 'rijkshuisstijl')
			installFetchRouter([
				// No apply-diff preview available -> saveTokenSet() runs directly.
				['tokenset-preview', { error: 'not applicable' }],
				['/settings/tokenset', { status: 'ok' }],
				// Current NC theming differs from the proposed set's metadata,
				// so checkAndShowThemingDialog() finds diffs and opens the dialog.
				[
					'/settings/theming',
					{
						primary_color: '#aaaaaa',
						background_color: '#bbbbbb',
						has_custom_logo: false,
						has_custom_background: false,
					},
				],
			])

			await loadAdminScript()

			const select = document.getElementById('nldesign-token-set-select')
			if (typeof beforeTrigger === 'function') {
				beforeTrigger(select)
			}
			select.value = 'gemeente-demo'
			select.dispatchEvent(new window.Event('change', { bubbles: true }))

			// Flush the chained fetches: tokenset-preview -> tokenset -> theming.
			await flush()

			return document.getElementById('nldesign-theming-dialog-overlay')
		}

		it('opens as a modal dialog with its title, and focus on Cancel', async () => {
			const overlay = await openThemingDialog()
			expect(overlay).not.toBeNull()

			expect(overlay.tagName).toBe('DIALOG')
			const title = document.getElementById(
				overlay.getAttribute('aria-labelledby'),
			)
			expect(title.textContent).toContain('Update the Nextcloud theme')
			expect(document.activeElement).toBe(
				overlay.querySelector('.nldesign-dialog-cancel'),
			)
		})

		it('closes on Escape and restores focus to the element that opened it', async () => {
			let previouslyFocused
			const overlay = await openThemingDialog((select) => {
				previouslyFocused = select
				previouslyFocused.focus()
			})
			expect(overlay).not.toBeNull()
			expect(
				document.getElementById('nldesign-theming-dialog-overlay'),
			).not.toBeNull()

			overlay.dispatchEvent(
				new window.KeyboardEvent('keydown', {
					key: 'Escape',
					bubbles: true,
				}),
			)

			expect(
				document.getElementById('nldesign-theming-dialog-overlay'),
			).toBeNull()
			expect(document.activeElement).toBe(previouslyFocused)
		})

		it('holds focus as a modal and closes on Escape without writing any theming', async () => {
			const proto = window.HTMLDialogElement.prototype
			const original = proto.showModal
			const showModal = vi.fn(function () {
				this.setAttribute('open', '')
			})
			proto.showModal = showModal
			try {
				let opener
				const overlay = await openThemingDialog((select) => {
					opener = select
					opener.focus()
				})
				expect(overlay).not.toBeNull()
				// A modal <dialog> makes the rest of the page inert, so Tab cycles
				// through the dialog's own controls only.
				expect(showModal).toHaveBeenCalledTimes(1)
				expect(showModal.mock.contexts[0]).toBe(overlay)
				expect(overlay.contains(document.activeElement)).toBe(true)

				overlay.dispatchEvent(
					new window.KeyboardEvent('keydown', {
						key: 'Escape',
						bubbles: true,
					}),
				)

				expect(
					document.getElementById('nldesign-theming-dialog-overlay'),
				).toBeNull()
				expect(document.activeElement).toBe(opener)
				const themingWrites = global.fetch.mock.calls.filter(
					([url, options]) =>
						url.indexOf('/settings/theming') !== -1
						&& options !== undefined
						&& options.method === 'POST',
				)
				expect(themingWrites).toEqual([])
			} finally {
				proto.showModal = original
			}
		})
	})

	describe('theme per app list', () => {
		async function renderList(apps) {
			buildDom(TOKEN_SETS, 'rijkshuisstijl')
			installFetchRouter([['/settings/app-theming', { apps }]])
			await loadAdminScript()
		}

		it('names its search field and labels every app checkbox', async () => {
			await renderList([{ id: 'files', name: 'Files', themed: true }])
			const search = document.getElementById('nldesign-app-theming-search')
			expect(search.getAttribute('aria-label')).toBe('Search apps')
			const box = document.querySelector('input[data-app-id="files"]')
			expect(
				document.querySelector('label[for="' + box.id + '"]').textContent,
			).toBe('Files')
		})

		it('keeps Show more out of the tab order until there are more apps than shown', async () => {
			await renderList([{ id: 'files', name: 'Files', themed: true }])
			expect(document.getElementById('nldesign-app-theming-more').hidden).toBe(
				true,
			)
		})

		it('tells assistive technology whether Show more has expanded the list', async () => {
			await renderList(
				Array.from({ length: 18 }, (_, i) => ({
					id: 'a' + i,
					name: 'App ' + String(i).padStart(2, '0'),
					themed: true,
				})),
			)
			const more = document.getElementById('nldesign-app-theming-more')
			expect(more.hidden).toBe(false)
			expect(more.getAttribute('aria-controls')).toBe(
				'nldesign-app-theming-list',
			)
			expect(more.getAttribute('aria-expanded')).toBe('false')
			more.click()
			expect(more.getAttribute('aria-expanded')).toBe('true')
		})

		it('collapses the list again and says so', async () => {
			await renderList(
				Array.from({ length: 18 }, (_, i) => ({
					id: 'a' + i,
					name: 'App ' + String(i).padStart(2, '0'),
					themed: true,
				})),
			)
			const more = document.getElementById('nldesign-app-theming-more')
			const hiddenCount = () =>
				document.querySelectorAll('.nldesign-app-option[hidden]').length
			expect(hiddenCount()).toBe(2)
			more.click()
			expect(hiddenCount()).toBe(0)
			expect(more.textContent).toBe('Show fewer')
			more.click()
			expect(more.getAttribute('aria-expanded')).toBe('false')
			expect(more.textContent).toBe('Show more')
			expect(hiddenCount()).toBe(2)
		})
	})

	describe('apply token set dialog', () => {
		// The dialog previews the checked values on <html>; a value left there by
		// an earlier test would match the proposed one and no dialog would open.
		beforeEach(() => {
			document.documentElement.removeAttribute('style')
		})

		async function openApplyDialog(beforeTrigger) {
			buildDom(TOKEN_SETS, 'rijkshuisstijl')
			installFetchRouter([
				// One token differs from what the page shows, so the switch
				// asks which values to apply.
				[
					'tokenset-preview',
					{ resolved: { '--nldesign-color-text': '#123456' } },
				],
				['/settings/overrides', { overrides: {} }],
				[
					'/settings/theming',
					{
						primary_color: '#0000ff',
						background_color: '#ffff00',
						has_custom_logo: false,
						has_custom_background: false,
					},
				],
			])
			await loadAdminScript()

			const select = document.getElementById('nldesign-token-set-select')
			if (typeof beforeTrigger === 'function') {
				beforeTrigger(select)
			}
			select.value = 'gemeente-demo'
			select.dispatchEvent(new window.Event('change', { bubbles: true }))
			await flush()

			return {
				select,
				overlay: document.getElementById('nldesign-apply-dialog-overlay'),
			}
		}

		it('opens as a modal dialog with its title, and focus inside it', async () => {
			const { overlay } = await openApplyDialog()
			expect(overlay).not.toBeNull()

			expect(overlay.tagName).toBe('DIALOG')
			const title = document.getElementById(
				overlay.getAttribute('aria-labelledby'),
			)
			expect(title.textContent).toContain('Apply token set')
			expect(overlay.contains(document.activeElement)).toBe(true)
		})

		it('closes on Escape the way Cancel does: the old set comes back and focus returns', async () => {
			const { select, overlay } = await openApplyDialog((el) => el.focus())
			expect(overlay).not.toBeNull()

			overlay.dispatchEvent(
				new window.KeyboardEvent('keydown', {
					key: 'Escape',
					bubbles: true,
				}),
			)

			expect(
				document.getElementById('nldesign-apply-dialog-overlay'),
			).toBeNull()
			expect(select.value).toBe('rijkshuisstijl')
			expect(
				document.documentElement.style.getPropertyValue(
					'--nldesign-color-text',
				),
			).toBe('')
			expect(document.activeElement).toBe(select)
		})

		it('counts the chosen values as boxes are ticked and Select none is pressed', async () => {
			const { overlay } = await openApplyDialog()
			const count = overlay.querySelector('.thematiq-admin-dialog__count')
			const checks = [...overlay.querySelectorAll('.nldesign-apply-check')]
			expect(count.textContent).toBe(
				checks.length + ' of ' + checks.length + ' chosen',
			)
			overlay.querySelector('#nldesign-apply-deselect-all').click()
			expect(count.textContent).toBe('0 of ' + checks.length + ' chosen')
		})

		it('reaches Select all, Select none and every checkbox, each with a name', async () => {
			const { overlay } = await openApplyDialog()
			expect(overlay.querySelector('#nldesign-apply-select-all').tagName).toBe(
				'BUTTON',
			)
			expect(
				overlay.querySelector('#nldesign-apply-deselect-all').tagName,
			).toBe('BUTTON')
			const checks = [...overlay.querySelectorAll('.nldesign-apply-check')]
			expect(checks.length).toBeGreaterThan(0)
			checks.forEach((check) =>
				expect(check.getAttribute('aria-label')).toMatch(/^Take over --/),
			)
		})
	})

	describe('preview view switch', () => {
		async function renderSwitch() {
			buildDom(TOKEN_SETS, 'rijkshuisstijl')
			document.getElementById('nldesign-preview').innerHTML = `
				<div class="nldesign-preview-switch" role="tablist" aria-label="Preview view">
					<button type="button" class="nldesign-preview-switch-btn active" data-view="app" aria-selected="true">App</button>
					<button type="button" class="nldesign-preview-switch-btn" data-view="login" aria-selected="false">Login</button>
				</div>
				<div class="nldesign-preview-stage" data-view="app"></div>
				<div class="nldesign-preview-stage" data-view="login" hidden></div>
			`
			installFetchRouter([])
			await loadAdminScript()
			return Array.from(
				document.querySelectorAll('.nldesign-preview-switch-btn'),
			)
		}

		it('gives each view button the tab role, with only the selected one in the tab order', async () => {
			const [app, login] = await renderSwitch()
			expect(app.getAttribute('role')).toBe('tab')
			expect(login.getAttribute('role')).toBe('tab')
			expect(app.tabIndex).toBe(0)
			expect(login.tabIndex).toBe(-1)
		})

		it('moves to the next view with the right arrow and shows its stage', async () => {
			const [app, login] = await renderSwitch()
			app.focus()
			app.dispatchEvent(
				new window.KeyboardEvent('keydown', {
					key: 'ArrowRight',
					bubbles: true,
					cancelable: true,
				}),
			)

			expect(document.activeElement).toBe(login)
			expect(login.getAttribute('aria-selected')).toBe('true')
			expect(app.getAttribute('aria-selected')).toBe('false')
			expect(login.tabIndex).toBe(0)
			expect(
				document.querySelector('.nldesign-preview-stage[data-view="login"]')
					.hidden,
			).toBe(false)
			expect(
				document.querySelector('.nldesign-preview-stage[data-view="app"]')
					.hidden,
			).toBe(true)
		})
	})

	describe('token-editor reset button', () => {
		it('carries an aria-label naming the token being reset', async () => {
			buildDom(TOKEN_SETS, 'rijkshuisstijl')
			document.body.insertAdjacentHTML(
				'beforeend',
				'<div id="nldesign-token-editor"></div>',
			)
			installFetchRouter([
				[
					'/settings/overrides',
					{
						registry: {
							'--nldesign-color-primary': {
								tab: 'login',
								type: 'color',
								label: 'Primary color',
							},
						},
						tabs: { login: 'Login' },
						overrides: {},
					},
				],
			])

			await loadAdminScript()

			const resetBtn = document.querySelector('.nldesign-reset-btn')
			expect(resetBtn).not.toBeNull()
			expect(resetBtn.getAttribute('aria-label')).toBe(
				'Reset Primary color to default',
			)
		})
	})
})
