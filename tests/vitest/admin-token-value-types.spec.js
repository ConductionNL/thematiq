/**
 * @vitest-environment jsdom
 *
 * Unit tests for js/admin.js: typed values in the token editor. Transparency on colour
 * rows, a dark value per colour, and duration and easing rows with a motion preview.
 * Harness copied from admin-token-editor.spec.js.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-editor-ui/spec.md#requirement-colour-fields-accept-transparency
 * @spec openspec/specs/token-editor-ui/spec.md#requirement-each-colour-token-has-an-optional-dark-value
 * @spec openspec/specs/token-editor-ui/spec.md#requirement-motion-tokens-are-typed-and-reach-every-transition
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const BASE = '--color-primary-element'
const QUICK = '--animation-quick'
const SLOW = '--animation-slow'
const EASING = '--nldesign-animation-easing'
const BUTTON = '--nldesign-component-button-primary-background'
const INFO_RGB = '--nldesign-color-info-rgb'
const FONT = '--nldesign-font-family'
const HOVER = '--color-background-hover'

const REGISTRY = {
	[BASE]: { tab: 'content', type: 'color', label: 'Primary', group: 'brand' },
	[BUTTON]: {
		tab: 'content',
		type: 'color',
		label: 'Button',
		primary: true,
		global: BASE,
	},
	[INFO_RGB]: { tab: 'status', type: 'rgb', label: 'Info' },
	[FONT]: { tab: 'typography', type: 'text', label: 'Font' },
	[HOVER]: {
		tab: 'content',
		type: 'color',
		label: 'Background hover',
		group: 'internal',
	},
	[QUICK]: {
		tab: 'content',
		type: 'duration',
		label: 'Animation fast',
		group: 'brand',
	},
	[SLOW]: {
		tab: 'content',
		type: 'duration',
		label: 'Animation slow',
		group: 'brand',
	},
	[EASING]: {
		tab: 'content',
		type: 'easing',
		label: 'Animation easing',
		group: 'brand',
	},
}

const TOKEN_SETS = [
	{ id: 'nextcloud', name: 'Nextcloud (Base)', design_system: 'none' },
	{
		id: 'rijkshuisstijl',
		name: 'Rijkshuisstijl',
		theming: { primary_color: '#154273' },
	},
]

/** Every fetch() the script made, as `{ url, method, body }`. */
let requests = []

/** Canned answers, as `[method, url substring, status, body]`, first match wins. */
let routes = []

/**
 * Stand in for Nextcloud's initial-state channel.
 *
 * @param {object} state Initial-state keys as provided by lib/Settings/Admin.php.
 */
function installInitialState(state) {
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) =>
				Object.prototype.hasOwnProperty.call(state, key)
					? state[key]
					: fallback,
		},
	}
}

/** Minimal OC / t / n globals admin.js reads at load and call time. */
function installGlobals() {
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
}

/** Route fetch() to the canned answers and record every call. */
function installFetch() {
	global.fetch = vi.fn((url, options = {}) => {
		const method = options.method || 'GET'
		requests.push({ url, method, body: options.body })
		for (const [m, match, status, body] of routes) {
			if (m === method && matches(url, match)) {
				if (body instanceof Error) {
					return Promise.reject(body)
				}
				return Promise.resolve({
					ok: status < 400,
					status,
					json: () =>
						body === undefined
							? Promise.reject(new Error('no body'))
							: Promise.resolve(body),
				})
			}
		}
		return Promise.resolve({
			ok: true,
			status: 200,
			json: () => Promise.resolve({}),
		})
	})
}

/**
 * Whether a URL is the one meant: a substring, or a RegExp where a substring
 * would also catch a longer path (`/settings/tokenset` vs `/settings/tokensets/upload`).
 *
 * @param {string} url The requested URL.
 * @param {string|RegExp} match A URL substring or pattern.
 * @return {boolean} True on a match.
 */
function matches(url, match) {
	return match instanceof RegExp ? match.test(url) : url.indexOf(match) !== -1
}

/**
 * Put an answer ahead of the defaults.
 *
 * @param {string} method The HTTP method.
 * @param {string|RegExp} match A URL substring or pattern.
 * @param {number} status The HTTP status.
 * @param {*} body The JSON body, an Error to reject with, or undefined for a body that is not JSON.
 */
function answer(method, match, status, body) {
	routes.unshift([method, match, status, body])
}

/** The requests to a URL substring or pattern, optionally of one method. */
function sent(match, method) {
	return requests.filter(
		(r) =>
			matches(r.url, match) && (method === undefined || r.method === method),
	)
}

/** Flush pending promise chains across a few macrotask boundaries. */
async function flush(rounds = 10) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

/**
 * Build the settings page and load admin.js against it.
 *
 * @param {object} [options] Fixture options.
 * @param {string} [options.current] The active token set.
 * @param {object} [options.overrides] The saved overrides the editor loads.
 * @param {object} [options.state] Extra initial-state keys.
 * @param {boolean} [options.primaryDrives] Whether the primary-drives box starts ticked.
 * @param {boolean} [options.withSelect] Whether the page has the token set dropdown.
 */
async function mount({
	current = 'rijkshuisstijl',
	overrides = {},
	state = {},
	primaryDrives = false,
	withSelect = true,
	darkOverrides = {},
	darkDerived = {},
} = {}) {
	installInitialState({
		tokenSets: TOKEN_SETS,
		currentTokenSet: current,
		activePreview: null,
		iconPackSource: '',
		...state,
	})
	document.head.innerHTML =
		'<link rel="stylesheet" href="/apps/thematiq/runtime/css/custom-overrides.css?v=1">'
	document.body.innerHTML = `
		<div id="nldesign-settings" class="section">
			<select id="nldesign-token-set-select">
				${TOKEN_SETS.map((ts) => `<option value="${ts.id}" data-design-system="${ts.design_system || 'nldesign'}"${ts.id === current ? ' selected' : ''}>${ts.name}</option>`).join('')}
			</select>
			<span id="nldesign-design-system-badge"></span>
			<input type="checkbox" id="nldesign-primary-drives-components"${primaryDrives ? ' checked' : ''}>
			<button type="button" id="nldesign-reset-theme-btn">Reset</button>
		</div>
		<div class="nldesign-preview" id="nldesign-preview"></div>
		<div id="nldesign-token-editor"></div>
	`
	if (withSelect === false) {
		document.getElementById('nldesign-token-set-select').remove()
	}
	answer('GET', '/settings/overrides?', 200, {
		overrides,
		darkOverrides,
		darkDerived,
		registry: REGISTRY,
		tabs: { content: 'Content', status: 'Status', typography: 'Type' },
	})

	vi.resetModules()
	await import('../../js/lib/tokenTransforms.js?t=' + Math.random())
	await import('../../js/dialogs/admin-dialog.js?t=' + Math.random())
	await import('../../js/dialogs/save-overrides-dialog.js?t=' + Math.random())
	await import('../../js/admin.js?t=' + Math.random())
	await flush()
}

/** A token row's inputs and reset button. */
function row(name) {
	const el = document.querySelector('[data-token-row="' + name + '"]')
	return {
		el,
		picker: el.querySelector('.nldesign-color-picker'),
		text: el.querySelector('.nldesign-color-text, .nldesign-text-input'),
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

/** The save dialog, if one is open. */
function saveDialog() {
	return document.getElementById('nldesign-save-dialog-overlay')
}

/** Every toast the script raised, in order. */
function toasts() {
	return OC.Notification.showTemporary.mock.calls.map((call) => call[0])
}

/** The JSON body of the last request to a URL substring. */
function lastBody(match, method = 'POST') {
	const matching = sent(match, method)
	return JSON.parse(matching[matching.length - 1].body)
}

function save() {
	click(document.getElementById('nldesign-save-btn'))
	click(saveDialog().querySelector('.nldesign-dialog-confirm'))
}

describe('admin.js typed token values', () => {
	beforeEach(() => {
		requests = []
		routes = []
		installGlobals()
		installFetch()
		window.matchMedia = vi.fn(() => ({
			matches: false,
			addEventListener: vi.fn(),
		}))
	})

	afterEach(() => {
		document.body.innerHTML = ''
		delete window.HTMLElement.prototype.animate
		vi.restoreAllMocks()
	})

	describe('transparency', () => {
		// @spec openspec/specs/token-editor-ui/spec.md#scenario-an-administrator-makes-the-focus-colour-half-transparent
		it('lets an administrator make a colour half transparent', async () => {
			await mount()
			const r = row(BASE)
			type(r.text, '#154273')
			const alpha = r.el.querySelector('.nldesign-color-alpha')
			expect(alpha.getAttribute('aria-label')).toBe('Opacity of Primary')

			type(alpha, '50')

			expect(r.text.value).toBe('#15427380')
			expect(r.el.querySelector('.nldesign-color-alpha-number').value).toBe(
				'50',
			)
		})

		// @spec openspec/specs/token-editor-ui/spec.md#scenario-moving-the-picker-keeps-the-alpha
		it('keeps the alpha when the picker moves', async () => {
			await mount()
			const r = row(BASE)
			type(r.text, '#15427380')
			type(r.picker, '#aa0000')

			expect(r.text.value).toBe('#aa000080')
		})

		// @spec openspec/specs/token-editor-ui/spec.md#scenario-a-typed-8-digit-hex-updates-both-controls
		it('updates the picker and the opacity from a typed 8-digit hex', async () => {
			await mount()
			const r = row(BASE)
			type(r.text, '#15427340')

			expect(r.picker.value).toBe('#154273')
			expect(r.el.querySelector('.nldesign-color-alpha').value).toBe('25')
		})
	})

	describe('dark values', () => {
		// @spec openspec/specs/token-editor-ui/spec.md#scenario-an-empty-dark-value-is-derived-and-shown
		it('shows the derived dark value and saves an own one', async () => {
			answer('POST', '/settings/overrides', 200, { status: 'ok' })
			await mount({
				overrides: { [BASE]: '#154273' },
				darkDerived: { [BASE]: '#6c95c4' },
			})
			const dark = row(BASE).el.querySelector('.nldesign-dark-text')
			expect(dark.getAttribute('placeholder')).toBe('#6c95c4')
			expect(dark.getAttribute('aria-label')).toBe('Dark value of Primary')

			type(dark, '#5b9bd5')
			save()
			await flush()

			const body = lastBody('/settings/overrides')
			expect(body.darkOverrides).toEqual({ [BASE]: '#5b9bd5' })
			expect(body.overrides[BASE]).toBe('#154273')
		})

		it('draws a known dark value as a swatch beside the field and repaints it on input', async () => {
			await mount({ darkDerived: { [BASE]: '#6c95c4' } })
			const line = row(BASE).el.querySelector('.nldesign-token-dark')
			const fill = line.querySelector(
				'[data-dark-token] .nldesign-color-swatch-fill',
			)

			expect(line.classList.contains('nldesign-token-dark--known')).toBe(true)
			expect(fill.style.background).toBe('rgb(108, 149, 196)')

			type(line.querySelector('.nldesign-dark-text'), '#5b9bd5')
			expect(fill.style.background).toBe('rgb(91, 155, 213)')
		})

		it('draws no swatch while no dark value is known', async () => {
			await mount()
			const line = row(BASE).el.querySelector('.nldesign-token-dark')

			expect(line.classList.contains('nldesign-token-dark--known')).toBe(false)
			expect(line.querySelector('[data-dark-token]')).toBeNull()
		})

		// @spec openspec/specs/admin-settings/spec.md#scenario-the-dark-line-resets-on-its-own
		it('resets the dark line on its own, back to the derived value', async () => {
			await mount({
				overrides: { [HOVER]: '#f0f1f3' },
				darkOverrides: { [HOVER]: '#2b2e36' },
				darkDerived: { [HOVER]: '#24272d' },
			})
			const line = row(HOVER).el.querySelector('.nldesign-token-dark')
			const reset = line.querySelector('.nldesign-dark-reset-btn')
			const fill = line.querySelector(
				'[data-dark-token] .nldesign-color-swatch-fill',
			)

			expect(reset.getAttribute('aria-label')).toBe(
				'Reset the dark value of Background hover',
			)
			expect(reset.disabled).toBe(false)
			reset.click()

			expect(line.querySelector('.nldesign-dark-text').value).toBe('')
			expect(fill.style.background).toBe('rgb(36, 39, 45)')
			expect(row(HOVER).el.querySelector('.nldesign-color-text').value).toBe(
				'#f0f1f3',
			)
		})

		it('locks the dark reset with its row', async () => {
			await mount({ darkDerived: { [BASE]: '#6c95c4' } })

			expect(
				row(BASE).el.querySelector('.nldesign-dark-reset-btn').disabled,
			).toBe(true)
		})

		it('loads an own dark value into the field', async () => {
			await mount({
				overrides: { [BASE]: '#154273' },
				darkOverrides: { [BASE]: '#5b9bd5' },
			})

			expect(row(BASE).el.querySelector('.nldesign-dark-text').value).toBe(
				'#5b9bd5',
			)
		})
	})

	describe('a refused save', () => {
		it('names each token by its label and says why, saving nothing', async () => {
			answer('POST', '/settings/overrides', 400, {
				error: 'Some tokens were not saved: --animation-quick (not a valid duration value)',
				rejected: {
					[QUICK]: 'not a valid duration value',
					[BASE]: 'dark value: not a valid color value',
				},
			})
			await mount()
			type(row(BASE).text, '#154273')
			save()
			await flush()

			const message = toasts().pop()
			expect(message).toContain('Nothing was saved.')
			expect(message).toContain(
				'Animation fast (--animation-quick): use a number with ms or s, up to 5 seconds',
			)
			expect(message).toContain(
				'Primary (--color-primary-element), dark value: this is not a colour',
			)
			expect(toasts()).not.toContain('Token overrides saved.')
		})

		it('keeps the server reason it does not know', async () => {
			answer('POST', '/settings/overrides', 400, {
				error: 'x',
				rejected: { [FONT]: 'something new' },
			})
			await mount()
			type(row(BASE).text, '#154273')
			save()
			await flush()

			expect(toasts().pop()).toContain(
				'Font (--nldesign-font-family): something new',
			)
		})
	})

	describe('motion', () => {
		it('saves a duration from a number and a unit', async () => {
			answer('POST', '/settings/overrides', 200, { status: 'ok' })
			await mount()
			const el = row(QUICK).el
			type(el.querySelector('.nldesign-duration-number'), '150')
			const unit = el.querySelector('.nldesign-duration-unit')
			unit.value = 'ms'
			unit.dispatchEvent(new window.Event('change', { bubbles: true }))
			save()
			await flush()

			expect(lastBody('/settings/overrides').overrides[QUICK]).toBe('150ms')
		})

		// @spec openspec/specs/token-editor-ui/spec.md#scenario-an-administrator-picks-a-custom-easing-curve
		it('builds a custom easing curve from four numbers', async () => {
			answer('POST', '/settings/overrides', 200, { status: 'ok' })
			await mount()
			const el = row(EASING).el
			const select = el.querySelector('.nldesign-easing-select')
			expect(select.getAttribute('aria-label')).toBe('Animation easing')
			select.value = 'custom'
			select.dispatchEvent(new window.Event('change', { bubbles: true }))
			const fields = el.querySelectorAll('.nldesign-easing-point')
			expect(fields).toHaveLength(4)
			;['0.2', '0', '0', '1'].forEach((v, i) => type(fields[i], v))
			save()
			await flush()

			expect(lastBody('/settings/overrides').overrides[EASING]).toBe(
				'cubic-bezier(0.2, 0, 0, 1)',
			)
		})

		// @spec openspec/specs/token-editor-ui/spec.md#scenario-the-motion-preview-can-be-followed-by-eye
		it('plays Animation fast and Animation slow slowed down and repeated, stating the real values', async () => {
			const animate = vi.fn()
			window.HTMLElement.prototype.animate = animate
			await mount({
				overrides: { [QUICK]: '400ms', [EASING]: 'ease-in' },
			})
			const labels = [
				...document.querySelectorAll('.nldesign-motion-label'),
			].map((label) => label.textContent)
			expect(labels).toEqual(['Animation fast', 'Animation slow'])

			click(document.querySelector('.nldesign-motion-play'))

			expect(animate).toHaveBeenCalledTimes(2)
			expect(animate.mock.calls[0][1]).toEqual({
				duration: 2000,
				easing: 'ease-in',
				iterations: 4,
				direction: 'alternate',
			})
			// Animation slow has no own value here: Nextcloud's 300ms.
			expect(animate.mock.calls[1][1].duration).toBe(1500)
			expect(
				document.querySelector('.nldesign-motion-readout').textContent,
			).toBe(
				'Animation fast 400ms, Animation slow 300ms, easing ease-in. Played 5 times slower than real, there and back twice.',
			)
		})

		it('starts over on a second press, and only says it slowed down what it played', async () => {
			await mount({ overrides: { [QUICK]: '400ms' } })
			const readout = () =>
				document.querySelector('.nldesign-motion-readout').textContent
			click(document.querySelector('.nldesign-motion-play'))
			expect(readout()).not.toContain('Played')

			const running = { cancel: vi.fn() }
			window.HTMLElement.prototype.animate = vi.fn()
			window.HTMLElement.prototype.getAnimations = () => [running]
			click(document.querySelector('.nldesign-motion-play'))

			expect(running.cancel).toHaveBeenCalledTimes(2)
			expect(readout()).toContain('Played 5 times slower')
			delete window.HTMLElement.prototype.getAnimations
		})

		it('labels the unit select after its row', async () => {
			await mount()
			expect(
				row(QUICK)
					.el.querySelector('.nldesign-duration-unit')
					.getAttribute('aria-label'),
			).toBe('Unit of Animation fast')
		})

		it('keeps the preview still and says the values under reduced motion', async () => {
			window.matchMedia = vi.fn((q) => ({
				matches: q.indexOf('reduce') !== -1,
				addEventListener: vi.fn(),
			}))
			const animate = vi.fn()
			window.HTMLElement.prototype.animate = animate
			await mount({ overrides: { [QUICK]: '400ms' } })
			click(document.querySelector('.nldesign-motion-play'))

			expect(animate).not.toHaveBeenCalled()
			expect(
				document.querySelector('.nldesign-motion-readout').textContent,
			).toBe('Animation fast 400ms, Animation slow 300ms, easing ease.')
		})
	})

	// @spec openspec/specs/token-editor-ui/spec.md#scenario-an-edit-flows-through-a-reference
	describe('references', () => {
		it('shows the value a reference resolves to beside the row, and nothing for a plain value', async () => {
			document.documentElement.style.setProperty(BUTTON, '#a00078')
			await mount({ overrides: { [BASE]: 'var(' + BUTTON + ')' } })

			const r = row(BASE)
			const resolved = r.el.querySelector('[data-token-resolved]')
			expect(r.text.value).toBe('var(' + BUTTON + ')')
			expect(resolved.textContent).toBe('refers to ' + BUTTON + ': #a00078')

			type(r.text, '#154273')
			expect(resolved.textContent).toBe('')

			type(r.text, 'var(' + EASING + ')')
			expect(resolved.textContent).toBe('refers to ' + EASING)
			document.documentElement.style.removeProperty(BUTTON)
		})
	})
})
