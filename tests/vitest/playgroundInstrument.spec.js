/**
 * @vitest-environment jsdom
 *
 * The component instrument in the browser: booted onto the token editor that
 * js/admin.js renders, the way the settings page does it.
 *
 * tests/vitest/playgroundSelection.spec.js covers the pure selection logic
 * under Node. These cover what only a DOM shows: the version switch and what
 * the stage says about the version drawn, the rows a component offers per
 * version, the cloned rows of an `r, g, b` token, and the links that must not
 * navigate the settings page away.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/component-playground/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as fs from 'fs'
import * as path from 'path'

const ROOT = path.resolve(__dirname, '../..')

const inventory = JSON.parse(
	fs.readFileSync(path.join(ROOT, 'js/playground/components.json'), 'utf8'),
)

/** A registry entry for every token of the components exercised here. */
function registryFor(ids) {
	const registry = {}
	inventory.components
		.filter((component) => ids.includes(component.id))
		.forEach((component) => {
			component.tokens.forEach((spec) => {
				registry[spec.name] = {
					tab: component.tab,
					label: spec.name,
					type: spec.name.endsWith('-rgb')
						? 'rgb'
						: spec.name.endsWith('-radius')
							? 'text'
							: 'color',
				}
			})
		})
	return registry
}

const REGISTRY = registryFor(['note-cards', 'header-bar', 'sidebar', 'avatar'])

const INFO_RGB = '--nldesign-component-notecard-info-color-rgb'

/** Every URL the page fetched, in order. */
let requests = []

/** Flush pending promise chains across a few macrotask boundaries. */
async function flush(rounds = 10) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

/**
 * Render the settings page, let admin.js mount the editor, and boot the
 * instrument onto it.
 *
 * @param {number} version The Nextcloud major this instance runs.
 * @param {object} [options] Fixture options.
 * @param {object} [options.state] Extra initial-state keys.
 * @param {object} [options.overrides] The saved overrides the server answers with.
 * @param {object} [options.internal] The component variables the server answers with.
 */
async function boot(
	version,
	{
		state: extra = {},
		overrides = {},
		internal = {},
		registry = REGISTRY,
		primaryDrives = null,
	} = {},
) {
	const state = {
		tokenSets: [],
		currentTokenSet: 'rijkshuisstijl',
		playgroundInventory: inventory,
		playgroundVersion: version,
		...extra,
	}
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) =>
				Object.prototype.hasOwnProperty.call(state, key)
					? state[key]
					: fallback,
		},
	}
	global.t = (app, text, params) =>
		params === undefined
			? text
			: Object.keys(params).reduce(
					(acc, key) => acc.replace('{' + key + '}', params[key]),
					text,
				)
	global.n = (app, singular, plural, count) => (count === 1 ? singular : plural)
	global.OC = {
		generateUrl: (url) => url,
		linkTo: (app, file) => file,
		filePath: (app, type, file) => '/apps/' + app + '/' + type + '/' + file,
		requestToken: 'test-token',
		Notification: { showTemporary: vi.fn() },
		dialogs: { confirm: vi.fn() },
	}
	requests = []
	global.fetch = vi.fn((url) => {
		requests.push(url)
		return Promise.resolve({
			ok: true,
			status: 200,
			json: () =>
				Promise.resolve(
					url.indexOf('/settings/overrides') !== -1
						? { overrides, registry, tabs: {}, internal }
						: url.indexOf('/settings/primary-drives-components') !== -1
							? { status: 'ok' }
							: {},
				),
		})
	})

	document.body.innerHTML = `
		${primaryDrives === null ? '' : `<input type="checkbox" id="nldesign-primary-drives-components"${primaryDrives ? ' checked' : ''}>`}
		<div class="nldesign-preview" id="nldesign-preview">
			<div class="nldesign-preview-head"><h3>Preview</h3></div>
			<div class="nldesign-preview-stage" data-view="app">
				<div class="nl-mini"><a href="#elsewhere" class="nl-mini__link">Link</a></div>
			</div>
			<div class="nldesign-preview-stage" data-view="login" hidden></div>
		</div>
		<div id="nldesign-token-editor"></div>
	`
	window.history.replaceState(null, '', '#')

	vi.resetModules()
	await import('../../js/lib/tokenTransforms.js?t=' + Math.random())
	await import('../../js/admin.js?t=' + Math.random())
	await flush()

	const playground = (await import('../../js/playground.js?t=' + Math.random()))
		.default
	window.ThematiqPlayground = playground
	playground.boot()
}

/** Click a tab of the moved tab strip. */
function openTab(id) {
	document
		.querySelector(
			'.nldesign-pg-selector .nldesign-tab-btn[data-tab="' + id + '"]',
		)
		.click()
}

/** Click the chip of a component. */
function openComponent(title) {
	;[...document.querySelectorAll('.nldesign-pg-chip')]
		.find((chip) => chip.textContent === title)
		.click()
}

/** Click a version in the stage's version switch. */
function drawAs(version) {
	;[...document.querySelectorAll('.nldesign-pg-version')]
		.find((button) => button.textContent === String(version))
		.click()
}

/** What the stage says, one line per remark. */
function remarks() {
	return [
		...document.querySelectorAll('.nldesign-pg-stage .nldesign-pg-pointable'),
	].map((line) => line.textContent)
}

/** The token names the open component panel offers a row for. */
function panelTokens() {
	return [
		...document.querySelectorAll(
			'.nldesign-pg-panel .nldesign-pg-row [data-token]',
		),
	]
		.map((input) => input.getAttribute('data-token'))
		.filter((name, at, all) => all.indexOf(name) === at)
}

/** Type a value into an input and fire what the browser fires. */
function type(input, value) {
	input.value = value
	input.dispatchEvent(new window.Event('input', { bubbles: true }))
}

// Every test boots admin.js and playground.js afresh, which outruns the 5 s
// default when the whole suite runs in parallel.
describe('the component instrument in the browser', { timeout: 20000 }, () => {
	beforeEach(() => {
		if (typeof global.requestAnimationFrame !== 'function') {
			global.requestAnimationFrame = (cb) => setTimeout(cb, 0)
		}
	})

	afterEach(() => {
		document.body.innerHTML = ''
		delete window.ThematiqPlayground
		vi.restoreAllMocks()
	})

	// Live check 2026-10-09 (component-scoped-tokens 8.8): with Primary button
	// open, switching "Let the primary colour drive every component" left the
	// rows on screen editable, because the lock refresh asked the clones, which
	// carry no `data-token-row`, for a token name and unlocked them.
	it('locks and unlocks the open component rows when the primary setting is switched', async () => {
		const registry = {
			...registryFor(['primary-button']),
		}
		Object.keys(registry).forEach((name) => {
			registry[name].primary = /primary-action/.test(name)
		})
		await boot(35, { registry, primaryDrives: false })

		openTab('status')
		openComponent('Primary button')
		const background = () =>
			document.querySelector(
				'.nldesign-pg-panel .nldesign-pg-row input[data-token="--nldesign-component-button-primary-action-background-color"]',
			)
		const corner = () =>
			document.querySelector(
				'.nldesign-pg-panel .nldesign-pg-row input[data-token="--nldesign-component-button-border-radius"]',
			)
		expect(background().disabled).toBe(false)

		const box = document.getElementById('nldesign-primary-drives-components')
		box.checked = true
		box.dispatchEvent(new window.Event('change', { bubbles: true }))
		await flush()

		expect(background().disabled).toBe(true)
		expect(
			background()
				.closest('.nldesign-token-row')
				.classList.contains('nldesign-token-row--locked'),
		).toBe(true)
		// The corner is not the primary's to drive.
		expect(corner().disabled).toBe(false)

		box.checked = false
		box.dispatchEvent(new window.Event('change', { bubbles: true }))
		await flush()

		expect(background().disabled).toBe(false)
	})

	it('marks the preview with the open tab, so the full view shows that tab', async () => {
		await boot(35)

		openTab('status')

		expect(
			document.getElementById('nldesign-preview').getAttribute('data-pg-tab'),
		).toBe('status')
	})

	it('hides the component variables while a component is open, and offers the ones that reach it', async () => {
		await boot(35, {
			internal: {
				'--nldesign-nc-sidebar-gap': {
					variable: '--app-sidebar-gap',
					group: 'components',
					type: 'text',
					mode: 'selectors',
					selectors: ['.app-sidebar[data-v-1a2b3c4d]:hover'],
					stock: '8px',
				},
				'--nldesign-nc-picker-gap': {
					variable: '--mx-gap',
					group: 'date-picker',
					type: 'text',
					mode: 'selectors',
					selectors: ['.mx-datepicker'],
					stock: '4px',
				},
				'--nldesign-nc-everywhere': {
					variable: '--everywhere',
					group: 'other',
					type: 'text',
					mode: 'selectors',
					selectors: ['body'],
					stock: '0',
				},
			},
		})
		const editor = document.querySelector('.nldesign-token-editor')

		openTab('content')
		openComponent('Sidebar')

		expect(editor.classList.contains('nldesign-pg-in-component')).toBe(true)
		const toggle = document.querySelector(
			'.nldesign-pg-advanced .nldesign-token-group-toggle',
		)
		expect(toggle.textContent).toBe('Advanced (1)')
		toggle.click()
		expect(toggle.getAttribute('aria-expanded')).toBe('true')
		expect(panelTokens()).toContain('--nldesign-nc-sidebar-gap')
		expect(panelTokens()).not.toContain('--nldesign-nc-picker-gap')
		expect(panelTokens()).not.toContain('--nldesign-nc-everywhere')

		openComponent('Full view')
		expect(editor.classList.contains('nldesign-pg-in-component')).toBe(false)
	})

	// Covers the filtering, the 'what it paints' text and the way back. The spec
	// also says a row carries its state's number; the instrument no longer draws
	// numbers (see the legend note in playground.js), so that clause is open.
	// @spec openspec/specs/admin-settings/spec.md#scenario-the-full-list-is-one-click-away
	it('lists only the chosen component tokens, names what each paints, and returns to the full list', async () => {
		await boot(35)
		const sidebar = inventory.components.find((entry) => entry.id === 'sidebar')
		const tabPanel = () =>
			document.querySelector(
				'.nldesign-token-editor .nldesign-tab-panel[data-panel="content"]',
			)

		openTab('content')
		openComponent('Sidebar')

		// Only that component's tokens, not the tab's whole list.
		const expected = sidebar.tokens.map((spec) => spec.name).sort()
		expect(panelTokens().sort()).toEqual(expected)
		expect(tabPanel().classList.contains('nldesign-pg-hidden')).toBe(true)

		// Each row names what it paints.
		const rows = [
			...document.querySelectorAll('.nldesign-pg-panel .nldesign-pg-row'),
		].filter((row) => row.hasAttribute('data-pg-token'))
		expect(rows).toHaveLength(sidebar.tokens.length)
		rows.forEach((row) => {
			const spec = sidebar.tokens.find(
				(entry) => entry.name === row.getAttribute('data-pg-token'),
			)
			expect(row.querySelector('.nldesign-pg-paints').textContent).toBe(
				spec.paints,
			)
		})

		// A control returns the tab's full list.
		openComponent('Full view')
		expect(document.querySelector('.nldesign-pg-panel')).toBeNull()
		expect(tabPanel().classList.contains('nldesign-pg-hidden')).toBe(false)
	})

	it('keeps links in the app mock and on the stage from navigating', async () => {
		await boot(35)

		const mockLink = document.querySelector('.nl-mini a[href]')
		const mockClick = new window.MouseEvent('click', {
			bubbles: true,
			cancelable: true,
		})
		mockLink.dispatchEvent(mockClick)
		expect(mockClick.defaultPrevented).toBe(true)

		openTab('content')
		openComponent('Sidebar')
		const stageLink = document.createElement('a')
		stageLink.href = '#elsewhere'
		document.querySelector('.nldesign-pg-stage').appendChild(stageLink)
		const stageClick = new window.MouseEvent('click', {
			bubbles: true,
			cancelable: true,
		})
		stageLink.dispatchEvent(stageClick)
		expect(stageClick.defaultPrevented).toBe(true)
	})

	it("offers the note cards' r, g, b fills only while Nextcloud 32 is drawn", async () => {
		await boot(33)
		openTab('status')
		openComponent('Note cards')

		expect(panelTokens()).not.toContain(INFO_RGB)
		// One group per card type plus the shared corner, with a rule between each.
		expect(
			document.querySelectorAll('.nldesign-pg-panel .nldesign-pg-rowsep')
				.length,
		).toBe(4)
		const running = document.querySelector('.nldesign-pg-version.is-running')
		expect(running.textContent).toBe('33')
		expect(running.title).toBe('The version this instance is running')

		drawAs(32)

		expect(panelTokens()).toContain(INFO_RGB)
		expect(document.querySelector('.nldesign-pg-version.on').textContent).toBe(
			'32',
		)
		expect(remarks().some((line) => line.startsWith('Nextcloud 32:'))).toBe(true)
		// Drawn as 32 itself, so no "the preview keeps the styles of" remark.
		expect(remarks().some((line) => line.startsWith('The preview keeps'))).toBe(
			false,
		)
	})

	it('writes the triplet from a cloned r, g, b picker into the row and the editor', async () => {
		await boot(32)
		openTab('status')
		openComponent('Note cards')
		const clone = [
			...document.querySelectorAll('.nldesign-pg-panel .nldesign-pg-row'),
		].find(
			(row) => row.querySelector('[data-token="' + INFO_RGB + '"]') !== null,
		)
		const picker = clone.querySelector('.nldesign-color-picker')
		const text = clone.querySelector('.nldesign-color-text')
		const original = document.querySelector(
			'[data-token-row="' + INFO_RGB + '"] .nldesign-color-text',
		)

		type(picker, '#0a141e')
		expect(text.value).toBe('10, 20, 30')
		expect(original.value).toBe('10, 20, 30')
		expect(
			document
				.getElementById('nldesign-preview')
				.style.getPropertyValue(INFO_RGB),
		).toBe('10, 20, 30')

		type(text, '30, 20, 10')
		expect(picker.value).toBe('#1e140a')

		type(text, '#112233')
		expect(picker.value).toBe('#112233')

		type(text, 'not a colour')
		expect(picker.value).toBe('#112233')
	})

	it('says the header app icons stay white on 32 and 33, and not from 34', async () => {
		await boot(33)
		openTab('login')
		openComponent('Header bar')

		expect(
			remarks().some((line) => line.includes('the app icons are images')),
		).toBe(true)

		drawAs(35)

		expect(
			remarks().some((line) => line.includes('the app icons are images')),
		).toBe(false)
		expect(remarks().some((line) => line.startsWith('Nextcloud 35:'))).toBe(true)
	})

	it('gives a component every version draws the same no switch and no remark', async () => {
		await boot(33)
		openTab('content')
		openComponent('Avatar')

		expect(document.querySelector('.nldesign-pg-versions')).toBeNull()
		expect(remarks()).toEqual([])
		// A state with nothing to set draws no group, and so no rule for one.
		expect(
			document.querySelectorAll('.nldesign-pg-panel .nldesign-pg-rowsep')
				.length,
		).toBe(0)
		expect(panelTokens().length).toBeGreaterThan(0)
	})

	it("says the preview keeps the running version's styles for a component it does not redraw", async () => {
		await boot(35)
		openTab('content')
		openComponent('Sidebar')
		expect(remarks().some((line) => line.startsWith('The preview keeps'))).toBe(
			false,
		)

		drawAs(32)

		expect(remarks()).toContain(
			'The preview keeps the styles of Nextcloud 35, the version this instance runs.',
		)
	})

	describe('export as token set', () => {
		/**
		 * Click the export button and read back the file it offered.
		 *
		 * @return {Promise<{name: string, css: string}>} The download.
		 */
		async function exportFile() {
			let blob = null
			let name = ''
			URL.createObjectURL = vi.fn((file) => {
				blob = file
				return 'blob:export'
			})
			URL.revokeObjectURL = vi.fn()
			vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
				function () {
					name = this.download
				},
			)

			document.getElementById('nldesign-pg-export-btn').click()
			await flush()

			return { name, css: blob === null ? '' : await blob.text() }
		}

		it('writes what the set declares, not the nldesign defaults drawn under it', async () => {
			await boot(35, {
				state: {
					playgroundSet: 'custom-house',
					// What the instrument draws with: the set on top of every
					// nldesign default, spacing included.
					playgroundTokens: {
						'--nldesign-color-primary': '#123456',
						'--nldesign-space-block-md': '24px',
						'--nldesign-component-button-padding-inline': '32px',
					},
					playgroundExportTokens: {
						'--nldesign-color-primary': '#123456',
					},
					playgroundTokenSources: {
						'--color-primary': '--nldesign-color-primary',
					},
				},
				overrides: { '--color-primary': '#a90061' },
			})

			const file = await exportFile()

			expect(file.name).toBe('custom-house.css')
			expect(file.css).toContain('--nldesign-color-primary: #a90061;')
			expect(file.css).not.toContain('--nldesign-space-block-md')
			expect(file.css).not.toContain(
				'--nldesign-component-button-padding-inline',
			)
		})

		it('reads the overrides saved for the set it exports', async () => {
			await boot(35, { state: { playgroundSet: 'custom-house' } })

			await exportFile()

			expect(requests).toContain(
				'/apps/thematiq/settings/overrides?tokenSet=custom-house',
			)
		})

		it('marks the file with the design system the set is worn on', async () => {
			await boot(35, { state: { playgroundSet: 'custom-house' } })
			document.body.insertAdjacentHTML(
				'beforeend',
				'<select id="nldesign-token-set-select">'
					+ '<option value="rijkshuisstijl"></option>'
					+ '<option value="custom-house" data-design-system="none"></option>'
					+ '</select>',
			)

			const file = await exportFile()

			expect(file.css).toContain(
				'/* thematiq-token-set: design-system=none */',
			)
		})

		it('marks a listed set without a design system as nldesign, and claims nothing for an unlisted one', async () => {
			await boot(35, { state: { playgroundSet: 'custom-house' } })
			document.body.insertAdjacentHTML(
				'beforeend',
				'<select id="nldesign-token-set-select"><option value="custom-house"></option></select>',
			)
			expect((await exportFile()).css).toContain(
				'/* thematiq-token-set: design-system=nldesign */',
			)

			document.getElementById('nldesign-token-set-select').innerHTML =
				'<option value="other"></option>'
			expect((await exportFile()).css).not.toContain('thematiq-token-set')
		})

		it('asks for the active set when the page names none', async () => {
			await boot(35)

			const file = await exportFile()

			expect(requests).toContain('/apps/thematiq/settings/overrides')
			expect(file.name).toBe('token-set.css')
		})
	})
})
