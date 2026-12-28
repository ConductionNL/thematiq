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
const css = fs
	.readFileSync(path.join(ROOT, 'css/component-scopes.css'), 'utf8')
	.replace(/\/\*[\s\S]*?\*\//g, '')

/**
 * The bodies of every rule whose selector list includes exactly this selector.
 *
 * @param {string} selector The selector.
 * @return {string[]} The bodies.
 */
const bodiesOf = (selector) => {
	const out = []
	const re = /([^{}]+)\{([^{}]*)\}/g
	let m
	while ((m = re.exec(css))) {
		if (
			m[1]
				.split(',')
				.map((s) => s.trim())
				.includes(selector)
		) {
			out.push(m[2])
		}
	}
	return out
}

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

describe('the table header colour scope', () => {
	it('no longer redirects the muted text colour across the whole table', () => {
		for (const body of bodiesOf('table')) {
			expect(body).not.toMatch(/--color-text-maxcontrast\s*:/)
		}
	})

	it('paints the header cells from the token, inheriting without one', () => {
		expect(
			bodiesOf('th:where(:not(.files-list *):not(.cn-look-board *):not(.fc *))').join(
				'\n',
			),
		).toMatch(
			/color:\s*var\(--nldesign-component-table-header-color,\s*inherit\)/,
		)
	})

	it("leaves Calendar's week header cells (FullCalendar) to the app's own colours", () => {
		const themeCss = fs.readFileSync(
			path.join(ROOT, 'css/systems/nldesign/theme.css'),
			'utf8',
		)
		expect(css).toContain(
			'th:where(:not(.files-list *):not(.cn-look-board *):not(.fc *))',
		)
		expect(themeCss).toContain(
			'th:not(.cn-look-board *):not(.files-list *):not(.fc *)',
		)
	})

	it('leaves the Files list header cells unfilled, so its header is one piece', () => {
		expect(bodiesOf('th')).toEqual([])
	})
})
