/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The table header colour token paints a table's header cells only. No rule
 * of the layer hands it to the muted text colour, which every body cell reads.
 *
 * @spec openspec/specs/table-header-colour-scope/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const TOKEN = '--nldesign-component-table-header-color'

/** The stylesheets that apply tokens to the page (not the admin panel's own preview). */
const LAYER_FILES = [
	'css/component-scopes.css',
	...fs
		.readdirSync(path.join(ROOT, 'css/systems/nldesign'))
		.filter((name) => name.endsWith('.css'))
		.map((name) => 'css/systems/nldesign/' + name),
]

/**
 * Every declaration in the layer that reads the table header colour token.
 *
 * @return {Array<{file: string, prop: string, selector: string}>} The readers.
 */
function readers() {
	const found = []
	for (const file of LAYER_FILES) {
		postcss.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')).walkDecls((decl) => {
			if (decl.value.includes(TOKEN) && decl.prop !== TOKEN) {
				found.push({
					file,
					prop: decl.prop,
					selector: decl.parent.selector.replace(/\s+/g, ' '),
				})
			}
		})
	}
	return found
}

describe('the table header colour paints header cells only', () => {
	it('is read by rules for `th` and by nothing else', () => {
		const all = readers()

		expect(all.length).toBeGreaterThan(0)
		expect(
			all.filter((entry) => !entry.selector.split(',').every((part) => part.trim().startsWith('th'))),
		).toEqual([])
	})

	it('is read as a text colour and never handed to the muted colour of other cells', () => {
		const all = readers()

		expect(all.filter((entry) => entry.prop !== 'color')).toEqual([])
		expect(all.filter((entry) => /maxcontrast|muted/.test(entry.prop))).toEqual([])
	})
})
