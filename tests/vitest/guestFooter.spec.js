/**
 * @vitest-environment jsdom
 *
 * The guest pages' footer line in the light workplace: js/guest-footer.js
 * joins the organisation's name and the slogan with a middle dot where
 * Nextcloud writes a dash.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

import { afterEach, describe, expect, it, vi } from 'vitest'

async function loadScript() {
	vi.resetModules()
	await import('../../js/guest-footer.js?t=' + Math.random())
}

function footer(inner) {
	document.body.innerHTML =
		'<footer class="guest-box"><p class="info">' + inner + '</p></footer>'
}

const line = () => document.querySelector('footer.guest-box p.info').textContent

describe('guest footer', () => {
	afterEach(() => {
		document.body.innerHTML = ''
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-the-403-page-in-conduction-new
	it('swaps the dash between the name and the slogan for a middle dot', async () => {
		footer(
			'<a href="https://conduction.nl" class="entity-name">Conduction</a> – Demo-omgeving, alle gegevens zijn verzonnen',
		)
		await loadScript()
		expect(line()).toBe(
			'Conduction · Demo-omgeving, alle gegevens zijn verzonnen',
		)
	})

	it('keeps the legal links and the name link', async () => {
		footer(
			'<a href="/" class="entity-name">Conduction</a> – Slogan<br><span class="footer__legal-links"><a href="/i">Impressum</a></span>',
		)
		await loadScript()
		expect(document.querySelector('a.entity-name').textContent).toBe(
			'Conduction',
		)
		expect(document.querySelector('.footer__legal-links a').textContent).toBe(
			'Impressum',
		)
		expect(line()).toBe('Conduction · SloganImpressum')
	})

	it('leaves a line without a dash after the name alone', async () => {
		footer(
			'<a href="/" class="entity-name">Conduction</a> · werkplek op Nextcloud',
		)
		await loadScript()
		expect(line()).toBe('Conduction · werkplek op Nextcloud')
	})

	it('leaves a dash inside the slogan alone', async () => {
		footer(
			'<a href="/" class="entity-name">Gemeente</a> – Samen-werken – overal',
		)
		await loadScript()
		expect(line()).toBe('Gemeente · Samen-werken – overal')
	})

	it('does nothing on a page without the footer', async () => {
		document.body.innerHTML = '<main></main>'
		await expect(loadScript()).resolves.toBeUndefined()
	})
})
