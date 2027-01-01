/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * After a failed sign-in Nextcloud writes its message under the password
 * field. With `errorTitle` / `errorBody` in the copy (board conduction/SignIn),
 * js/login-copy.js draws the banner at the top of the form, right under the
 * headline, and takes it away once Nextcloud clears the error.
 *
 * @spec openspec/changes/conduction-new-signin/specs/workplace-layout/spec.md
 */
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

const ERROR_MESSAGE =
	'<p class="input-field__helper-text-message input-field__helper-text-message--error">Verkeerde gebruikersnaam of wachtwoord.</p>'

function page({ failed = true } = {}) {
	document.body.innerHTML =
		'<div class="guest-content"><div id="login"><div class="guest-box login-box">'
		+ '<form class="login-form"><fieldset class="login-form__fieldset">'
		+ '<h2 class="login-form__headline">Inloggen</h2>'
		+ '<div class="input-field"><input id="user"></div>'
		+ '<div class="input-field" id="password-field"><input id="password" type="password">'
		+ (failed ? ERROR_MESSAGE : '')
		+ '</div>'
		+ '<button type="submit">Inloggen</button>'
		+ '</fieldset></form></div></div></div>'
}

const copy = {
	errorTitle: 'Dat klopt niet.',
	errorBody: 'Je gebruikersnaam of wachtwoord is onjuist. Probeer het opnieuw.',
}

const banner = () => document.querySelector('.thematiq-login-error')
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('the error banner after a failed sign-in', () => {
	afterEach(() => {
		document.body.innerHTML = ''
		delete global.OCP
	})

	it('draws the banner right under the headline, with its title and text', async () => {
		page()
		installState(copy)
		await loadScript()
		const el = banner()
		expect(el).not.toBeNull()
		expect(el.getAttribute('role')).toBe('alert')
		expect(el.previousElementSibling.classList.contains('login-form__headline')).toBe(true)
		expect(el.querySelector('.thematiq-login-error__title').textContent).toBe('Dat klopt niet.')
		expect(el.querySelector('.thematiq-login-error__body').textContent).toBe(
			'Je gebruikersnaam of wachtwoord is onjuist. Probeer het opnieuw.',
		)
	})

	it('draws nothing while the sign-in has not failed', async () => {
		page({ failed: false })
		installState(copy)
		await loadScript()
		expect(banner()).toBeNull()
	})

	it('draws nothing for a set without the error copy', async () => {
		page()
		installState({ title: 'Welkom' })
		await loadScript()
		expect(banner()).toBeNull()
	})

	it('appears when Nextcloud writes its error later and goes when it clears', async () => {
		page({ failed: false })
		installState(copy)
		await loadScript()
		expect(banner()).toBeNull()

		document.querySelector('#password-field').insertAdjacentHTML('beforeend', ERROR_MESSAGE)
		await settle()
		expect(banner()).not.toBeNull()
		expect(document.querySelectorAll('.thematiq-login-error')).toHaveLength(1)

		document.querySelector('.input-field__helper-text-message--error').remove()
		await settle()
		expect(banner()).toBeNull()
	})
})
