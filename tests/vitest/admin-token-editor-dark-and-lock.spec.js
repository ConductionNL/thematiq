/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin.js: the token editor in Nextcloud's dark theme, and the note on its
 * locked base tokens. A row's main field holds the light value and its Dark field the dark one,
 * whatever theme the administrator uses; reset goes back to the light value, and a save writes
 * each value in its own place. The note above the rows says why Nextcloud's base tokens are
 * locked and carries their unlock.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-editor-ui/spec.md#requirement-each-colour-token-has-an-optional-dark-value
 * @spec openspec/specs/admin-settings/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const HOVER = '--color-background-hover'
const PLACEHOLDER = '--color-placeholder-light'
const BASE = '--color-primary-element'

const REGISTRY = {
	[BASE]: { tab: 'content', type: 'color', label: 'Primary', group: 'brand' },
	[HOVER]: {
		tab: 'content',
		type: 'color',
		label: 'Background hover',
		group: 'internal',
	},
	[PLACEHOLDER]: {
		tab: 'content',
		type: 'color',
		label: 'Placeholder light',
		group: 'internal',
		stock: { light: '#e6e6e6', dark: '#313131' },
	},
}

// Light values on :root, dark ones once the body wears the dark theme, as Nextcloud and
// the dark token files declare them.
const THEME_CSS = `
	:root { ${HOVER}: #f5f5f5; ${PLACEHOLDER}: #e6e6e6; }
	:root:has(> body[data-theme-dark]) { ${HOVER}: #292929; ${PLACEHOLDER}: #313131; }
`

let requests = []

/** Rows and derived dark values one test adds to what the editor loads. */
let extra = { registry: {}, darkDerived: {} }

/** Stand in for Nextcloud's globals and the overrides endpoint. */
function installGlobals() {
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
				? {
						overrides: {},
						darkOverrides: {},
						darkDerived: {
							[HOVER]: '#292929',
							[PLACEHOLDER]: '#313131',
							...extra.darkDerived,
						},
						registry: { ...REGISTRY, ...extra.registry },
						tabs: { content: 'Content' },
					}
				: { status: 'ok' }
		return Promise.resolve({
			ok: true,
			status: 200,
			json: () => Promise.resolve(body),
		})
	})
}

/** Flush pending promise chains across a few macrotask boundaries. */
async function flush(rounds = 10) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

/**
 * Build the page and load admin.js against it.
 *
 * @param {boolean} [dark] Whether the page wears the dark theme.
 */
async function mount(dark = true) {
	document.head.innerHTML = '<style>' + THEME_CSS + '</style>'
	if (dark === true) {
		document.body.setAttribute('data-themes', 'dark')
		document.body.setAttribute('data-theme-dark', '')
	}
	document.body.innerHTML = `
		<div id="nldesign-settings" class="section">
			<select id="nldesign-token-set-select">
				<option value="rijkshuisstijl" data-design-system="nldesign" selected>Rijkshuisstijl</option>
			</select>
			<span id="nldesign-design-system-badge"></span>
		</div>
		<div class="nldesign-preview" id="nldesign-preview"></div>
		<div id="nldesign-token-editor"></div>
	`
	vi.resetModules()
	await import('../../js/lib/tokenTransforms.js?t=' + Math.random())
	await import('../../js/dialogs/admin-dialog.js?t=' + Math.random())
	await import('../../js/dialogs/save-overrides-dialog.js?t=' + Math.random())
	await import('../../js/dialogs/base-tokens-dialog.js?t=' + Math.random())
	await import('../../js/admin.js?t=' + Math.random())
	await flush()
}

/** A row's light field, Dark field and reset button. */
function row(name) {
	const el = document.querySelector('[data-token-row="' + name + '"]')
	return {
		light: el.querySelector('.nldesign-color-text'),
		dark: el.querySelector('.nldesign-dark-text'),
		reset: el.querySelector('.nldesign-reset-btn'),
	}
}

/** Type a value into an input and fire what the browser fires. */
function type(input, value) {
	input.value = value
	input.dispatchEvent(new window.Event('input', { bubbles: true }))
}

/** Click an element. */
function click(el) {
	el.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
}

describe('admin.js token editor in the dark theme', () => {
	beforeEach(() => {
		requests = []
		installGlobals()
		window.matchMedia = vi.fn(() => ({
			matches: false,
			addEventListener: vi.fn(),
		}))
	})

	afterEach(() => {
		extra = { registry: {}, darkDerived: {} }
		document.body.innerHTML = ''
		document.body.removeAttribute('data-themes')
		document.body.removeAttribute('data-theme-dark')
		document.head.innerHTML = ''
		vi.restoreAllMocks()
	})

	it('shows the light value in the main field and the dark value in the Dark field', async () => {
		await mount()

		expect(row(HOVER).light.value).toBe('#f5f5f5')
		expect(row(PLACEHOLDER).light.value).toBe('#e6e6e6')
		expect(row(PLACEHOLDER).dark.value).toBe('')
		expect(
			document.querySelector(
				'[data-token-row="'
					+ PLACEHOLDER
					+ '"] [data-dark-token] .nldesign-color-swatch-fill',
			).style.background,
		).toBe('rgb(49, 49, 49)')
		// The page wears the dark theme again once the values are read.
		expect(document.body.getAttribute('data-themes')).toBe('dark')
		expect(document.body.hasAttribute('data-theme-dark')).toBe(true)
		expect(document.body.hasAttribute('data-theme-light')).toBe(false)
	})

	it("shows the set's dark value on a token nobody overrode, and says derived where the set gives none", async () => {
		await mount()

		const darkLine = (name) =>
			document.querySelector(
				'[data-token-row="' + name + '"] .nldesign-token-dark',
			)
		// The dark variant gives a value: a swatch carries it.
		expect(
			darkLine(HOVER).querySelector('.nldesign-color-swatch-fill').style
				.background,
		).toBe('rgb(41, 41, 41)')
		// The dark variant leaves the token out: no swatch, the placeholder says derived.
		expect(darkLine(BASE).querySelector('.nldesign-color-swatch')).toBeNull()
		expect(darkLine(BASE).querySelector('.nldesign-dark-text').placeholder).toBe(
			'Derived from the light value',
		)
	})

	// @spec openspec/specs/token-editor-ui/spec.md#scenario-a-brand-rows-empty-dark-field-is-derived
	it("shows a brand row's derived dark value as the placeholder of its empty Dark field", async () => {
		const PRIMARY = '--color-primary'
		extra = {
			registry: {
				[PRIMARY]: {
					tab: 'login',
					type: 'color',
					label: 'Primary colour',
					group: 'brand',
				},
			},
			darkDerived: { [PRIMARY]: '#5c9ad6' },
		}
		await mount()

		const field = document.querySelector(
			'[data-token-row="'
				+ PRIMARY
				+ '"] .nldesign-token-dark .nldesign-dark-text',
		)
		expect(field.value).toBe('')
		expect(field.placeholder).toBe('#5c9ad6')
	})

	it("names Nextcloud's own light value under the row, as the main field holds it", async () => {
		await mount()

		expect(
			document.querySelector(
				'[data-token-row="' + PLACEHOLDER + '"] .nldesign-token-stock',
			).textContent,
		).toBe('Nextcloud: #e6e6e6')
	})

	it('resets to the light value', async () => {
		await mount()
		type(row(PLACEHOLDER).light, '#cccccc')
		click(row(PLACEHOLDER).reset)

		expect(row(PLACEHOLDER).light.value).toBe('#e6e6e6')
	})

	it('saves the light and the dark value each in its own place', async () => {
		await mount()
		type(row(PLACEHOLDER).light, '#d0d0d0')
		type(row(PLACEHOLDER).dark, '#404040')
		click(document.getElementById('nldesign-save-btn'))
		click(
			document
				.getElementById('nldesign-save-dialog-overlay')
				.querySelector('.nldesign-dialog-confirm'),
		)
		await flush()

		const posts = requests.filter(
			(r) =>
				r.method === 'POST' && r.url.indexOf('/settings/overrides') !== -1,
		)
		const body = JSON.parse(posts[posts.length - 1].body)
		expect(body.overrides).toEqual({ [PLACEHOLDER]: '#d0d0d0' })
		expect(body.darkOverrides).toEqual({ [PLACEHOLDER]: '#404040' })
	})

	describe("the note on Nextcloud's base tokens", () => {
		it('stands above the rows, says why they are locked and carries the unlock', async () => {
			await mount(false)
			const note = document.querySelector('.nldesign-base-lock')
			const firstRow = document.querySelector('.nldesign-token-row')
			const box = document.getElementById('nldesign-base-unlock')

			expect(
				note.compareDocumentPosition(firstRow)
					& window.Node.DOCUMENT_POSITION_FOLLOWING,
			).toBeTruthy()
			expect(note.contains(box)).toBe(true)
			expect(note.textContent).toContain(
				"Nextcloud's base tokens, the greyed-out rows, are locked",
			)
			expect(box.getAttribute('aria-describedby')).toBe(
				'nldesign-base-lock-text',
			)
			expect(row(BASE).light.disabled).toBe(true)
			expect(
				document.querySelector(
					'.nldesign-confirm-controls #nldesign-base-unlock',
				),
			).toBeNull()
		})

		it('opens the rows once the warning is accepted, and says so', async () => {
			await mount(false)
			const heard = vi.fn()
			document.addEventListener('thematiq:base-unlock', heard)
			const box = document.getElementById('nldesign-base-unlock')
			box.checked = true
			box.dispatchEvent(new window.Event('change', { bubbles: true }))
			click(
				document
					.getElementById('nldesign-base-unlock-overlay')
					.querySelector('.nldesign-dialog-confirm'),
			)

			expect(box.checked).toBe(true)
			expect(row(BASE).light.disabled).toBe(false)
			expect(
				document.getElementById('nldesign-base-lock-text').textContent,
			).toContain("Nextcloud's base tokens are open")
			expect(heard).toHaveBeenCalledTimes(1)
			document.removeEventListener('thematiq:base-unlock', heard)
		})
	})
})
