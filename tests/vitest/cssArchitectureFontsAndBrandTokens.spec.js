/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The Fira Sans faces of the nldesign system and the brand colour tokens of its
 * defaults layer, read from the CSS files.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const SYSTEM = path.resolve(__dirname, '../../css/systems/nldesign')
const fontsCss = fs.readFileSync(path.join(SYSTEM, 'fonts.css'), 'utf8')
const defaultsCss = fs.readFileSync(path.join(SYSTEM, 'defaults.css'), 'utf8')

const firaFaces = [...fontsCss.matchAll(/@font-face\s*\{([^}]*)\}/g)]
	.map((match) => match[1])
	.filter((body) => /font-family:\s*'Fira Sans'/.test(body))

const face = (weight, style) => firaFaces.find((body) => new RegExp(`font-weight:\\s*${weight};`).test(body)
	&& new RegExp(`font-style:\\s*${style};`).test(body)
	&& !/unicode-range/.test(body))

describe('Requirement: Layer 1 -- fonts', () => {
	it.each([
		[400, 'normal'],
		[400, 'italic'],
		[700, 'normal'],
		[700, 'italic'],
	])('Scenario: Fira Sans font faces registered, weight %i %s is declared with font-display swap', (weight, style) => {
		const body = face(weight, style)

		expect(body, `${weight} ${style}`).toBeDefined()
		expect(body).toMatch(/font-display:\s*swap;/)
	})

	it('Scenario: Font file formats supported, every Fira Sans face asks for the local font first, then woff2, then woff, from the fonts directory', () => {
		const text = firaFaces.filter((body) => !/unicode-range/.test(body))

		expect(text.length).toBeGreaterThanOrEqual(4)
		for (const body of text) {
			const src = /src:([^;]*);/.exec(body)[1]
			expect(src.indexOf('local(')).toBeGreaterThanOrEqual(0)
			expect(src.indexOf('local(')).toBeLessThan(src.indexOf("format('woff2')"))
			expect(src.indexOf("format('woff2')")).toBeLessThan(src.indexOf("format('woff')"))
			for (const file of [...src.matchAll(/url\('(fonts\/[^']+)'\)/g)].map((match) => match[1])) {
				expect(fs.existsSync(path.join(SYSTEM, file)), file).toBe(true)
			}
		}
	})
})

describe('Requirement: Layer 2 -- Default Token Definitions', () => {
	it('Scenario: Brand color tokens defined, the defaults carry the Rijkshuisstijl blue and its four companions on :root', () => {
		const root = /:root\s*\{([\s\S]*?)\n\}/.exec(defaultsCss)[1]
		const expected = {
			'--nldesign-color-primary': '#154273',
			'--nldesign-color-primary-text': '#ffffff',
			'--nldesign-color-primary-hover': '#1d5499',
			'--nldesign-color-primary-light': '#e8f0f8',
			'--nldesign-color-primary-light-hover': '#d4e4f2',
		}

		for (const [name, value] of Object.entries(expected)) {
			expect(root, name).toMatch(new RegExp(`${name}:\\s*${value};`))
		}
	})
})
