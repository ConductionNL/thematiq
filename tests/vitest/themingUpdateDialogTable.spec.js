/**
 * @vitest-environment jsdom
 *
 * The theming sync dialog lists each differing setting in a Setting /
 * Current / Proposed table (it replaced the old preview boxes), titles the
 * set it proposes, and offers Cancel and Update theme.
 *
 * @spec openspec/specs/theming-sync-dialog/spec.md
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

async function load() {
	vi.resetModules()
	await import('../../js/dialogs/admin-dialog.js?t=' + Math.random())
	await import('../../js/dialogs/theming-update-dialog.js?t=' + Math.random())
}

function open(options) {
	return window.ThematiqThemingUpdateDialog.open({
		opener: document.body,
		onConfirm: () => {},
		...options,
	})
}

const DIFFS = [
	{
		label: 'Primary color',
		kind: 'color',
		current: '#00679e',
		proposed: '#154273',
	},
	{
		label: 'Background color',
		kind: 'color',
		current: '#ffffff',
		proposed: '#f3f3f3',
	},
]

describe('theming sync dialog: the Current / Proposed table', () => {
	beforeEach(async () => {
		document.body.innerHTML = ''
		window.t = (app, text, values) =>
			text.replace(/\{(\w+)\}/g, (m, k) =>
				values && values[k] !== undefined ? values[k] : m,
			)
		await load()
	})

	afterEach(() => {
		delete window.t
	})

	it('lists every differing setting with its current and proposed value', () => {
		const dialog = open({ setName: 'Rijkshuisstijl', diffs: DIFFS })
		const el = dialog.el

		const heads = [...el.querySelectorAll('th')].map((th) =>
			th.textContent.trim(),
		)
		expect(heads).toEqual(['Setting', 'Current', 'Proposed'])

		const rows = [...el.querySelectorAll('tbody tr')].map((tr) =>
			[...tr.querySelectorAll('td, th')].map((c) => c.textContent.trim()),
		)
		expect(rows).toHaveLength(2)
		expect(rows[0][0]).toBe('Primary color')
		expect(rows[0][1]).toContain('#00679e')
		expect(rows[0][2]).toContain('#154273')
		expect(rows[1][0]).toBe('Background color')
		expect(rows[1][2]).toContain('#f3f3f3')

		expect(el.textContent).toContain(
			'Update the Nextcloud theme to Rijkshuisstijl?',
		)
	})

	it('offers Cancel and Update theme, and Reset theme for the stock set', () => {
		let el = open({ setName: 'Rijkshuisstijl', diffs: DIFFS }).el
		expect(el.querySelector('.nldesign-dialog-cancel').textContent.trim()).toBe(
			'Cancel',
		)
		expect(el.querySelector('.nldesign-dialog-confirm').textContent.trim()).toBe(
			'Update theme',
		)
		document.body.innerHTML = ''

		el = open({ mode: 'reset', diffs: DIFFS }).el
		expect(el.textContent).toContain('Reset the Nextcloud theme to the default?')
		expect(el.querySelector('.nldesign-dialog-confirm').textContent.trim()).toBe(
			'Reset theme',
		)
	})
})
