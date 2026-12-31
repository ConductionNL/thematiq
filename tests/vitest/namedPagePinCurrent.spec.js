/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A named page may mark no pinned app current: the kvk set asks for it on
 * its pin row with --thematiq-pin-current-on-named-page: none, which
 * js/app-menu.js reads (tests/vitest/appMenuPins.spec.js). No other sheet
 * sets it, so zuiddrecht and every other set keep the open app's pin current.
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-named-page-may-mark-no-pinned-app-current
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const read = (file) => strip(fs.readFileSync(path.join(ROOT, file), 'utf8'))
const SETTER = /--thematiq-pin-current-on-named-page\s*:/

/**
 * Every .css file under a directory, relative to the repository root.
 *
 * @param {string} dir The directory.
 * @return {string[]} The files.
 */
function sheets(dir) {
	const out = []
	for (const entry of fs.readdirSync(path.join(ROOT, dir), {
		withFileTypes: true,
	})) {
		const rel = dir + '/' + entry.name
		if (entry.isDirectory()) {
			out.push(...sheets(rel))
		} else if (entry.name.endsWith('.css')) {
			out.push(rel)
		}
	}
	return out
}

describe('a named page may mark no pinned app current', () => {
	it('the kvk set asks for it on its pin row', () => {
		const kvk = read('css/token-overrides/kvk.css')
		const selector = ':root body:not(#body-login) #header .thematiq-app-pins {'
		const at = kvk.indexOf(selector)
		expect(at).toBeGreaterThan(-1)
		const body = kvk.slice(at, kvk.indexOf('}', at))
		expect(body).toMatch(/--thematiq-pin-current-on-named-page: none;/)
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-another-set-named-page-may-mark-no-pinned-app-current
	it('no other sheet sets it, so zuiddrecht keeps the open app current', () => {
		const setters = sheets('css').filter((file) => SETTER.test(read(file)))
		expect(setters).toEqual(['css/token-overrides/kvk.css'])
		expect(
			fs.existsSync(path.join(ROOT, 'css/token-overrides/zuiddrecht.css')),
		).toBe(true)
	})
})
