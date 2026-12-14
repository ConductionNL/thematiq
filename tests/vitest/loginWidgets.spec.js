/**
 * @vitest-environment jsdom
 *
 * The public login widgets of change login-widget-grid (9b): text from markdown without HTML, a
 * notice with its role, links and an image only with safe addresses, opening hours and contact.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h } from 'vue'
import {
	LoginContact,
	LoginImage,
	LoginLinks,
	LoginNotice,
	LoginText,
} from '../../src/loginGrid/widgets.js'

let app = null

/**
 * Mount one widget and return its root element.
 *
 * @param {object} component The widget.
 * @param {object} props Its props.
 * @return {Element} The container.
 */
function mount(component, props) {
	const el = document.createElement('div')
	document.body.appendChild(el)
	app = createApp({ render: () => h(component, props) })
	app.mount(el)
	return el
}

afterEach(() => {
	app?.unmount()
	app = null
	document.body.innerHTML = ''
})

describe('login widgets', () => {
	it('draws markdown as elements, and HTML and script links as text', () => {
		const el = mount(LoginText, {
			title: 'Nieuws',
			markdown:
				'### Kop\n\nEen **vette** en *schuine* regel  \nmet [hulp](/apps/help).\n\n- een\n- twee\n\n1. eerst\n\n<script>alert(1)</script> [x](javascript:alert(1)) <img src=x onerror=alert(1)>',
		})

		expect(el.querySelector('.thematiq-login-widget__title').textContent).toBe(
			'Nieuws',
		)
		expect(
			el.querySelector('h3:not(.thematiq-login-widget__title)').textContent,
		).toBe('Kop')
		expect(el.querySelector('strong').textContent).toBe('vette')
		expect(el.querySelector('em').textContent).toBe('schuine')
		expect(el.querySelector('br')).not.toBeNull()
		expect(el.querySelector('a').getAttribute('href')).toBe('/apps/help')
		expect(el.querySelectorAll('ul li')).toHaveLength(2)
		expect(el.querySelectorAll('ol li')).toHaveLength(1)
		expect(el.querySelector('script')).toBeNull()
		expect(el.querySelector('img')).toBeNull()
		expect(el.querySelectorAll('a')).toHaveLength(1)
		expect(el.textContent).toContain('<script>alert(1)</script>')
	})

	it('draws a notice with a role by level, and nothing without text', () => {
		expect(
			mount(LoginNotice, {
				level: 'error',
				title: 'Storing',
				text: 'Inloggen lukt niet',
			}).querySelector('[role="alert"]'),
		).not.toBeNull()
		app.unmount()
		expect(
			mount(LoginNotice, { level: 'odd', text: 'Onderhoud' }).querySelector(
				'.thematiq-login-widget--info[role="status"]',
			),
		).not.toBeNull()
		app.unmount()
		expect(
			mount(LoginNotice, { title: 'Alleen titel' }).querySelector('section'),
		).toBeNull()
	})

	it('links only safe addresses, a web address in a new tab', () => {
		const el = mount(LoginLinks, {
			links: [
				{ label: 'Website', url: 'https://example.org' },
				{ label: 'Script', url: 'javascript:alert(1)' },
				{ label: 'Mail', url: 'mailto:helpdesk@example.org' },
			],
		})
		const links = [...el.querySelectorAll('a')]
		expect(links.map((a) => a.textContent)).toEqual(['Website', 'Mail'])
		expect(links[0].getAttribute('rel')).toBe('noopener noreferrer')
		expect(links[1].hasAttribute('target')).toBe(false)
	})

	it('draws an image only from a safe source', () => {
		expect(
			mount(LoginImage, {
				src: '/apps/thematiq/img/x.svg',
				alt: 'Illustratie',
				link: 'javascript:alert(1)',
			}).innerHTML,
		).toContain('alt="Illustratie"')
		expect(document.querySelector('figure a')).toBeNull()
		app.unmount()
		expect(
			mount(LoginImage, { src: 'javascript:alert(1)' }).querySelector('img'),
		).toBeNull()
	})

	it('draws opening hours and contact', () => {
		const el = mount(LoginContact, {
			title: 'Servicedesk',
			hours: [{ days: 'ma-vr', time: '08:00-17:00' }],
			phone: '+31 30 123 45 67',
			email: 'a@example.org',
		})
		expect(el.querySelector('dt').textContent).toBe('ma-vr')
		expect(
			el.querySelector('.thematiq-login-widget__phone a').getAttribute('href'),
		).toBe('tel:+31301234567')
		expect(
			el.querySelector('.thematiq-login-widget__email a').getAttribute('href'),
		).toBe('mailto:a@example.org')
	})
})
