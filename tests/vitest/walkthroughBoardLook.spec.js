/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The walkthrough bundle swaps the library's board-look sheet for an empty
 * one, so the tour puts none of the library's board-look rules on a page.
 * The stand-in must export every name the library's sheet exports, or the
 * import in the library breaks the bundle.
 *
 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-starts-on-the-first-open-of-the-apps-menu-req-tqwt-002
 */

import fs from 'fs'
import path from 'path'
import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import { describe, it, expect } from 'vitest'
import * as stub from '../../src/walkthroughBoardLook.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const require = createRequire(import.meta.url)

/**
 * The names an ES module's source exports.
 *
 * @param {string} source The module source
 * @return {string[]} The exported names, sorted
 */
function exportedNames(source) {
	const names = new Set()
	for (const match of source.matchAll(/^export\s+(?:const|let|var|function)\s+([A-Za-z0-9_$]+)/gm)) {
		names.add(match[1])
	}
	for (const match of source.matchAll(/^export\s*\{([^}]*)\}/gm)) {
		for (const part of match[1].split(',')) {
			const name = part.split(/\s+as\s+/).pop().trim()
			if (name !== '') {
				names.add(name)
			}
		}
	}
	return [...names].sort()
}

describe('walkthroughBoardLook', () => {
	it('exports every name the library board-look sheet exports, each an empty string', () => {
		const library = fs.readFileSync(
			require.resolve('@conduction/nextcloud-vue/dist/esm/utils/boardLookSheet.js'),
			'utf8',
		)
		const names = exportedNames(library)
		expect(names.length).toBeGreaterThan(0)
		expect(Object.keys(stub).sort()).toEqual(names)
		for (const name of names) {
			expect(stub[name]).toBe('')
		}
	})

	it('is what the walkthrough bundle loads in place of the library sheet', () => {
		const config = fs.readFileSync(path.join(root, 'webpack.menu-walkthrough.config.js'), 'utf8')
		expect(config).toMatch(
			/\[require\.resolve\('@conduction\/nextcloud-vue\/dist\/esm\/utils\/boardLookSheet\.js'\)\]:\s*path\.join\(__dirname, 'src', 'walkthroughBoardLook\.js'\)/,
		)
	})
})
