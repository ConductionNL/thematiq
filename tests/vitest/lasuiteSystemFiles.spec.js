/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The La Suite design system keeps its stylesheets and fonts in one directory,
 * and its --lasuite-* variables live nowhere else among the design systems.
 * design-systems.json names the files the system loads; the directory tree
 * says where they are and what else defines the namespace.
 *
 * @spec openspec/specs/css-architecture/spec.md#scenario-la-suite-system-files-in-correct-directory
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { describe, expect, it } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const systemsDir = path.join(root, 'css/systems')
const lasuiteDir = path.join(systemsDir, 'lasuite')

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'design-systems.json'), 'utf8'))
const lasuite = manifest.find((system) => system.id === 'lasuite')

/** Every css file under a directory, relative to it. */
function cssFiles(dir) {
	return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const full = path.join(dir, entry.name)
		if (entry.isDirectory()) {
			return cssFiles(full).map((file) => path.join(entry.name, file))
		}
		return entry.name.endsWith('.css') ? [entry.name] : []
	})
}

describe('La Suite system files', () => {
	it('is a design system of the manifest that loads its stylesheets from systems/lasuite', () => {
		expect(lasuite).toBeDefined()
		const own = JSON.stringify(lasuite)
		expect(own).toContain('systems/lasuite/fonts')
		expect(own).toContain('systems/lasuite/defaults')
		expect(own).toContain('systems/lasuite/brand-override')
		expect(own).toContain('systems/lasuite/bridge')
		expect(own).toContain('systems/lasuite/element-overrides')
	})

	it('keeps fonts, defaults, brand override, bridge and element overrides in css/systems/lasuite', () => {
		const files = cssFiles(lasuiteDir)
		for (const name of ['fonts.css', 'defaults.css', 'brand-override.css', 'bridge.css', 'element-overrides.css']) {
			expect(files, name).toContain(name)
		}
	})

	it('keeps its font binaries in css/systems/lasuite/fonts', () => {
		const binaries = fs.readdirSync(path.join(lasuiteDir, 'fonts')).filter((name) => name.endsWith('.woff2'))
		expect(binaries.length).toBeGreaterThan(0)
	})

	it('shares the --lasuite namespace with no other design system directory', () => {
		const others = fs.readdirSync(systemsDir, { withFileTypes: true })
			.filter((entry) => entry.isDirectory() && entry.name !== 'lasuite')
		expect(others.length).toBeGreaterThan(0)

		for (const dir of others) {
			for (const file of cssFiles(path.join(systemsDir, dir.name))) {
				const source = fs.readFileSync(path.join(systemsDir, dir.name, file), 'utf8')
				expect(source, `${dir.name}/${file}`).not.toMatch(/--lasuite-/)
			}
		}
	})

	it('defines the --lasuite namespace in its own directory', () => {
		const defining = cssFiles(lasuiteDir).filter((file) => /--lasuite-/.test(fs.readFileSync(path.join(lasuiteDir, file), 'utf8')))
		expect(defining.length).toBeGreaterThan(0)
	})
})
