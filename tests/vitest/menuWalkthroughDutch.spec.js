/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The apps menu tour reads in the person's language: its step texts go
 * through thematiq's catalogue (`translate`, which the tour hands the
 * walkthrough engine), so with the Dutch catalogue registered the pin step's
 * title is the Dutch line, not the English source.
 *
 * @spec openspec/specs/apps-menu-walkthrough/spec.md
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'

const ROOT = resolve(__dirname, '../..')

// Nextcloud's registry, holding the Dutch catalogue under thematiq's id: a
// text is translated only when the app id and the source line both match.
const registry = {}
vi.mock('@nextcloud/l10n', () => ({
	translate: (app, text) => registry[app]?.[text] ?? text,
	t: (app, text) => registry[app]?.[text] ?? text,
	register: (app, table) => {
		registry[app] = { ...(registry[app] || {}), ...table }
	},
}))
const stub = { render: () => null }
vi.mock('@nextcloud/vue/components/NcButton', () => ({ default: stub }))
vi.mock('@nextcloud/vue', () => ({ NcButton: stub }))
vi.mock('vue-material-design-icons/Close.vue', () => ({ default: stub }))
vi.mock('vue-material-design-icons/ChevronLeft.vue', () => ({ default: stub }))
vi.mock('vue-material-design-icons/ChevronRight.vue', () => ({ default: stub }))
vi.mock('@conduction/nextcloud-vue/dist/nextcloud-vue.css', () => ({}))

/** The translations of a frontend catalogue, read the way Nextcloud loads it. */
function catalogue(locale) {
	let translations = null
	const OC = {
		L10N: {
			register: (app, table) => {
				translations = table
			},
		},
	}
	new Function('OC', readFileSync(resolve(ROOT, `l10n/${locale}.js`), 'utf8'))(OC)
	return translations
}

describe('the apps menu tour in Dutch', { timeout: 60000 }, () => {
	beforeAll(() => {
		window.matchMedia =
			window.matchMedia
			|| (() => ({
				matches: false,
				addEventListener() {},
				removeEventListener() {},
			}))
	})

	// @spec openspec/specs/apps-menu-walkthrough/spec.md#scenario-the-copy-is-in-dutch-for-a-dutch-person
	it('titles the pin step "Zet een app vast in de bovenbalk" for a Dutch person', async () => {
		const data = JSON.parse(
			readFileSync(resolve(ROOT, 'src/walkthrough/apps-menu.json'), 'utf8'),
		)
		const pin = data.walkthrough.tours[0].steps.find((s) => s.id === 'pin')
		expect(pin.title).toBe('Pin an app to the top bar')

		const l10n = await import('@nextcloud/l10n')
		l10n.register('thematiq', catalogue('nl'))
		const { translate } = await import('../../src/menuWalkthrough.js')

		expect(translate(pin.title)).toBe('Zet een app vast in de bovenbalk')
	})
})
