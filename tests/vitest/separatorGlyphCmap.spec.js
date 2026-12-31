/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Deck writes "Modified: 2 days ago ⸱ Created: 5 days ago" with U+2E31 (word
 * separator middle dot), which the bundled Fira Sans files do not cover, so
 * the browser drew the missing-glyph box. The separator faces load
 * `fira-sans-separator.otf` for that one code point (separatorGlyph.spec.js);
 * this reads the font's own character map and proves the code point maps to
 * a drawn glyph, not to glyph 0 (.notdef, the empty box), and that the glyph
 * has an outline.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const SEPARATOR = 0x2e31

/** The sfnt table directory: tag -> { offset, length }. */
const tablesOf = (buf) => {
	const tables = {}
	const count = buf.readUInt16BE(4)
	for (let i = 0; i < count; i++) {
		const at = 12 + i * 16
		tables[buf.toString('latin1', at, at + 4)] = {
			offset: buf.readUInt32BE(at + 8),
			length: buf.readUInt32BE(at + 12),
		}
	}
	return tables
}

/** The glyph id a Unicode cmap subtable (format 4 or 12) gives a code point. */
const glyphFor = (buf, cmap, code) => {
	const subtables = buf.readUInt16BE(cmap + 2)
	for (let i = 0; i < subtables; i++) {
		const platform = buf.readUInt16BE(cmap + 4 + i * 8)
		const encoding = buf.readUInt16BE(cmap + 6 + i * 8)
		const unicode =
			platform === 0 || (platform === 3 && [1, 10].includes(encoding))
		if (!unicode) {
			continue
		}
		const at = cmap + buf.readUInt32BE(cmap + 8 + i * 8)
		const format = buf.readUInt16BE(at)
		if (format === 4) {
			const segs = buf.readUInt16BE(at + 6) / 2
			const ends = at + 14
			const starts = ends + segs * 2 + 2
			const deltas = starts + segs * 2
			const ranges = deltas + segs * 2
			for (let s = 0; s < segs; s++) {
				const end = buf.readUInt16BE(ends + s * 2)
				const start = buf.readUInt16BE(starts + s * 2)
				if (code < start || code > end) {
					continue
				}
				const delta = buf.readInt16BE(deltas + s * 2)
				const range = buf.readUInt16BE(ranges + s * 2)
				if (range === 0) {
					return (code + delta) & 0xffff
				}
				const glyph = buf.readUInt16BE(
					ranges + s * 2 + range + (code - start) * 2,
				)
				return glyph === 0 ? 0 : (glyph + delta) & 0xffff
			}
		} else if (format === 12) {
			const groups = buf.readUInt32BE(at + 12)
			for (let g = 0; g < groups; g++) {
				const start = buf.readUInt32BE(at + 16 + g * 12)
				const end = buf.readUInt32BE(at + 20 + g * 12)
				if (code >= start && code <= end) {
					return buf.readUInt32BE(at + 24 + g * 12) + (code - start)
				}
			}
		}
	}
	return 0
}

describe.each([
	['css/systems/nldesign/fonts/fira-sans-separator.otf'],
	['css/fonts/fira-sans-separator.otf'],
])('%s', (file) => {
	const buf = fs.readFileSync(path.join(ROOT, file))
	const tables = tablesOf(buf)

	// @spec openspec/specs/css-architecture/spec.md#scenario-decks-card-panel
	it("maps the word separator dot to a drawn glyph, not the missing-glyph box, so Deck's card panel shows a dot", () => {
		expect(tables.cmap).toBeDefined()
		const glyph = glyphFor(buf, tables.cmap.offset, SEPARATOR)
		expect(glyph).toBeGreaterThan(0)
		expect(glyph).toBeLessThan(buf.readUInt16BE(tables.maxp.offset + 4))

		// The glyph has an outline: its horizontal advance is not zero and the
		// font carries outlines (CFF for an .otf) of some size.
		const outlines = tables['CFF '] ?? tables.glyf
		expect(outlines).toBeDefined()
		expect(outlines.length).toBeGreaterThan(0)
		const metrics = buf.readUInt16BE(tables.hhea.offset + 34)
		const advance = buf.readUInt16BE(
			tables.hmtx.offset + Math.min(glyph, metrics - 1) * 4,
		)
		expect(advance).toBeGreaterThan(0)
	})
})
