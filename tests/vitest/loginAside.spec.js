/**
 * @vitest-environment jsdom
 *
 * The panel beside the login form: js/login-copy.js draws the set's
 * `aside` (figures and a feature block) as text, once, and marks the page
 * so the stylesheet draws two columns.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/login-aside/specs/workplace-layout/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

function installState(state) {
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) =>
				app === 'thematiq' && key === 'login-copy' ? state : fallback,
		},
	}
}

async function loadScript() {
	vi.resetModules()
	await import('../../js/login-copy.js?t=' + Math.random())
	await new Promise((resolve) => setTimeout(resolve, 0))
}

function page() {
	document.body.innerHTML =
		'<div class="wrapper"><div class="v-align"><div class="guest-content">'
		+ '<div class="guest-box login-box"><div class="login-box__wrapper"><form class="login-form">'
		+ '<h2 class="login-form__headline">Inloggen</h2></form></div></div>'
		+ '</div></div></div><footer class="guest-box"><p class="info"></p></footer>'
}

const ASIDE = {
	figures: [
		{ label: 'Vandaag', value: '1.248', caption: 'nieuwe inschrijvingen' },
		{ label: 'Zonder waarde' },
		{ value: '1,6 dag' },
	],
	feature: {
		eyebrow: 'Werkplek',
		title: 'Eén werkplek',
		text: '<b>Geen</b> opmaak',
	},
}

describe('the login aside', () => {
	afterEach(() => {
		document.body.innerHTML = ''
		document.body.removeAttribute('data-thematiq-login-aside')
		delete global.OCP
	})

	it('draws the figures and the feature as text and marks the page', async () => {
		page()
		installState({ aside: ASIDE })
		await loadScript()

		const aside = document.querySelector('aside.thematiq-login-aside')
		expect(aside).not.toBeNull()
		expect(document.body.lastElementChild).toBe(aside)
		expect(document.body.hasAttribute('data-thematiq-login-aside')).toBe(true)

		const values = [...aside.querySelectorAll('.thematiq-login-aside__value')]
		expect(values.map((el) => el.textContent)).toEqual(['1.248', '1,6 dag'])
		expect(
			aside.querySelectorAll('.thematiq-login-aside__figure')[1].children,
		).toHaveLength(1)
		expect(aside.querySelector('.thematiq-login-aside__title').textContent).toBe(
			'Eén werkplek',
		)
		expect(aside.querySelector('.thematiq-login-aside__text').textContent).toBe(
			'<b>Geen</b> opmaak',
		)
		expect(aside.querySelector('b')).toBeNull()
	})

	it('draws it once', async () => {
		page()
		installState({ aside: ASIDE })
		await loadScript()
		await loadScript()
		expect(document.querySelectorAll('.thematiq-login-aside')).toHaveLength(1)
	})

	it('draws nothing and leaves the page in one column without an aside', async () => {
		page()
		installState({
			title: 'Inloggen',
			aside: { figures: [{ label: 'x' }], feature: { text: 'y' } },
		})
		await loadScript()
		expect(document.querySelector('.thematiq-login-aside')).toBeNull()
		expect(document.body.hasAttribute('data-thematiq-login-aside')).toBe(false)
	})
})

describe('the two-column sheet', () => {
	const sheet = fs.readFileSync(
		path.resolve(__dirname, '../../css/workplace-login.css'),
		'utf8',
	)

	it('lays out two columns only from 1024px, and hides the aside below', () => {
		expect(sheet).toMatch(
			/@media \(min-width: 1024px\) \{\n\tbody#body-login\[data-thematiq-login-aside\] \{/,
		)
		expect(sheet).toMatch(
			/@media \(max-width: 1023.98px\) \{\n\t\.thematiq-login-aside \{\n\t\tdisplay: none;/,
		)
	})

	it('writes no colour literal', () => {
		const block = sheet.slice(sheet.indexOf('THE LOGIN PAGE WITH AN ASIDE'))
		expect(block.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(
			/#[0-9a-f]{3,8}\b|rgba?\(/i,
		)
	})
})
