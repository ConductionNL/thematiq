/**
 * @vitest-environment jsdom
 *
 * The login page of the light workplace (the NcLogin board): js/login-copy.js
 * writes the set's copy into Nextcloud's login card, puts the SSO button above
 * the form with a divider, and keeps Nextcloud's legal links in the footer.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

import { afterEach, describe, expect, it, vi } from 'vitest'

function installState(state) {
	global.OCP = {
		InitialState: {
			loadState: (app, key, fallback) =>
				app === 'thematiq' && key === 'login-copy' && state !== undefined
					? state
					: fallback,
		},
	}
}

async function loadScript() {
	vi.resetModules()
	await import('../../js/login-copy.js?t=' + Math.random())
	await new Promise((resolve) => setTimeout(resolve, 0))
}

function page({ sso = 0, legal = true, registration = false } = {}) {
	const buttons =
		Array.from(
			{ length: sso },
			(_, i) =>
				`<a class="button-vue" href="/sso/${i}"><span class="button-vue__wrapper"><span class="button-vue__text">Login with provider ${i}</span></span></a>`,
		).join('')
		+ (registration
			? '<a class="button-vue register-button" href="/apps/registration/"><span class="button-vue__wrapper"><span class="button-vue__text">Aanmelden</span></span></a>'
			: '')
	document.body.innerHTML =
		'<div class="guest-content"><div id="login"><div class="guest-box login-box">'
		+ '<div class="login-box__wrapper"><form class="login-form"><fieldset>'
		+ '<h2 class="login-form__headline">Inloggen bij Gemeente Zuiddrecht</h2>'
		+ '<label for="user">Gebruikersnaam of email</label><input id="user">'
		+ '<button type="submit">Inloggen</button>'
		+ '</fieldset></form></div>'
		+ `<div id="alternative-logins">${buttons}</div>`
		+ '</div></div></div>'
		+ '<footer class="guest-box"><p class="info">'
		+ '<a class="entity-name" href="https://x">Gemeente Zuiddrecht</a> – a safe home'
		+ (legal
			? '<br/><span class="footer__legal-links"><a class="legal" href="https://x/privacy">Privacy</a></span>'
			: '')
		+ '</p></footer>'
}

const ZUIDDRECHT = {
	title: 'Inloggen bij de werkplek',
	subtitle: 'Voor medewerkers van Gemeente Zuiddrecht.',
	ssoLabel: 'Inloggen met uw gemeenteaccount',
	usernameLabel: 'Gebruikersnaam of e-mail',
	divider: 'of',
	footer: 'Gemeente Zuiddrecht · werkplek op Nextcloud',
}

describe('the login page of the board', () => {
	afterEach(() => {
		document.body.innerHTML = ''
		delete global.OCP
	})

	it('puts the title and the subtitle first in the card', async () => {
		page()
		installState(ZUIDDRECHT)
		await loadScript()

		const box = document.querySelector('.login-box')
		const intro = box.firstElementChild
		expect(intro.className).toBe('thematiq-login-intro')
		expect(intro.querySelector('h2').textContent).toBe(
			'Inloggen bij de werkplek',
		)
		expect(intro.querySelector('p').textContent).toBe(
			'Voor medewerkers van Gemeente Zuiddrecht.',
		)
		expect(box.hasAttribute('data-thematiq-login-intro')).toBe(true)
		expect(document.querySelector('label[for="user"]').textContent).toBe(
			'Gebruikersnaam of e-mail',
		)
	})

	it("repeats Nextcloud's headline when the set names no title", async () => {
		page()
		installState({ divider: 'of' })
		await loadScript()

		expect(document.querySelector('.thematiq-login-intro h2').textContent).toBe(
			'Inloggen bij Gemeente Zuiddrecht',
		)
		expect(document.querySelector('.thematiq-login-intro p')).toBeNull()
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-an-sso-button-comes-first
	it('moves a single SSO button above the form, labels it and adds the divider', async () => {
		page({ sso: 1 })
		installState(ZUIDDRECHT)
		await loadScript()

		const box = document.querySelector('.login-box')
		const order = Array.from(box.children).map((el) => el.id || el.className)
		expect(order).toEqual([
			'thematiq-login-intro',
			'alternative-logins',
			'thematiq-login-divider',
			'login-box__wrapper',
		])
		expect(
			box.querySelector('#alternative-logins .button-vue__text').textContent,
		).toBe('Inloggen met uw gemeenteaccount')
		expect(box.querySelector('.thematiq-login-divider').textContent).toBe('of')
		expect(box.hasAttribute('data-thematiq-sso')).toBe(true)
	})

	it('leaves a registration-only page without the SSO label, the move and the divider', async () => {
		page({ registration: true })
		installState(ZUIDDRECHT)
		await loadScript()

		const box = document.querySelector('.login-box')
		expect(
			box.querySelector('#alternative-logins .button-vue__text').textContent,
		).toBe('Aanmelden')
		expect(box.querySelector('.thematiq-login-divider')).toBeNull()
		expect(box.hasAttribute('data-thematiq-sso')).toBe(false)
		expect(box.firstElementChild.id).not.toBe('alternative-logins')
	})

	it('gives only the real SSO button the label when registration sits beside it', async () => {
		page({ sso: 1, registration: true })
		installState(ZUIDDRECHT)
		await loadScript()

		const names = Array.from(
			document.querySelectorAll('#alternative-logins .button-vue__text'),
		).map((el) => el.textContent)
		expect(names).toEqual(['Inloggen met uw gemeenteaccount', 'Aanmelden'])
		expect(document.querySelector('.thematiq-login-divider').textContent).toBe(
			'of',
		)
	})

	it('keeps the names of several SSO buttons', async () => {
		page({ sso: 2 })
		installState(ZUIDDRECHT)
		await loadScript()

		const names = Array.from(
			document.querySelectorAll('#alternative-logins .button-vue__text'),
		).map((el) => el.textContent)
		expect(names).toEqual(['Login with provider 0', 'Login with provider 1'])
	})

	it('words the submit button and the lost password link as the set says', async () => {
		page()
		document
			.querySelector('.login-form fieldset')
			.insertAdjacentHTML(
				'beforeend',
				'<button type="button" id="lost-password"><span class="button-vue__wrapper"><span class="button-vue__text">Forgot password?</span></span></button>',
			)
		const submit = document.querySelector('button[type="submit"]')
		submit.setAttribute('data-login-form-submit', '')
		submit.innerHTML =
			'<span class="button-vue__wrapper"><span class="button-vue__icon"></span><span class="button-vue__text">Log in</span></span>'
		installState({
			...ZUIDDRECHT,
			submitLabel: 'Sign in',
			resetLabel: 'Forgot your password?',
		})
		await loadScript()

		expect(submit.querySelector('.button-vue__text').textContent).toBe('Sign in')
		expect(submit.querySelector('.button-vue__icon')).not.toBeNull()
		expect(document.querySelector('#lost-password').textContent).toBe(
			'Forgot your password?',
		)
	})

	it("keeps Nextcloud's words when the set names none", async () => {
		page()
		installState(ZUIDDRECHT)
		await loadScript()

		expect(document.querySelector('button[type="submit"]').textContent).toBe(
			'Inloggen',
		)
	})

	it('adds no divider and no SSO mark without an alternative login', async () => {
		page()
		installState(ZUIDDRECHT)
		await loadScript()

		expect(document.querySelector('.thematiq-login-divider')).toBeNull()
		expect(
			document.querySelector('.login-box').hasAttribute('data-thematiq-sso'),
		).toBe(false)
	})

	it('replaces the name and the slogan in the footer and keeps the legal links', async () => {
		page()
		installState(ZUIDDRECHT)
		await loadScript()

		const info = document.querySelector('footer p.info')
		expect(info.firstChild.textContent).toBe(
			'Gemeente Zuiddrecht · werkplek op Nextcloud',
		)
		expect(info.querySelector('.entity-name')).toBeNull()
		expect(info.querySelector('a.legal').textContent).toBe('Privacy')
	})

	it('adds the footer hint with a link on this server, and never a script link', async () => {
		page({ legal: false })
		installState({
			footerHint: 'Bent u ouder of verzorger?',
			footerLinkLabel: 'Ga naar Mijn Wilgenboom',
			footerLinkUrl: '/apps/portaliq/',
		})
		await loadScript()

		const hint = document.querySelector('.thematiq-login-footer-hint')
		expect(hint.textContent).toBe(
			'Bent u ouder of verzorger? Ga naar Mijn Wilgenboom',
		)
		expect(hint.querySelector('a').getAttribute('href')).toBe('/apps/portaliq/')

		document.body.innerHTML = ''
		page({ legal: false })
		installState({
			footerLinkLabel: 'Klik',
			footerLinkUrl: 'javascript:alert(1)',
		})
		await loadScript()
		expect(document.querySelector('.thematiq-login-footer-hint')).toBeNull()
	})

	it('does nothing without its initial state', async () => {
		page({ sso: 1 })
		installState(undefined)
		await loadScript()

		expect(document.querySelector('.thematiq-login-intro')).toBeNull()
		expect(
			document.querySelector('.login-box').firstElementChild.className,
		).toBe('login-box__wrapper')
	})
})

describe('the La Frankendesk login card', () => {
	afterEach(() => {
		document.body.innerHTML = ''
		delete global.OCP
	})

	const FRANKENDESK = {
		title: 'Inloggen bij La Frankendesk',
		ssoLabel: 'Inloggen met je account',
		ssoHint: 'Via Keycloak, het inlogsysteem van je organisatie',
		ssoIcon: 'M12,1L3,5V11C3,16.55 6.84,21.74 12,23Z',
		passwordLabel: 'Wachtwoord',
		rememberLabel: 'Onthoud mij op dit apparaat',
		deviceLabel: 'Inloggen met een apparaat',
		divider: 'of',
		partsLabel: 'Onderdelen van de werkplek',
		parts: [
			{ label: 'Launchpad', icon: 'M3,3H11V13H3Z' },
			{ label: 'Bestanden', icon: 'M10,4H4V20H20V6H12L10,4Z' },
			{ label: 'Kapot', icon: '<script>' },
		],
	}

	function cardPage() {
		page({ sso: 1 })
		document
			.querySelector('.login-form fieldset')
			.insertAdjacentHTML(
				'beforeend',
				'<label for="password" class="input-field__label">Password</label><input id="password">'
					+ '<span class="checkbox-radio-switch" data-login-form-input-rememberme><span class="checkbox-content__text">Remember me</span></span>',
			)
		document
			.querySelector('.login-box__wrapper')
			.insertAdjacentHTML(
				'beforeend',
				'<button class="button-vue"><span class="button-vue__wrapper"><span class="button-vue__text">Log in with a device</span></span></button>'
					+ '<a id="lost-password" class="button-vue"><span class="button-vue__text">Forgot password?</span></a>',
			)
	}

	it("draws the SSO icon once before the button's words", async () => {
		cardPage()
		installState(FRANKENDESK)
		await loadScript()

		const button = document.querySelector('#alternative-logins .button-vue')
		const icons = button.querySelectorAll('.thematiq-login-sso-icon')
		expect(icons).toHaveLength(1)
		expect(icons[0].getAttribute('aria-hidden')).toBe('true')
		expect(icons[0].nextElementSibling.className).toBe('button-vue__text')
		expect(icons[0].querySelector('path').getAttribute('d')).toBe(
			FRANKENDESK.ssoIcon,
		)
	})

	it('draws no SSO icon for a value that is not one SVG path', async () => {
		cardPage()
		installState({ ...FRANKENDESK, ssoIcon: '<script>' })
		await loadScript()
		expect(document.querySelector('.thematiq-login-sso-icon')).toBeNull()
	})

	it('puts the helper line between the SSO button and the divider', async () => {
		cardPage()
		installState(FRANKENDESK)
		await loadScript()

		const box = document.querySelector('.login-box')
		const order = Array.from(box.children).map((el) => el.id || el.className)
		expect(order).toEqual([
			'thematiq-login-intro',
			'alternative-logins',
			'thematiq-login-sso-hint',
			'thematiq-login-divider',
			'login-box__wrapper',
		])
		expect(box.querySelector('.thematiq-login-sso-hint').textContent).toBe(
			'Via Keycloak, het inlogsysteem van je organisatie',
		)
		expect(
			box.querySelector('#alternative-logins .button-vue__text').textContent,
		).toBe('Inloggen met je account')
	})

	it("writes Nextcloud's own card words in the page's language", async () => {
		cardPage()
		installState(FRANKENDESK)
		await loadScript()

		expect(document.querySelector('label[for="password"]').textContent).toBe(
			'Wachtwoord',
		)
		expect(
			document.querySelector(
				'[data-login-form-input-rememberme] .checkbox-content__text',
			).textContent,
		).toBe('Onthoud mij op dit apparaat')
		expect(
			document.querySelector(
				'.login-box__wrapper > .button-vue:not(#lost-password) .button-vue__text',
			).textContent,
		).toBe('Inloggen met een apparaat')
		expect(document.querySelector('#lost-password').textContent).toBe(
			'Forgot password?',
		)
	})

	it('lists the parts under the card, drops a part whose icon is not a path, and draws it once', async () => {
		cardPage()
		installState(FRANKENDESK)
		await loadScript()
		// A re-render of the card runs the script again.
		document
			.querySelector('.login-box')
			.appendChild(document.createElement('span'))
		await new Promise((resolve) => setTimeout(resolve, 0))

		const navs = document.querySelectorAll('nav.thematiq-login-parts')
		expect(navs).toHaveLength(1)
		expect(navs[0].previousElementSibling.classList.contains('login-box')).toBe(
			true,
		)
		expect(navs[0].getAttribute('aria-label')).toBe('Onderdelen van de werkplek')
		const labels = Array.from(
			navs[0].querySelectorAll('.thematiq-login-parts__label'),
		).map((el) => el.textContent)
		expect(labels).toEqual(['Launchpad', 'Bestanden'])
		expect(navs[0].querySelector('path').getAttribute('d')).toBe('M3,3H11V13H3Z')
		expect(navs[0].innerHTML).not.toContain('script')
	})

	it('draws no hint and no parts when the copy has none', async () => {
		cardPage()
		installState({ divider: 'of' })
		await loadScript()

		expect(document.querySelector('.thematiq-login-sso-hint')).toBeNull()
		expect(document.querySelector('.thematiq-login-parts')).toBeNull()
		expect(document.querySelector('label[for="password"]').textContent).toBe(
			'Password',
		)
	})
})

describe('the sign-in board details (login-aside-board-details)', () => {
	afterEach(() => {
		document.body.innerHTML = ''
		document.body.removeAttribute('data-thematiq-login-aside')
		delete global.OCP
	})

	function boardPage({ checked = true, device = true } = {}) {
		document.body.innerHTML =
			'<div class="guest-content"><div id="login"><div class="guest-box login-box">'
			+ '<div class="login-box__wrapper"><form class="login-form"><fieldset>'
			+ '<label for="user">Gebruikersnaam</label><input id="user">'
			+ '<span data-login-form-input-rememberme><input type="checkbox"'
			+ (checked ? ' checked' : '')
			+ '><span class="checkbox-content__text">Remember me</span></span>'
			+ '<button type="submit">Inloggen</button>'
			+ '</fieldset></form>'
			+ (device
				? '<button class="button-vue button-vue--vue-tertiary" id="device"><span class="button-vue__text">Log in with a device</span></button>'
				: '')
			+ '</div></div></div></div>'
			+ '<footer class="guest-box"><p class="info">'
			+ '<a class="entity-name" href="https://x">KVK</a> – a safe home'
			+ '</p></footer>'
	}

	// @spec openspec/specs/workplace-layout/spec.md#scenario-kvks-form
	it('unticks Remember me once when the set says off', async () => {
		boardPage()
		installState({ rememberDefault: 'off' })
		await loadScript()
		const box = document.querySelector(
			'[data-login-form-input-rememberme] input',
		)
		expect(box.checked).toBe(false)
		box.click()
		await new Promise((resolve) => setTimeout(resolve, 0))
		expect(box.checked).toBe(true)
	})

	it('leaves Remember me alone without the option', async () => {
		boardPage()
		installState({ title: 'Inloggen' })
		await loadScript()
		expect(
			document.querySelector('[data-login-form-input-rememberme] input')
				.checked,
		).toBe(true)
	})

	it('draws a twin of the device login at the top of the footer that presses it', async () => {
		boardPage()
		installState({ deviceLabel: 'Inloggen met een apparaat' })
		await loadScript()
		const twin = document.querySelector(
			'footer.guest-box > .thematiq-login-device',
		)
		expect(twin).not.toBeNull()
		expect(twin.textContent).toBe('Inloggen met een apparaat')
		expect(twin.parentNode.firstChild).toBe(twin)
		const pressed = vi.fn()
		document.getElementById('device').addEventListener('click', pressed)
		twin.click()
		expect(pressed).toHaveBeenCalledTimes(1)
	})

	it('draws no twin without a device login', async () => {
		boardPage({ device: false })
		installState({ title: 'Inloggen' })
		await loadScript()
		expect(document.querySelector('.thematiq-login-device')).toBeNull()
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-kvks-footer
	it('closes the footer line with a link that has no hint', async () => {
		boardPage()
		installState({
			footer: 'KVK · werkplek op Nextcloud',
			footerLinkLabel: 'Storing en onderhoud',
			footerLinkUrl: '/status.php',
		})
		await loadScript()
		const info = document.querySelector('footer.guest-box p.info')
		expect(info.textContent).toBe(
			'KVK · werkplek op Nextcloud · Storing en onderhoud',
		)
		expect(
			info.querySelector('a.thematiq-login-footer-hint').getAttribute('href'),
		).toBe('/status.php')
		expect(document.querySelectorAll('footer.guest-box > p').length).toBe(1)
	})
})

describe('the intro heading level', () => {
	afterEach(() => {
		document.body.innerHTML = ''
		delete global.OCP
	})

	it('is the h1 on a page with a panel and an h2 on the card alone', async () => {
		page()
		installState({
			title: 'Inloggen op de werkplek',
			grid: { formSide: 'start', widgets: [] },
		})
		await loadScript()
		expect(document.querySelector('.thematiq-login-intro__title').tagName).toBe(
			'H1',
		)

		page()
		installState({ title: 'Inloggen bij de werkplek' })
		await loadScript()
		expect(document.querySelector('.thematiq-login-intro__title').tagName).toBe(
			'H2',
		)
	})
})

describe('the brand caption beside the guest logo (login-brand-caption)', () => {
	const header =
		'<header id="header" class="header-guest"><div class="logo"></div></header>'

	afterEach(() => {
		delete global.OCP
		document.body.innerHTML = ''
	})

	it('puts the name and the tagline beside the logo, once, as text', async () => {
		page()
		document.body.insertAdjacentHTML('afterbegin', header)
		installState({
			brandName: 'Ministerie van <b>Voorbeeldzaken</b>',
			brandTagline: 'werkplek voor beleid en wetgeving',
		})
		await loadScript()
		const head = document.querySelector('#header.header-guest')
		expect(head.hasAttribute('data-thematiq-login-brand')).toBe(true)
		const captions = head.querySelectorAll(':scope > .thematiq-login-brand')
		expect(captions).toHaveLength(1)
		expect(
			captions[0].querySelector('.thematiq-login-brand__name').textContent,
		).toBe('Ministerie van <b>Voorbeeldzaken</b>')
		expect(captions[0].querySelector('b')).toBeNull()
		expect(
			captions[0].querySelector('.thematiq-login-brand__tagline').textContent,
		).toBe('werkplek voor beleid en wetgeving')
		expect(head.firstElementChild.classList.contains('logo')).toBe(true)
	})

	it('draws only the line it has', async () => {
		page()
		document.body.insertAdjacentHTML('afterbegin', header)
		installState({ brandTagline: 'werkplek' })
		await loadScript()
		expect(document.querySelector('.thematiq-login-brand__name')).toBeNull()
		expect(
			document.querySelector('.thematiq-login-brand__tagline').textContent,
		).toBe('werkplek')
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-no-brand-keys-no-change
	it('draws nothing without a name or a tagline', async () => {
		page()
		document.body.insertAdjacentHTML('afterbegin', header)
		installState({ title: 'Inloggen' })
		await loadScript()
		expect(document.querySelector('.thematiq-login-brand')).toBeNull()
		expect(
			document
				.querySelector('#header')
				.hasAttribute('data-thematiq-login-brand'),
		).toBe(false)
	})
})

describe('the password show/hide button name', () => {
	afterEach(() => {
		document.body.innerHTML = ''
		delete global.OCP
	})

	function togglePage() {
		page()
		document
			.querySelector('.login-form fieldset')
			.insertAdjacentHTML(
				'beforeend',
				'<input id="password" type="password">'
					+ '<button type="button" class="input-field__trailing-button" aria-label="Show password"></button>',
			)
		const button = document.querySelector('.input-field__trailing-button')
		const input = document.querySelector('#password')
		// Like NcPasswordField: flips the type and rewrites its own name.
		button.addEventListener('click', () => {
			input.type = input.type === 'password' ? 'text' : 'password'
			button.setAttribute(
				'aria-label',
				input.type === 'text' ? 'Hide password' : 'Show password',
			)
		})
		return { button, input }
	}

	it("carries the board's words and keeps them after a toggle", async () => {
		const { button } = togglePage()
		installState({
			passwordToggleLabel: 'Toon wachtwoord',
			passwordToggleHideLabel: 'Verberg wachtwoord',
		})
		await loadScript()
		expect(button.getAttribute('aria-label')).toBe('Toon wachtwoord')

		button.click()
		await new Promise((resolve) => setTimeout(resolve, 5))
		expect(button.getAttribute('aria-label')).toBe('Verberg wachtwoord')

		button.click()
		await new Promise((resolve) => setTimeout(resolve, 5))
		expect(button.getAttribute('aria-label')).toBe('Toon wachtwoord')
	})

	it("leaves Nextcloud's own name when the set has no words for it", async () => {
		const { button } = togglePage()
		installState({ submitLabel: 'Inloggen' })
		await loadScript()
		expect(button.getAttribute('aria-label')).toBe('Show password')
	})
})
