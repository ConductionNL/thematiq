/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Every script and stylesheet the app asks Nextcloud to load by name exists
 * under the app's own js/ or css/ folder, so a page that loads them finds
 * each one. Names are read from the PHP that registers them: a quoted name
 * or a class constant of the same file.
 *
 * @spec openspec/specs/app-identity/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')

/**
 * Every .php file under a folder, recursively.
 *
 * @param {string} dir Folder relative to the app root.
 * @return {string[]} Paths relative to the app root.
 */
function phpFiles(dir) {
	return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
		const rel = path.join(dir, entry.name)
		if (entry.isDirectory()) {
			return phpFiles(rel)
		}
		return entry.name.endsWith('.php') ? [rel] : []
	})
}

/**
 * The asset names a PHP file registers, as `{kind, name, file}`.
 *
 * @return {Array<{kind: string, name: string, file: string}>} The names.
 */
function registeredAssets() {
	const found = []
	for (const file of phpFiles('lib')) {
		const source = fs.readFileSync(path.join(ROOT, file), 'utf8')
		const constants = {}
		for (const m of source.matchAll(/const\s+(\w+)\s*=\s*'([^']+)'/g)) {
			constants[m[1]] = m[2]
		}
		const call = /\\OCP\\Util::add(Script|Style)\((?:application:\s*)?[^,]+,\s*(?:file:\s*)?([^)]+)\)/g
		for (const m of source.matchAll(call)) {
			const arg = m[2].trim()
			const literal = arg.match(/^'([^']+)'$/)
			const constant = arg.match(/^self::(\w+)$/)
			const name = literal ? literal[1] : constant ? constants[constant[1]] : null
			if (name) {
				found.push({ kind: m[1] === 'Script' ? 'js' : 'css', name, file })
			}
		}
	}
	return found
}

describe('assets resolve under the app id', () => {
	const assets = registeredAssets()

	it('finds the names the app registers', () => {
		expect(assets.length).toBeGreaterThan(15)
		expect(assets.map((a) => a.name)).toContain('preview-banner')
	})

	it('has a file on disk for every script and stylesheet it registers', () => {
		// js/vendor/ is built by `npm run build` and not committed; the login
		// service registers those scripts only when the file exists (is_file).
		const missing = assets
			.filter((a) => !a.name.startsWith('vendor/'))
			.filter((a) => !fs.existsSync(path.join(ROOT, a.kind, a.name + '.' + a.kind)))
			.map((a) => a.kind + '/' + a.name + '.' + a.kind + ' (from ' + a.file + ')')

		expect(missing).toEqual([])
	})
})
