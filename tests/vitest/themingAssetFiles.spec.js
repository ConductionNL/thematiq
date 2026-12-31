/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A token set's `theming` object names a logo and may name a background. The
 * theming sync dialog offers those files to Nextcloud, so each one has to be
 * there and has to be a real image of a type the dialog can show.
 *
 * @spec openspec/specs/theming-sync-dialog/spec.md
 */
import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'

const root = join(__dirname, '..', '..')
const sets = JSON.parse(readFileSync(join(root, 'token-sets.json'), 'utf8'))

/** Every file a token set names under `theming`, as { set, field, file }. */
function named(field) {
	return sets
		.filter((set) => set.theming && set.theming[field])
		.map((set) => ({ set: set.id, field, file: set.theming[field] }))
}

const TYPES = {
	'.svg': (bytes) => bytes.toString('utf8').includes('<svg'),
	'.png': (bytes) =>
		bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])),
	'.jpg': (bytes) => bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
	'.jpeg': (bytes) => bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
	'.webp': (bytes) =>
		bytes.subarray(0, 4).toString('latin1') === 'RIFF'
		&& bytes.subarray(8, 12).toString('latin1') === 'WEBP',
}

describe('the files a token set names for theming sync', () => {
	it('names a logo for at least one set, so the checks below are not empty', () => {
		expect(named('logo').length).toBeGreaterThan(0)
	})

	for (const [field, folder] of [
		['logo', 'img/logos/'],
		['background', 'img/backgrounds/'],
	]) {
		it(`keeps every ${field} under ${folder} and in the app`, () => {
			for (const { set, file } of named(field)) {
				expect(file.startsWith(folder), `${set}: ${file}`).toBe(true)
				expect(existsSync(join(root, file)), `${set}: ${file} exists`).toBe(
					true,
				)
			}
		})

		it(`keeps every ${field} a real image of a type the dialog shows`, () => {
			for (const { set, file } of named(field)) {
				const check = TYPES[extname(file).toLowerCase()]
				expect(check, `${set}: ${file} has an image type`).toBeTypeOf(
					'function',
				)
				const bytes = readFileSync(join(root, file))
				expect(bytes.length, `${set}: ${file} is not empty`).toBeGreaterThan(
					0,
				)
				expect(check(bytes), `${set}: ${file} reads as its type`).toBe(true)
			}
		})
	}
})
