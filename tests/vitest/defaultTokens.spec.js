/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The defaults and the bridge stylesheet (css-architecture: "Brand color
 * tokens defined", "Status color tokens defined" and "No circular references").
 *
 * The files are read as shipped, because that is what a set falls back on.
 */
import { describe, expect, it } from 'vitest'
import fs from 'fs'
import path from 'path'

const dir = path.resolve(__dirname, '..', '..', 'css/systems/nldesign')
const defaults = fs.readFileSync(path.join(dir, 'defaults.css'), 'utf8')
// The comments explain the forbidden pattern with an example, so they are left out.
const bridge = fs
	.readFileSync(path.join(dir, 'utrecht-bridge.css'), 'utf8')
	.replace(/\/\*[\s\S]*?\*\//g, '')

/** The custom properties declared in the first `:root` rule of a stylesheet. */
function rootTokens(css) {
	const start = css.indexOf(':root')
	const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('\n}', start))
	const tokens = {}
	for (const match of body.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)) {
		tokens[match[1]] = match[2].trim()
	}
	return tokens
}

describe('default brand and status tokens', () => {
	const tokens = rootTokens(defaults)

	it('defines the Rijkshuisstijl brand colours', () => {
		expect(tokens['--nldesign-color-primary']).toBe('#154273')
		expect(tokens['--nldesign-color-primary-text']).toBe('#ffffff')
		expect(tokens['--nldesign-color-primary-hover']).toBe('#1d5499')
		expect(tokens['--nldesign-color-primary-light']).toBe('#e8f0f8')
		expect(tokens['--nldesign-color-primary-light-hover']).toBe('#d4e4f2')
	})

	it('defines error, warning, success and info, each with an rgb variant', () => {
		const status = {
			error: '#d52b1e',
			warning: '#e17000',
			success: '#39870c',
			info: '#007bc7',
		}

		for (const [name, hex] of Object.entries(status)) {
			expect(tokens[`--nldesign-color-${name}`], name).toBe(hex)
			expect(tokens[`--nldesign-color-${name}-rgb`], `${name} rgb`).toMatch(
				/^\d{1,3}, \d{1,3}, \d{1,3}$/,
			)
		}
	})

	it('keeps each rgb variant equal to its hex colour', () => {
		for (const name of ['error', 'warning', 'success', 'info']) {
			const hex = tokens[`--nldesign-color-${name}`].slice(1)
			const channels = [0, 2, 4]
				.map((at) => parseInt(hex.slice(at, at + 2), 16))
				.join(', ')

			expect(tokens[`--nldesign-color-${name}-rgb`], name).toBe(channels)
		}
	})
})

describe('bridge fallbacks', () => {
	it('never fall back to the variable they are reading', () => {
		const selfFallbacks = [
			...bridge.matchAll(/var\(\s*(--[a-z0-9-]+)\s*,\s*var\(\s*\1\s*[,)]/g),
		].map((match) => match[1])

		expect(selfFallbacks).toEqual([])
	})

	it('only fall back to a nldesign variable the defaults define', () => {
		const defined = new Set(Object.keys(rootTokens(defaults)))
		const unknown = []

		for (const match of bridge.matchAll(
			/var\(\s*--[a-z0-9-]+\s*,\s*var\(\s*(--[a-z0-9-]+)/g,
		)) {
			if (match[1].startsWith('--nldesign-') && !defined.has(match[1])) {
				unknown.push(match[1])
			}
		}

		expect([...new Set(unknown)]).toEqual([])
	})
})
