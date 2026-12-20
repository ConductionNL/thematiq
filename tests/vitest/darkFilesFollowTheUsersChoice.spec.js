/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A user picks dark in core's Appearance settings: core marks that user's
 * body with `data-theme-dark` (or `data-themes` naming dark), and the set's
 * dark values apply on that user's pages only. A user who chose nothing
 * follows the operating system; a user who chose light, or high contrast,
 * keeps it. Every shipped dark file is read and each of its blocks must be
 * scoped to exactly one of those two cases, never to every page.
 *
 * @spec openspec/specs/platform-properties/spec.md
 */
import { describe, expect, it } from 'vitest'
import * as fs from 'fs'
import * as path from 'path'

const DIR = path.resolve(__dirname, '..', '..', 'css/tokens/dark')
const FILES = fs.readdirSync(DIR).filter((f) => f.endsWith('.css'))

const CHOSEN = [
	'body[data-theme-dark]',
	'body[data-themes*=dark]',
	':root:is(:has(> body[data-theme-dark]), :has(> body[data-themes*=dark]))',
].join(', ')
const NONE_CHOSEN = [
	'body:not([data-theme-light]):not([data-theme-dark]):not([data-theme-light-highcontrast]):not([data-theme-dark-highcontrast])',
	':root:is(:not(:has(> body:is([data-theme-light], [data-theme-dark], [data-theme-light-highcontrast], [data-theme-dark-highcontrast]))))',
].join(', ')

/**
 * The top-level blocks of a sheet, with the at-rule they sit in.
 *
 * @param {string} css The sheet.
 * @return {Array<{media: string, selector: string}>} The blocks.
 */
function blocks(css) {
	const plain = css.replace(/\/\*[\s\S]*?\*\//g, '')
	const out = []
	let depth = 0
	let head = ''
	let media = ''
	for (const ch of plain) {
		if (ch === '{') {
			const prelude = head.trim().replace(/\s+/g, ' ')
			if (prelude.startsWith('@')) {
				media = prelude
			} else if (depth === 0 || (depth === 1 && media !== '')) {
				out.push({ media: depth === 0 ? '' : media, selector: prelude })
			}
			depth++
			head = ''
		} else if (ch === '}') {
			depth--
			if (depth === 0) {
				media = ''
			}
			head = ''
		} else if (ch === ';') {
			head = ''
		} else {
			head += ch
		}
	}
	return out
}

describe("a set's dark values follow each user's own choice", () => {
	it('ships dark files', () => {
		expect(FILES.length).toBeGreaterThan(10)
	})

	it.each(FILES)(
		'%s applies only for a user who chose dark, or chose nothing on a dark system',
		(file) => {
			const found = blocks(fs.readFileSync(path.join(DIR, file), 'utf8'))
			expect(found.length).toBeGreaterThan(0)
			expect(
				found.some((b) => b.media === '' && b.selector === CHOSEN),
				'a block for the user who chose dark',
			).toBe(true)
			for (const block of found) {
				if (block.media === '') {
					expect(block.selector).toBe(CHOSEN)
				} else {
					expect(block.media).toBe('@media (prefers-color-scheme: dark)')
					expect(block.selector).toBe(NONE_CHOSEN)
				}
			}
		},
	)
})
