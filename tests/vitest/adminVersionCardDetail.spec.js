/**
 * @vitest-environment jsdom
 *
 * The version card's First-time setup detail names the set as the page does, with its version
 * (js/admin-version-card.js, REQ-TQFS-012).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-version-card-shows-the-setup-and-runs-it-again-req-tqfs-012
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const CARD = `
	<section id="thematiq-version-card">
		<dd class="thematiq-version-card__version">-</dd>
		<dd class="thematiq-version-card__configured">-</dd>
		<dd class="thematiq-version-card__nextcloud">-</dd>
		<span class="thematiq-version-card__state">-</span>
		<span class="thematiq-version-card__detail"></span>
		<button type="button" class="thematiq-version-card__setup">Set up again</button>
		<button type="button" class="thematiq-version-card__walkthrough">Apps menu walkthrough</button>
		<p class="thematiq-version-card__walkthrough-note" id="thematiq-version-card-walkthrough-note" hidden>Not available</p>
		<p class="thematiq-version-card__locked" hidden>Managed</p>
	</section>`

const SETS = [
	{ id: 'zuiddrecht', name: 'Gemeente Zuiddrecht' },
	{ id: 'rijkshuisstijl', name: 'Rijkshuisstijl', licence: { version: '18.0.1' } },
	{
		id: 'denhaag',
		name: "Gemeente 's-Gravenhage",
		upstreamVersion: '2.0.0',
		licence: { version: '1.0.0' },
	},
]

/**
 * Load the card script over the page.
 *
 * @return {Promise<void>}
 */
async function load() {
	vi.resetModules()
	await import('../../js/admin-version-card.js?t=' + Math.random())
	await new Promise((resolve) => setTimeout(resolve, 0))
}

describe('the version card detail', () => {
	beforeEach(() => {
		document.body.innerHTML = CARD
		window.OC = {
			requestToken: 'token',
			generateUrl: (path) => '/index.php' + path,
		}
		window.OCP = {
			InitialState: {
				loadState: (app, key, fallback) =>
					app === 'thematiq' && key === 'tokenSets' ? SETS : fallback,
			},
		}
		// Nextcloud's t() escapes placeholders unless told not to.
		window.t = vi.fn((app, text, vars, count, options) =>
			text.replace(/{(\w+)}/g, (match, key) => {
				const value = String(vars[key])
				return options && options.escape === false
					? value
					: value.replace(/'/g, '&#039;')
			}),
		)
		vi.stubGlobal(
			'fetch',
			vi.fn(() =>
				Promise.resolve({ ok: false, json: () => Promise.resolve(null) }),
			),
		)
	})

	afterEach(() => {
		document.body.innerHTML = ''
		vi.unstubAllGlobals()
		delete window.OC
		delete window.OCP
		delete window.t
	})

	it('names the set by its name, with its version when it has one (#2496)', async () => {
		await load()
		const { describe: lines } = window.thematiqVersionCard
		const completed = (tokenSet) =>
			lines({
				completed: { by: 'admin', at: '2026-11-27T13:52:00' },
				current: { tokenSet },
			}).detail
		expect(completed('zuiddrecht')).toBe('Token set Gemeente Zuiddrecht applied')
		expect(completed('rijkshuisstijl')).toBe(
			'Token set Rijkshuisstijl, version 18.0.1, applied',
		)
		expect(completed('denhaag')).toBe(
			"Token set Gemeente 's-Gravenhage, version 2.0.0, applied",
		)
		expect(completed('custom-unknown')).toBe('Token set custom-unknown applied')
		expect(
			lines({ configured: true, current: { tokenSet: 'zuiddrecht' } }).detail,
		).toBe('Token set Gemeente Zuiddrecht')
		expect(
			lines({ configured: true, current: { tokenSet: 'rijkshuisstijl' } })
				.detail,
		).toBe('Token set Rijkshuisstijl, version 18.0.1')
	})

	it('marks "Apps menu walkthrough" unavailable with the reason when the page has no apps menu (#2513)', async () => {
		await load()
		const button = document.querySelector('.thematiq-version-card__walkthrough')
		const note = document.querySelector(
			'.thematiq-version-card__walkthrough-note',
		)
		// aria-disabled, not disabled: still reachable by keyboard, and it announces why.
		expect(button.disabled).toBe(false)
		expect(button.getAttribute('aria-disabled')).toBe('true')
		expect(note.hidden).toBe(false)
		expect(button.getAttribute('aria-describedby')).toBe(note.id)

		// A press does nothing, even when a replay turns up later without the card noticing.
		window.thematiqAppMenuReplay = vi.fn()
		button.click()
		expect(window.thematiqAppMenuReplay).not.toHaveBeenCalled()
		delete window.thematiqAppMenuReplay
	})

	it('offers it without the note when the apps menu is there, and replays the tour (#2513)', async () => {
		window.thematiqAppMenuReplay = vi.fn()
		await load()
		const button = document.querySelector('.thematiq-version-card__walkthrough')
		expect(button.hasAttribute('aria-disabled')).toBe(false)
		expect(button.hasAttribute('aria-describedby')).toBe(false)
		expect(
			document.querySelector('.thematiq-version-card__walkthrough-note')
				.hidden,
		).toBe(true)
		button.click()
		expect(window.thematiqAppMenuReplay).toHaveBeenCalled()
		delete window.thematiqAppMenuReplay
	})
})
