/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Which design system a token set resolves to, and which stylesheets that
 * system loads, read from the shipped design-systems.json and token-sets.json
 * (css-architecture spec, "Design System Resolution"). The PHP service reads
 * the same two files, so a bundle that drifts from the spec fails here.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const systems = JSON.parse(read('design-systems.json'))
const tokenSets = JSON.parse(read('token-sets.json'))

const bundle = (id) => systems.find((system) => system.id === id)
const tokenSet = (id) => tokenSets.find((set) => set.id === id)

describe('design system resolution', () => {
	it('resolves a token set to its design system and the nldesign bundle', () => {
		const set = tokenSet('purmerend')
		expect(set.design_system).toBe('nldesign')
		expect(bundle(set.design_system).stylesheets).toEqual([
			'systems/nldesign/fonts',
			'systems/nldesign/defaults',
			'systems/nldesign/utrecht-bridge',
			'systems/nldesign/theme',
			'systems/nldesign/overrides',
			'systems/nldesign/element-overrides',
		])
	})

	// @spec openspec/specs/css-architecture/spec.md#scenario-la-suite-design-system-resolves
	it('loads the five lasuite stylesheets in order, then the lasuite token set', () => {
		expect(tokenSet('lasuite').design_system).toBe('lasuite')
		expect(bundle('lasuite').stylesheets).toEqual([
			'systems/lasuite/fonts',
			'systems/lasuite/defaults',
			'systems/lasuite/brand-override',
			'systems/lasuite/bridge',
			'systems/lasuite/element-overrides',
		])
		expect(fs.existsSync(path.join(root, 'css/tokens/lasuite.css'))).toBe(true)
	})

	it('loads the four shared stylesheets for cunningham, without the brand override', () => {
		expect(tokenSet('cunningham').design_system).toBe('cunningham')
		const sheets = bundle('cunningham').stylesheets
		expect(sheets).toEqual([
			'systems/lasuite/fonts',
			'systems/lasuite/defaults',
			'systems/lasuite/bridge',
			'systems/lasuite/element-overrides',
		])
		expect(sheets).not.toContain('systems/lasuite/brand-override')
		expect(read('css/tokens/cunningham.css')).toMatch(
			/--nldesign-color-primary:\s*#1a509f/i,
		)
	})
})
