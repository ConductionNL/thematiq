/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Every logo and background a token set names in its theming metadata is a file
 * the app ships, and it is a real image of an accepted type: the sync dialog
 * copies these files into Nextcloud's own theming, so a dangling path or a
 * mislabelled file would break the sync for that set.
 *
 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-logo-file-stored-correctly
 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-background-file-stored-correctly
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const sets = JSON.parse(fs.readFileSync(path.join(ROOT, 'token-sets.json'), 'utf8'))

const LOGO_TYPES = ['.svg', '.png', '.jpg', '.jpeg', '.webp']
const BACKGROUND_TYPES = ['.png', '.jpg', '.jpeg', '.webp']

/** Every [set id, field, path] a set's theming names for the given fields. */
function named(fields) {
	const found = []
	for (const set of sets) {
		for (const field of fields) {
			const value = set.theming?.[field]
			if (value !== undefined) {
				found.push([set.id, field, value])
			}
		}
	}
	return found
}

/** The image kind the first bytes of a file say it is, or null. */
function sniff(file) {
	const head = fs.readFileSync(file).subarray(0, 512)
	const text = fs
		.readFileSync(file, 'utf8')
		.slice(0, 4096)
		.replace(/<!--[\s\S]*?-->/g, '')
		.trimStart()
	if (
		text.startsWith('<svg')
		|| (text.startsWith('<?xml') && text.includes('<svg'))
	) {
		return 'svg'
	}
	if (head.subarray(0, 4).toString('hex') === '89504e47') {
		return 'png'
	}
	if (head.subarray(0, 3).toString('hex') === 'ffd8ff') {
		return 'jpg'
	}
	if (
		head.subarray(0, 4).toString() === 'RIFF'
		&& head.subarray(8, 12).toString() === 'WEBP'
	) {
		return 'webp'
	}
	return null
}

describe('Requirement: Bundled Organization Images', () => {
	const logos = named(['logo', 'logo_dark'])

	it('Scenario: Logo file stored correctly, every named logo ships under the app directory and is a valid image', () => {
		expect(logos.length).toBeGreaterThan(0)
		for (const [id, field, rel] of logos) {
			const ext = path.extname(rel).toLowerCase()
			expect(LOGO_TYPES, `${id}.${field} has an accepted type`).toContain(ext)
			const file = path.join(ROOT, rel)
			expect(rel.startsWith('img/'), `${id}.${field} sits under img/`).toBe(
				true,
			)
			expect(fs.existsSync(file), `${id}.${field}: ${rel} exists`).toBe(true)
			const kind = sniff(file)
			expect(kind, `${id}.${field}: ${rel} is an image`).not.toBeNull()
			expect(
				ext.replace('.', '').replace('jpeg', 'jpg'),
				`${id}.${field}: ${rel} content matches its extension`,
			).toBe(kind)
		}
	})

	it('Scenario: Background file stored correctly, every named background ships and is a valid raster image', () => {
		for (const [id, field, rel] of named(['background'])) {
			const ext = path.extname(rel).toLowerCase()
			expect(
				BACKGROUND_TYPES,
				`${id}.${field} has an accepted type`,
			).toContain(ext)
			const file = path.join(ROOT, rel)
			expect(fs.existsSync(file), `${id}.${field}: ${rel} exists`).toBe(true)
			expect(sniff(file), `${id}.${field}: ${rel} is an image`).not.toBeNull()
		}
	})

	it('refuses a path that does not ship, so the check can fail', () => {
		expect(
			fs.existsSync(path.join(ROOT, 'img/logos/no-such-organisation.svg')),
		).toBe(false)
		expect(sniff(path.join(ROOT, 'token-sets.json'))).toBeNull()
	})
})
