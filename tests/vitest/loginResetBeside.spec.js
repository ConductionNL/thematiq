/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * With the copy `resetPlace: beside_password` (board conduction/SignInAnimated),
 * js/login-copy.js draws the lost password link on the password label's row
 * and the stylesheet hides Nextcloud's button below the form; the link presses
 * that button, so the reset form stays Nextcloud's.
 *
 * @spec openspec/changes/login-hex-wave/specs/login-hex-wave/spec.md
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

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

function page({ reset = true } = {}) {
	document.body.innerHTML =
		'<div class="guest-content"><div id="login"><div class="guest-box login-box">'
		+ '<div class="login-box__wrapper"><form class="login-form"><fieldset>'
		+ '<div class="input-field"><div class="input-field__main-wrapper">'
		+ '<input id="user"><label for="user">Gebruikersnaam</label></div></div>'
		+ '<div class="input-field"><div class="input-field__main-wrapper">'
		+ '<input id="password" type="password"><label for="password">Wachtwoord</label></div></div>'
		+ '<button type="submit">Inloggen</button>'
		+ '</fieldset></form>'
		+ (reset
			? '<button class="button-vue button-vue--vue-tertiary" id="lost-password"><span class="button-vue__text">Forgot password?</span></button>'
			: '')
		+ '</div></div></div></div>'
}

const box = () => document.querySelector('.guest-box.login-box')

describe('the lost password link beside the password label', () => {
	afterEach(() => {
		document.body.innerHTML = ''
		delete global.OCP
	})

	it('draws a link in the password field, in the reset label, that presses the button', async () => {
		page()
		installState({
			resetPlace: 'beside_password',
			resetLabel: 'Wachtwoord vergeten?',
		})
		await loadScript()
		const link = document.querySelector(
			'#password ~ .thematiq-login-reset, .input-field > .thematiq-login-reset',
		)
		expect(link).not.toBeNull()
		expect(
			link.closest('.input-field').querySelector('#password'),
		).not.toBeNull()
		expect(link.textContent).toBe('Wachtwoord vergeten?')
		expect(box().getAttribute('data-thematiq-login-reset')).toBe('beside')

		let pressed = 0
		document
			.querySelector('#lost-password')
			.addEventListener('click', () => pressed++)
		link.click()
		expect(pressed).toBe(1)
	})

	it('draws the link once, however often the card re-renders', async () => {
		page()
		installState({ resetPlace: 'beside_password' })
		await loadScript()
		document
			.querySelector('.login-form')
			.appendChild(document.createElement('span'))
		await new Promise((resolve) => setTimeout(resolve, 0))
		expect(document.querySelectorAll('.thematiq-login-reset')).toHaveLength(1)
	})

	it('leaves the button below the form without the option', async () => {
		page()
		installState({ title: 'Inloggen' })
		await loadScript()
		expect(document.querySelector('.thematiq-login-reset')).toBeNull()
		expect(box().hasAttribute('data-thematiq-login-reset')).toBe(false)
	})

	it('draws nothing when Nextcloud shows no reset button', async () => {
		page({ reset: false })
		installState({ resetPlace: 'beside_password' })
		await loadScript()
		expect(document.querySelector('.thematiq-login-reset')).toBeNull()
	})

	it('hides the button only while the link is drawn, and puts the link on the label row', () => {
		const css = fs
			.readFileSync(
				path.resolve(__dirname, '..', '..', 'css/workplace-login.css'),
				'utf8',
			)
			.replace(/\/\*[\s\S]*?\*\//g, '')
			.replace(/\s+/g, ' ')
		expect(css).toMatch(
			/\[data-thematiq-login-reset='beside'\] \.login-box__wrapper > #lost-password \{ display: none !important; \}/,
		)
		expect(css).toMatch(
			/\[data-thematiq-login-reset='beside'\] \.thematiq-login-reset \{ position: absolute;[^}]*inset-block-start: 0;[^}]*inset-inline-end: 0;/,
		)
	})
})
