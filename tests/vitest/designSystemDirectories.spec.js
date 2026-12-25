/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Where each design system's stylesheets live (css-architecture spec,
 * "Design system directories"): every stylesheet a bundle in
 * design-systems.json names resolves to a file under the system's own
 * directory, and token sets stay in css/tokens/.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const cssDir = path.join(root, 'css')
const systems = JSON.parse(
	fs.readFileSync(path.join(root, 'design-systems.json'), 'utf8'),
)
const tokenSets = JSON.parse(
	fs.readFileSync(path.join(root, 'token-sets.json'), 'utf8'),
)

/**
 * One design system bundle by id.
 *
 * @param {string} id The design system id.
 * @return {{stylesheets: string[]}} The bundle.
 */
function bundle(id) {
	const found = systems.find((s) => s.id === id)
	expect(found, `${id} is declared`).toBeDefined()
	return found
}

/**
 * Whether a bundle path names a stylesheet that exists.
 *
 * @param {string} sheet A path such as `systems/lasuite/fonts`.
 * @return {boolean} True when css/<sheet>.css exists.
 */
function exists(sheet) {
	return fs.existsSync(path.join(cssDir, `${sheet}.css`))
}

describe('design system directories', () => {
	it('keeps every nldesign stylesheet in css/systems/nldesign and the token sets in css/tokens', () => {
		expect(bundle('nldesign').stylesheets).toEqual([
			'systems/nldesign/fonts',
			'systems/nldesign/defaults',
			'systems/nldesign/utrecht-bridge',
			'systems/nldesign/theme',
			'systems/nldesign/overrides',
			'systems/nldesign/element-overrides',
		])
		for (const sheet of bundle('nldesign').stylesheets) {
			expect(exists(sheet), `${sheet}.css exists`).toBe(true)
		}
		const nldesignSets = tokenSets.filter((s) => s.design_system === 'nldesign')
		expect(nldesignSets.length).toBeGreaterThan(0)
		for (const set of nldesignSets) {
			expect(
				fs.existsSync(path.join(cssDir, 'tokens', `${set.id}.css`)),
				`css/tokens/${set.id}.css exists`,
			).toBe(true)
			expect(exists(`systems/nldesign/${set.id}`)).toBe(false)
		}
	})

	it('keeps every lasuite stylesheet and font binary in css/systems/lasuite, and the --lasuite namespaces out of the other systems', () => {
		expect(bundle('lasuite').stylesheets).toEqual([
			'systems/lasuite/fonts',
			'systems/lasuite/defaults',
			'systems/lasuite/brand-override',
			'systems/lasuite/bridge',
			'systems/lasuite/element-overrides',
		])
		for (const sheet of bundle('lasuite').stylesheets) {
			expect(exists(sheet), `${sheet}.css exists`).toBe(true)
		}
		const fonts = fs.readdirSync(path.join(cssDir, 'systems/lasuite/fonts'))
		expect(fonts.some((f) => f.endsWith('.woff2'))).toBe(true)
		for (const other of ['nldesign', 'high-contrast', 'summer-breeze']) {
			const dir = path.join(cssDir, 'systems', other)
			for (const file of fs.readdirSync(dir)) {
				if (!file.endsWith('.css')) {
					continue
				}
				expect(
					fs.readFileSync(path.join(dir, file), 'utf8'),
					`${other}/${file} stays out of the --lasuite namespace`,
				).not.toMatch(/--lasuite/)
			}
		}
	})

	it('resolves cunningham to the lasuite files and leaves brand-override out', () => {
		const sheets = bundle('cunningham').stylesheets
		expect(sheets).toEqual([
			'systems/lasuite/fonts',
			'systems/lasuite/defaults',
			'systems/lasuite/bridge',
			'systems/lasuite/element-overrides',
		])
		expect(sheets).not.toContain('systems/lasuite/brand-override')
		expect(fs.existsSync(path.join(cssDir, 'systems/cunningham'))).toBe(false)
		for (const sheet of sheets) {
			expect(exists(sheet), `${sheet}.css exists`).toBe(true)
		}
	})
})
