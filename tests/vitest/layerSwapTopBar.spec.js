/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * `topBarNeedsReload()`: a set whose top bar needs other scripts than the page
 * loaded cannot be swapped in place (#2634). The groups are the ones the
 * server puts in the manifest (`CssInjectionService::topBarScripts()`).
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

import { beforeEach, describe, expect, it } from 'vitest'
import layerSwap from '../../js/lib/layerSwap.js'

const { topBarNeedsReload } = layerSwap

const LIGHT_SCRIPTS = ['workplace-apps']
const HEADER_SCRIPTS = [
	'header-user',
	'header-brand',
	'header-create',
	'header-bell',
	'navigation-collapse',
	'dialogs/menu-settings-dialog',
	'app-menu',
]

/** The manifest's `topBarScripts` for a set that loads these groups. */
function groups(light, header) {
	return [
		{ scripts: LIGHT_SCRIPTS, loads: light },
		{ scripts: HEADER_SCRIPTS, loads: header },
	]
}

const WORKPLACE = groups(true, true)
const LIGHT_ONLY = groups(true, false)
const STOCK = groups(false, false)

/** Put these script URLs on the page, the way the server renders them. */
function scripts(...srcs) {
	document.head.innerHTML = srcs
		.map((src) => '<script src="' + src + '"></script>')
		.join('')
}

const WORKPLACE_PAGE = [
	'/custom_apps/thematiq/js/workplace-apps.js?v=1',
	'/custom_apps/thematiq/js/header-user.js?v=1',
	'/custom_apps/thematiq/js/header-brand.js?v=1',
	'/custom_apps/thematiq/js/header-create.js?v=1',
	'/custom_apps/thematiq/js/app-menu.js?v=1',
]

describe('topBarNeedsReload', () => {
	beforeEach(() => {
		document.head.innerHTML = ''
	})

	it('swaps in place between two sets with the workplace top bar', () => {
		scripts(...WORKPLACE_PAGE)
		expect(topBarNeedsReload(document, WORKPLACE)).toBe(false)
	})

	it('swaps in place between two sets without it', () => {
		scripts('/core/js/main.js', '/custom_apps/thematiq/js/admin.js?v=1')
		expect(topBarNeedsReload(document, STOCK)).toBe(false)
	})

	it('reloads when leaving the workplace top bar', () => {
		scripts(...WORKPLACE_PAGE)
		expect(topBarNeedsReload(document, STOCK)).toBe(true)
	})

	it('reloads when the light layout stays but the workplace header goes', () => {
		scripts(...WORKPLACE_PAGE)
		expect(topBarNeedsReload(document, LIGHT_ONLY)).toBe(true)
	})

	it('reloads when arriving at the workplace top bar or the light layout', () => {
		expect(topBarNeedsReload(document, WORKPLACE)).toBe(true)
		expect(topBarNeedsReload(document, LIGHT_ONLY)).toBe(true)
	})

	it('finds a script in a folder under js/', () => {
		scripts(
			'/custom_apps/thematiq/js/workplace-apps.js?v=1',
			'/custom_apps/thematiq/js/dialogs/menu-settings-dialog.js?v=1',
		)
		expect(topBarNeedsReload(document, WORKPLACE)).toBe(false)
		expect(topBarNeedsReload(document, LIGHT_ONLY)).toBe(true)
	})

	it('reads absolute and module URLs, and ignores other apps', () => {
		scripts(
			'https://cloud.example/apps-extra/thematiq/js/workplace-apps.mjs?v=2',
			'/custom_apps/otherapp/js/header-brand.js',
		)
		expect(topBarNeedsReload(document, LIGHT_ONLY)).toBe(false)
		expect(topBarNeedsReload(document, WORKPLACE)).toBe(true)
	})

	it('changes nothing for a manifest without top-bar scripts', () => {
		scripts(...WORKPLACE_PAGE)
		expect(topBarNeedsReload(document, undefined)).toBe(false)
		expect(topBarNeedsReload(document, null)).toBe(false)
	})
})
