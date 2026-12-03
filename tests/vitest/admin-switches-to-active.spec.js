/**
 * @vitest-environment jsdom
 *
 * "To the active token set" in the side card Now active of Scheduled switches
 * (js/admin-switches-panel.js): it opens the active set's page and follows a
 * change of the active set (#2574).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('To the active token set', () => {
	let added = []

	beforeEach(async () => {
		window.t = (app, text) => text
		document.body.innerHTML = `
			<section class="thematiq-panel" data-thematiq-panel="switches" hidden>
				<a href="#set/nextcloud" class="thematiq-switches-panel__to-active">To the active token set</a>
			</section>`
		const original = document.addEventListener.bind(document)
		vi.spyOn(document, 'addEventListener').mockImplementation(
			(type, listener, options) => {
				added.push([type, listener, options])
				original(type, listener, options)
			},
		)
		vi.resetModules()
		await import('../../js/admin-switches-panel.js?t=' + Math.random())
	})

	afterEach(() => {
		vi.restoreAllMocks()
		added.forEach(([type, listener, options]) =>
			document.removeEventListener(type, listener, options),
		)
		added = []
	})

	const href = () =>
		document
			.querySelector('.thematiq-switches-panel__to-active')
			.getAttribute('href')

	it('follows the active set the switches status reports', () => {
		document.dispatchEvent(
			new CustomEvent('thematiq:scheduled-switches', {
				detail: {
					switches: [],
					status: { activeTokenSet: 'gemeente zuid' },
				},
			}),
		)
		expect(href()).toBe('#set/gemeente%20zuid')
	})

	it('follows a set applied on the page', () => {
		document.dispatchEvent(
			new CustomEvent('thematiq:theme-applied', {
				detail: { tokenSet: 'lasuite' },
			}),
		)
		expect(href()).toBe('#set/lasuite')
	})

	it('keeps its address when no set is named', () => {
		document.dispatchEvent(
			new CustomEvent('thematiq:scheduled-switches', {
				detail: { switches: [], status: {} },
			}),
		)
		expect(href()).toBe('#set/nextcloud')
	})
})
