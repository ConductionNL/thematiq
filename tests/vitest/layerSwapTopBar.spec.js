/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * `layoutNeedsReload()`: a set whose top bar needs other scripts than the page
 * loaded cannot be swapped in place (#2634).
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

import { beforeEach, describe, expect, it } from 'vitest'
import layerSwap from '../../js/lib/layerSwap.js'

const { layoutNeedsReload } = layerSwap

const WORKPLACE = { workplaceLayout: 'light', headerStyle: 'workplace' }
const STOCK = { workplaceLayout: 'default', headerStyle: 'default' }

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

describe('layoutNeedsReload', () => {
	beforeEach(() => {
		document.head.innerHTML = ''
	})

	it('swaps in place between two sets with the workplace top bar', () => {
		scripts(...WORKPLACE_PAGE)
		expect(layoutNeedsReload(document, WORKPLACE)).toBe(false)
		expect(
			layoutNeedsReload(document, { ...WORKPLACE, headerStyle: 'hairline' }),
		).toBe(false)
	})

	it('swaps in place between two sets without it', () => {
		scripts('/core/js/main.js', '/custom_apps/thematiq/js/admin.js?v=1')
		expect(layoutNeedsReload(document, STOCK)).toBe(false)
	})

	it('reloads when leaving the workplace top bar', () => {
		scripts(...WORKPLACE_PAGE)
		expect(layoutNeedsReload(document, STOCK)).toBe(true)
	})

	it('reloads when the light layout stays but the workplace header goes', () => {
		scripts(...WORKPLACE_PAGE)
		expect(
			layoutNeedsReload(document, { ...WORKPLACE, headerStyle: 'default' }),
		).toBe(true)
	})

	it('reloads when arriving at the workplace top bar or the light layout', () => {
		expect(layoutNeedsReload(document, WORKPLACE)).toBe(true)
		expect(
			layoutNeedsReload(document, { ...WORKPLACE, headerStyle: 'default' }),
		).toBe(true)
	})

	it('reads absolute and module URLs, and ignores other apps', () => {
		scripts(
			'https://cloud.example/apps-extra/thematiq/js/workplace-apps.mjs?v=2',
			'/custom_apps/otherapp/js/header-brand.js',
		)
		expect(
			layoutNeedsReload(document, { ...WORKPLACE, headerStyle: 'default' }),
		).toBe(false)
		expect(layoutNeedsReload(document, WORKPLACE)).toBe(true)
	})

	it('changes nothing for a manifest without a layout', () => {
		scripts(...WORKPLACE_PAGE)
		expect(layoutNeedsReload(document, undefined)).toBe(false)
		expect(layoutNeedsReload(document, null)).toBe(false)
	})
})
