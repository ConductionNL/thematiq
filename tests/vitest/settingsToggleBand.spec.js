/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The band that keeps Nextcloud's navigation toggle clear on the Theming page
 * (#2510) paints what the content area shows behind it, for every shipped set.
 *
 * nldesign paints the content area with `--color-main-background` as resolved
 * there, which component-scopes.css points at the set's content surface, and
 * hands the area's children the global value back. La Suite paints the area as
 * a card with its own surface token, and Summer Breeze makes it transparent over
 * its plain background. Each set's cascade is resolved in light and in both dark
 * scopes: the band must paint exactly what the area shows.
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-admin-page-is-drawn-as-tqtheming-req-aset-101
 */

import { describe, expect, it } from 'vitest'
import {
	bundle,
	cascade,
	ENVIRONMENTS,
	exists,
	read,
	reachesBody,
	resolve,
} from './support/setCascade.js'
import { compact } from './support/cssText.js'

const SETS = JSON.parse(read('token-sets.json')).filter((s) =>
	exists(`css/tokens/${s.id}.css`),
)

/** Nextcloud's own main background on body, light and dark. */
const PAGE = { light: '#ffffff', dark: '#171717' }

const CONTENT = ['#app-content-vue', '.app-content']
const CAPTURE = '#app-content-vue:has(> .settings-content > #thematiq-page-header)'
const BAND =
	'#app-content-vue > .settings-content:has(> #thematiq-page-header)::before'

/**
 * The custom properties one level down, each resolved against the level above,
 * as custom properties are computed where they are declared.
 *
 * @param {Record<string, string>} parent The level above.
 * @param {Record<string, string>} declared The level's own declarations.
 * @return {Record<string, string>} The level's variables.
 */
function level(parent, declared) {
	const out = { ...parent }
	for (const [name, value] of Object.entries(declared)) {
		if (!name.startsWith('--')) {
			continue
		}
		try {
			out[name] = resolve(value, { ...out, [name]: parent[name] })
		} catch {
			// Reads a variable only Nextcloud declares: not one the band uses.
			out[name] = value
		}
	}
	return out
}

/**
 * What the content area shows and what the band paints, for one set.
 *
 * @param {object} set The token-sets.json entry.
 * @param {object} env The environment.
 * @return {{shows: string, band: string}} Both colours.
 */
function paint(set, env) {
	const files = [...bundle(set), 'css/component-scopes.css', 'css/admin-page.css']
	const declared = {
		'--color-main-background': env.themes === 'light' ? PAGE.light : PAGE.dark,
		...cascade(files, env, (s) => reachesBody(s, env)),
	}
	const body = {}
	for (const [name, value] of Object.entries(declared)) {
		try {
			body[name] = resolve(value, declared)
		} catch {
			body[name] = value
		}
	}
	const own = cascade(files, env, (s) => CONTENT.includes(compact(s)))
	const content = level(body, {
		...own,
		...cascade(files, env, (s) => compact(s) === compact(CAPTURE)),
	})
	// Nextcloud's NcAppContent paints the area with the main background.
	let shows =
		own['background-color'] ?? own.background ?? 'var(--color-main-background)'
	shows = resolve(shows, content)
	if (shows === 'transparent') {
		const ground = body['background-color'] ?? body.background
		expect(
			ground,
			`${set.id}: the area is transparent over no colour of ours`,
		).toBeDefined()
		shows = resolve(ground, body)
	}
	const child = level(
		content,
		cascade(files, env, (s) =>
			/^:where\(.*#app-content-vue.*\) > \*$/.test(s.trim()),
		),
	)
	const band = cascade(files, env, (s) => compact(s) === compact(BAND))
	expect(band.background, 'the band rule').toBeDefined()
	return {
		shows: shows.toLowerCase(),
		band: resolve(band.background, child).toLowerCase(),
	}
}

describe('the navigation toggle band on the Theming page (#2510)', () => {
	it('covers every design system', () => {
		const systems = new Set(SETS.map((s) => s.design_system ?? 'nldesign'))
		for (const id of ['nldesign', 'lasuite', 'summer-breeze', 'high-contrast']) {
			expect(systems).toContain(id)
		}
	})

	for (const [envName, env] of Object.entries(ENVIRONMENTS)) {
		it(`paints what the content area shows for every set in the ${envName}`, () => {
			const wrong = {}
			for (const set of SETS) {
				const { shows, band } = paint(set, env)
				if (band !== shows) {
					wrong[set.id] = `band ${band} on ${shows}`
				}
			}
			expect(wrong).toEqual({})
		})
	}
})
