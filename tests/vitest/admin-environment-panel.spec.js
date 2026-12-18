/**
 * @vitest-environment jsdom
 *
 * The environment marker panel (js/admin-environment-panel.js, the
 * TqEnvironmentMarker board): the template's line in the header; the head's
 * Documentation link stays in the head and the panel adds no action of its own.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const PAGE = `
	<section id="thematiq-page-header">
		<h1 class="thematiq-page-header__title">Themes and appearance</h1>
		<div class="thematiq-page-header__actions"><a id="nldesign-doc-link" class="thematiq-page-header__action button" href="https://docs.example/thematiq">Documentation</a></div>
		<nav class="thematiq-page-header__crumbs"></nav>
		<p class="thematiq-page-header__intro"></p>
	</section>
	<div id="thematiq-lead-line"></div>
	<div class="thematiq-tab-actions" id="thematiq-tab-actions"></div>
	<div id="nldesign-settings">
		<section class="thematiq-panel" data-thematiq-panel="environment" hidden>
			<p class="thematiq-environment-panel__line"> Environment: test, set in config.php </p>
			<div class="thematiq-environment-panel__samples"><span class="thematiq-environment-panel__logo"></span></div>
		</section>
	</div>
`

describe('Environment marker panel', () => {
	let added = []

	beforeEach(async () => {
		window.t = (app, text) => text
		window.OCP = {
			InitialState: {
				loadState: (app, key, fallback) =>
					app === 'core' && key === 'capabilities'
						? {
								nldesign: {
									logos: {
										emblem: '/apps/thematiq/img/logos/zuiddrecht-emblem.svg',
									},
								},
							}
						: fallback,
			},
		}
		window.scrollTo = vi.fn()
		document.body.innerHTML = PAGE
		window.history.replaceState(null, '', window.location.pathname)
		for (const target of [window, document]) {
			const original = target.addEventListener.bind(target)
			vi.spyOn(target, 'addEventListener').mockImplementation(
				(type, listener, options) => {
					added.push([target, type, listener])
					original(type, listener, options)
				},
			)
		}
		vi.resetModules()
		await import('../../js/admin-panels.js?t=' + Math.random())
		await import('../../js/admin-environment-panel.js?t=' + Math.random())
		window.history.replaceState(null, '', '#environment')
		window.dispatchEvent(new HashChangeEvent('hashchange'))
	})

	afterEach(() => {
		vi.restoreAllMocks()
		added.forEach(([target, type, listener]) =>
			target.removeEventListener(type, listener),
		)
		added = []
		document.body.innerHTML = ''
		delete window.ThematiqPanels
		delete window.OCP
		delete document.documentElement.dataset.thematiqOpenPanel
	})

	it('puts the template line in the header', () => {
		expect(
			document.querySelector('.thematiq-page-header__title').textContent,
		).toBe('Environment marker')
		expect(document.querySelector('#thematiq-lead-line').textContent).toBe(
			'Environment: test, set in config.php',
		)
	})

	it('keeps Documentation in the head and puts no action in the row under it', () => {
		expect(
			document.querySelector(
				'.thematiq-page-header__actions #nldesign-doc-link',
			),
		).not.toBeNull()
		expect(
			document.getElementById('thematiq-tab-actions').childNodes,
		).toHaveLength(0)
	})

	it("gives the marker previews the set's emblem", () => {
		expect(
			document
				.querySelector('.thematiq-environment-panel__samples')
				.style.getPropertyValue('--thematiq-environment-emblem'),
		).toBe('url("/apps/thematiq/img/logos/zuiddrecht-emblem.svg")')
	})
})
