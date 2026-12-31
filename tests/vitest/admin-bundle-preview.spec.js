/**
 * @vitest-environment jsdom
 *
 * Uploading a configuration bundle (js/admin.js with
 * js/dialogs/bundle-preview-dialog.js): the panel first asks the server what
 * the file would change, shows it, and applies only on Apply (#2586).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/config-portability/spec.md#requirement-the-panel-previews-an-upload-before-it-applies
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const CHANGES = [
	{
		section: 'tokenSet',
		from: { id: 'nextcloud', name: 'Nextcloud (Base)' },
		to: { id: 'custom-zuiddrecht', name: 'Gemeente Zuid & Drecht' },
	},
	{ section: 'toggles', added: 0, changed: 1, removed: 0 },
	{ section: 'layoutOptions', added: 0, changed: 4, removed: 0 },
	{ section: 'disabledApps', added: 2, changed: 0, removed: 1 },
	{ section: 'customOverridesCss', added: 3, changed: 0, removed: 0 },
	{ section: 'customTokenSets', added: 1, changed: 1, removed: 0 },
	{ section: 'scheduledSwitches', added: 1, changed: 0, removed: 0 },
	{ section: 'documentStyle', added: 0, changed: 1, removed: 0 },
]

const BUNDLE_TEXT = '{"format":"nldesign-config-bundle"}'

let previewAnswer
let applyAnswer
let applyHeld
let posts

// Like Nextcloud's t(): placeholder values are HTML-escaped unless `escape: false` is passed.
function escapeHtml(value) {
	return String(value)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#039;')
}

// Like the DOMPurify pass in Nextcloud's t(), on unless `sanitize: false` is passed:
// the text is parsed as HTML and written out again, without its tags.
function sanitizeHtml(html) {
	const parsed = document.createElement('div')
	parsed.innerHTML = html
	return parsed.innerHTML.replace(/<[^>]*>/g, '')
}

function install() {
	global.t = (app, text, params, count, options) => {
		const filled =
			params === undefined
				? text
				: Object.keys(params).reduce(
						(acc, key) =>
							acc.replace(
								'{' + key + '}',
								options && options.escape === false
									? params[key]
									: escapeHtml(params[key]),
							),
						text,
					)
		return options && options.sanitize === false ? filled : sanitizeHtml(filled)
	}
	global.n = (app, singular, plural, count) => (count === 1 ? singular : plural)
	global.OC = {
		generateUrl: (url) => url,
		linkTo: (app, path) => path,
		requestToken: 'test-token',
		Notification: { showTemporary: vi.fn() },
		dialogs: { confirm: vi.fn() },
	}
	global.OCP = { InitialState: { loadState: (app, key, fallback) => fallback } }
	posts = []
	global.fetch = vi.fn((url, options = {}) => {
		let answer = { status: 200, body: {} }
		if (url.indexOf('/settings/config/import') !== -1) {
			const dryRun = options.body.get('dryRun') === '1'
			posts.push({ dryRun, file: options.body.get('file') })
			answer = dryRun ? previewAnswer : applyAnswer
			if (!dryRun && applyHeld) {
				// Answered only when the test releases it.
				return new Promise((resolve) => {
					applyHeld.release = () =>
						resolve({
							status: answer.status,
							ok: true,
							json: () => Promise.resolve(answer.body),
						})
				})
			}
		}
		return Promise.resolve({
			status: answer.status,
			ok: answer.status < 400,
			json: () => Promise.resolve(answer.body),
		})
	})
}

async function flush(rounds = 10) {
	for (let i = 0; i < rounds; i++) {
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

async function load() {
	document.body.innerHTML = `
		<div id="nldesign-settings" class="section">
			<button type="button" id="nldesign-config-bundle-download-btn"></button>
			<input type="file" id="nldesign-config-bundle-input">
			<button type="button" id="nldesign-config-bundle-upload-btn"></button>
			<div id="nldesign-config-bundle-result" class="nldesign-import-result" style="display:none"></div>
		</div>
	`
	vi.resetModules()
	await import('../../js/dialogs/admin-dialog.js?t=' + Math.random())
	await import('../../js/dialogs/bundle-preview-dialog.js?t=' + Math.random())
	await import('../../js/admin.js?t=' + Math.random())
	await flush()
}

const $ = (id) => document.getElementById(id)
const dialog = () => document.getElementById('thematiq-bundle-preview-dialog')
const buttons = () => [
	...dialog().querySelectorAll('.thematiq-admin-dialog__foot button'),
]

async function upload(name = 'zuiddrecht.json', text = BUNDLE_TEXT) {
	const input = $('nldesign-config-bundle-input')
	Object.defineProperty(input, 'files', {
		value: [new File([text], name, { type: 'application/json' })],
		configurable: true,
	})
	input.dispatchEvent(new Event('change'))
	await flush()
}

describe('uploading a configuration bundle', () => {
	beforeEach(() => {
		install()
		previewAnswer = {
			status: 200,
			body: { applied: false, dryRun: true, sections: {}, changes: CHANGES },
		}
		applyAnswer = { status: 200, body: { applied: true, sections: {} } }
		applyHeld = null
	})

	afterEach(() => {
		document.body.innerHTML = ''
		delete window.ThematiqAdminDialog
		delete window.ThematiqBundlePreviewDialog
		vi.restoreAllMocks()
	})

	/**
	 * @spec openspec/specs/admin-settings/spec.md#successful-upload-refreshes-panel-state
	 */
	// @spec openspec/specs/config-portability/spec.md#scenario-the-panel-shows-what-an-upload-would-change
	it('shows what the file would change, per section, before applying anything', async () => {
		await load()
		await upload()

		expect(posts).toHaveLength(1)
		expect(posts[0].dryRun).toBe(true)
		expect(dialog().tagName).toBe('DIALOG')
		expect(dialog().querySelector('h2').textContent).toBe(
			'Apply this configuration?',
		)
		expect(
			dialog().querySelector('.thematiq-admin-dialog__lead').textContent,
		).toBe(
			'Applying zuiddrecht.json changes the following. Nothing changes until you choose Apply.',
		)
		expect(
			[
				...dialog().querySelectorAll(
					'.thematiq-admin-dialog__list--changes li',
				),
			].map((li) => li.textContent),
		).toEqual([
			'Token set: Nextcloud (Base) → Gemeente Zuid & Drecht',
			'Display options: 1 option changes',
			'Layout: 4 options change',
			'Theme per app: 2 apps turned off, 1 app turned on',
			'Token overrides: 3 added',
			'Own token sets: 1 added, 1 changed',
			'Scheduled switches: 1 added',
			'Extra footer line: changes',
		])
		expect(buttons().map((b) => b.textContent)).toEqual(['Cancel', 'Apply'])
	})

	// @spec openspec/specs/config-portability/spec.md#scenario-cancel-applies-nothing
	it('applies nothing on Cancel and gives focus back to the upload button', async () => {
		await load()
		const uploadBtn = $('nldesign-config-bundle-upload-btn')
		uploadBtn.focus()
		uploadBtn.click()
		$('nldesign-config-bundle-download-btn').focus()
		await upload()

		buttons()[0].click()
		await flush()

		expect(dialog()).toBeNull()
		expect(posts).toHaveLength(1)
		expect($('nldesign-config-bundle-result').style.display).toBe('none')
		expect(document.activeElement).toBe(uploadBtn)
	})

	it('gives focus back to the visible header action when no button had focus', async () => {
		await load()
		const header = document.createElement('button')
		header.type = 'button'
		header.dataset.thematiqPresses = 'nldesign-config-bundle-upload-btn'
		document.body.appendChild(header)
		const uploadBtn = $('nldesign-config-bundle-upload-btn')
		uploadBtn.hidden = true
		// A mouse click in Safari leaves focus on the page, not on the button.
		document.activeElement.blur()
		uploadBtn.click()
		await upload()

		buttons()[0].click()
		await flush()

		expect(dialog()).toBeNull()
		expect(document.activeElement).toBe(header)
	})

	it('keeps focus in the dialog while Apply is in flight', async () => {
		applyHeld = {}
		await load()
		await upload()

		const apply = buttons()[1]
		apply.focus()
		apply.click()
		await flush()

		const title = dialog().querySelector('h2')
		expect(apply.disabled).toBe(true)
		expect(document.activeElement).toBe(title)
		expect(title.getAttribute('tabindex')).toBe('-1')
		expect(dialog().hasAttribute('tabindex')).toBe(false)
		document.activeElement.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
		)
		expect(dialog()).not.toBeNull()
	})

	it('gives focus back to the control that had it, however often the dialog goes busy', async () => {
		await load()
		const handle = window.ThematiqAdminDialog.open({
			id: 'busy-twice',
			title: 'Busy twice',
			actions: [{ label: 'Save', onClick: () => {} }],
		})
		const save = handle.el.querySelector('button.thematiq-admin-dialog__button')
		const title = handle.el.querySelector('h2')
		save.focus()

		handle.busy(true)
		handle.busy(true)
		expect(document.activeElement).toBe(title)
		handle.busy(false)

		expect(save.disabled).toBe(false)
		expect(document.activeElement).toBe(save)
		expect(title.hasAttribute('tabindex')).toBe(false)
		handle.close()
	})

	it('gives focus back to the upload button when the import fails after Apply', async () => {
		applyAnswer = { status: 500, body: { applied: false } }
		await load()
		const uploadBtn = $('nldesign-config-bundle-upload-btn')
		uploadBtn.focus()
		uploadBtn.click()
		await upload()

		buttons()[1].focus()
		buttons()[1].click()
		await flush()

		expect(dialog()).toBeNull()
		expect(document.activeElement).toBe(uploadBtn)
	})

	it('shows a name or file name with markup in it as it is', async () => {
		previewAnswer.body.changes = [
			{
				section: 'tokenSet',
				from: { id: 'nextcloud', name: 'Nextcloud (Base)' },
				to: { id: 'custom-x', name: 'Huisstijl <b>X</b> & co' },
			},
		]
		await load()
		await upload('<zuid>.json')

		expect(
			dialog().querySelector('.thematiq-admin-dialog__lead').textContent,
		).toBe(
			'Applying <zuid>.json changes the following. Nothing changes until you choose Apply.',
		)
		expect(
			dialog().querySelector('.thematiq-admin-dialog__list--changes li')
				.textContent,
		).toBe('Token set: Nextcloud (Base) → Huisstijl <b>X</b> & co')
	})

	it('ignores Escape while Apply is in flight, then reloads as before', async () => {
		applyHeld = {}
		await load()
		await upload()
		const later = window.setTimeout.bind(window)
		const reload = vi
			.spyOn(window, 'setTimeout')
			.mockImplementation((fn, ms) => (ms === 1200 ? 0 : later(fn, ms)))

		buttons()[1].click()
		await flush()
		dialog().dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
		)
		dialog().querySelector('.thematiq-admin-dialog__close').click()
		expect(dialog()).not.toBeNull()

		applyHeld.release()
		await flush()
		expect(dialog()).toBeNull()
		expect(reload).toHaveBeenCalledWith(expect.any(Function), 1200)
	})

	it('closes on Escape before Apply, applying nothing', async () => {
		await load()
		await upload()

		dialog().dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
		)
		await flush()

		expect(dialog()).toBeNull()
		expect(posts).toHaveLength(1)
	})

	it('refuses a file over the size limit before sending it', async () => {
		await load()
		await upload('large.json', 'x'.repeat(256 * 1024 + 1))

		expect(posts).toHaveLength(0)
		expect(dialog()).toBeNull()
		expect($('nldesign-config-bundle-result').textContent).toBe(
			'Import failed — nothing was applied: The file is larger than 256 KB.',
		)
	})

	/**
	 * @spec openspec/specs/admin-settings/spec.md#successful-upload-refreshes-panel-state
	 */
	// @spec openspec/specs/config-portability/spec.md#scenario-apply-imports-the-previewed-file-once
	it('posts the previewed contents once on Apply and reloads as before', async () => {
		await load()
		await upload()
		// The reload after the line is not run here; every other timer is.
		const later = window.setTimeout.bind(window)
		const reload = vi
			.spyOn(window, 'setTimeout')
			.mockImplementation((fn, ms) => (ms === 1200 ? 0 : later(fn, ms)))

		const apply = buttons()[1]
		apply.click()
		apply.click()
		await flush()

		const applied = posts.filter((post) => post.dryRun === false)
		expect(applied).toHaveLength(1)
		expect(await applied[0].file.text()).toBe(BUNDLE_TEXT)
		expect(await posts[0].file.text()).toBe(BUNDLE_TEXT)
		expect(dialog()).toBeNull()
		const result = $('nldesign-config-bundle-result')
		expect(result.textContent).toBe(
			'Configuration imported successfully. Reloading…',
		)
		expect(result.classList.contains('nldesign-import-result--success')).toBe(
			true,
		)
		expect(reload).toHaveBeenCalledWith(expect.any(Function), 1200)
	})

	it('names the reason when the import is refused after Apply', async () => {
		applyAnswer = {
			status: 400,
			body: {
				applied: false,
				errors: [
					{ section: 'config', message: 'Unresolvable token set "x".' },
				],
			},
		}
		await load()
		await upload()

		buttons()[1].click()
		await flush()

		expect(dialog()).toBeNull()
		expect($('nldesign-config-bundle-result').textContent).toBe(
			'Import failed — nothing was applied: [config] Unresolvable token set "x".',
		)
	})

	// @spec openspec/specs/config-portability/spec.md#scenario-a-bundle-that-changes-nothing-says-so
	it('says so and offers only Close when nothing would change', async () => {
		previewAnswer.body.changes = []
		await load()
		await upload('production.json')

		expect(dialog().querySelector('h2').textContent).toBe('Nothing to change')
		expect(
			dialog().querySelector('.thematiq-admin-dialog__lead').textContent,
		).toBe(
			'production.json holds the configuration this server already has. Nothing would change.',
		)
		expect(buttons().map((b) => b.textContent)).toEqual(['Close'])

		buttons()[0].click()
		await flush()
		expect(dialog()).toBeNull()
		expect(posts).toHaveLength(1)
	})

	/**
	 * @spec openspec/specs/admin-settings/spec.md#failed-upload-shows-the-full-error-listing-and-changes-nothing
	 */
	it('lists every section error of a refused bundle, opens no dialog and applies nothing', async () => {
		previewAnswer = {
			status: 400,
			body: {
				errors: [
					{ section: 'customTokenSets', message: 'Token not allowed.' },
					{ section: 'layout', message: 'Unknown option headerStyle.' },
				],
			},
		}
		await load()
		const reload = vi.spyOn(window, 'setTimeout')
		await upload()

		expect(dialog()).toBeNull()
		expect(posts).toHaveLength(1)
		expect(posts[0].dryRun).toBe(true)
		expect(posts.filter((post) => post.dryRun === false)).toHaveLength(0)
		expect(reload).not.toHaveBeenCalledWith(expect.any(Function), 1200)
		const result = $('nldesign-config-bundle-result')
		expect(result.textContent).toContain('[customTokenSets] Token not allowed.')
		expect(result.textContent).toContain('[layout] Unknown option headerStyle.')
		expect(result.classList.contains('nldesign-import-result--error')).toBe(true)
	})

	// @spec openspec/specs/config-portability/spec.md#scenario-an-invalid-file-is-refused-without-a-dialog
	it('shows why an invalid file is refused, without a dialog', async () => {
		previewAnswer = {
			status: 400,
			body: { error: 'The uploaded file does not contain valid JSON' },
		}
		await load()
		await upload()

		expect(dialog()).toBeNull()
		expect(posts).toHaveLength(1)
		const result = $('nldesign-config-bundle-result')
		expect(result.textContent).toBe(
			'Import failed — nothing was applied: The uploaded file does not contain valid JSON.',
		)
		expect(result.classList.contains('nldesign-import-result--error')).toBe(true)
	})
})
