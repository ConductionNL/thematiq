/**
 * @vitest-environment jsdom
 *
 * Whether the setup wizard sees Nextcloud's dark theme: chosen on the body, or followed from the
 * system when nothing is chosen.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/first-time-setup/spec.md
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import { pageIsDark } from '../../src/setupWizard.js'

// The wizard module starts itself on import and asks the server for its catalogue: never answer.
vi.hoisted(() => {
	globalThis.fetch = () => new Promise(() => {})
})

vi.mock(
	'@conduction/nextcloud-vue/dist/esm/components/CnWizardDialog/CnWizardDialog.vue.js',
	() => ({ default: { name: 'CnWizardDialog', render: () => null } }),
)
vi.mock('@conduction/nextcloud-vue/dist/nextcloud-vue.css', () => ({}))
vi.mock('../../src/setupWizard.css', () => ({}))

/**
 * Let the system report a colour scheme, or no support for the query.
 *
 * @param {boolean|null} dark True for a dark system, null for no matchMedia.
 * @return {void}
 */
function systemScheme(dark) {
	window.matchMedia = dark === null ? undefined : () => ({ matches: dark })
}

afterEach(() => {
	for (const name of [...document.body.getAttributeNames()]) {
		document.body.removeAttribute(name)
	}
	delete window.matchMedia
})

describe('pageIsDark', () => {
	it('is dark when the body lists a dark theme', () => {
		systemScheme(false)
		document.body.setAttribute('data-themes', 'default,dark')
		expect(pageIsDark()).toBe(true)
	})

	it('follows a dark system when no theme was chosen', () => {
		systemScheme(true)
		expect(pageIsDark()).toBe(true)
	})

	it('is light on a light system when no theme was chosen', () => {
		systemScheme(false)
		expect(pageIsDark()).toBe(false)
	})

	it('ignores the system once a theme was chosen', () => {
		systemScheme(true)
		document.body.setAttribute('data-theme-light', 'true')
		expect(pageIsDark()).toBe(false)
	})

	it('is light without matchMedia', () => {
		systemScheme(null)
		expect(pageIsDark()).toBe(false)
	})
})
