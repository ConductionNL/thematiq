/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Fira Sans faces of css/systems/nldesign/fonts.css (css-architecture:
 * "Fira Sans font faces registered" and "Font file formats supported").
 *
 * The stylesheet is generated, so the test reads the shipped file rather than
 * the generator's table: what a browser gets is what counts.
 */
import { describe, expect, it } from 'vitest'
import fs from 'fs'
import path from 'path'

const root = path.resolve(__dirname, '..', '..')
const css = fs.readFileSync(
	path.join(root, 'css/systems/nldesign/fonts.css'),
	'utf8',
)

/** Every @font-face block as its descriptors. */
function faces() {
	return [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((block) => {
		const body = block[1]
		const pick = (name) =>
			(body.match(new RegExp(`${name}:\\s*([^;]+);`)) || [])[1]?.trim()
		return {
			family: pick('font-family')?.replace(/['"]/g, ''),
			weight: pick('font-weight'),
			style: pick('font-style'),
			display: pick('font-display'),
			src: (body.match(/src:\s*([^;]+);/) || [])[1] || '',
		}
	})
}

/** The Fira Sans text faces: the ones that carry a weight and a style. */
function firaSansTextFaces() {
	return faces().filter(
		(face) => face.family === 'Fira Sans' && face.src.includes('woff2'),
	)
}

describe('Fira Sans font faces', () => {
	it('registers regular and bold, upright and italic', () => {
		const have = firaSansTextFaces().map(
			(face) => `${face.weight} ${face.style}`,
		)

		for (const wanted of [
			'400 normal',
			'400 italic',
			'700 normal',
			'700 italic',
		]) {
			expect(have, wanted).toContain(wanted)
		}
	})

	it('shows text at once while a face loads', () => {
		const faceList = firaSansTextFaces()

		expect(faceList.length).toBeGreaterThanOrEqual(4)
		for (const face of faceList) {
			expect(face.display, `${face.weight} ${face.style}`).toBe('swap')
		}
	})

	it('names the installed font first, then woff2, then woff, from the fonts folder', () => {
		for (const face of firaSansTextFaces()) {
			const sources = face.src
				.split(/,\s*(?=local\(|url\()/)
				.map((part) => part.trim())

			expect(sources[0], `${face.weight} ${face.style}`).toMatch(/^local\(/)
			expect(sources[1]).toMatch(/format\('woff2'\)/)
			expect(sources[2]).toMatch(/format\('woff'\)/)
			for (const url of face.src.matchAll(/url\('([^']+)'\)/g)) {
				expect(url[1]).toMatch(/^fonts\//)
				expect(
					fs.existsSync(path.join(root, 'css/systems/nldesign', url[1])),
					url[1],
				).toBe(true)
			}
		}
	})
})
