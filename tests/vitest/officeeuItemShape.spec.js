/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Office EU draws the label, not the hexagon, and its sign-in is the
 * signature. Two guards:
 *
 * 1. Every rule under css/workplace-apps/ that clips an item to the
 *    hexagon has a selector in css/token-overrides/officeeu.css that takes
 *    the clip back, so no hexagon stays reachable under the set. A new hex
 *    rule in a workplace-apps sheet fails here until the set takes it back.
 * 2. The set keeps the signature sign-in: the label motion kind, the
 *    stamp keyframes on the EU tag, a still image under reduced motion, and
 *    the SVG assets without script or external reference.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

import { describe, it, expect } from 'vitest'
import * as fs from 'fs'
import * as path from 'path'

const ROOT = path.resolve(__dirname, '../..')
const HEX_VAR = /--(?:tq|ct|dk|nt|st|tk|tl|tq-files)-hex\b/
const override = fs.readFileSync(
	path.join(ROOT, 'css/token-overrides/officeeu.css'),
	'utf8',
)

/**
 * The selectors that clip to the hexagon in one stylesheet.
 *
 * @param {string} file The stylesheet path.
 * @return {string[]} The normalised selectors.
 */
function hexSelectors(file) {
	const css = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
	const found = []
	for (const rule of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
		const body = rule[2]
		if (
			body.includes('clip-path')
			&& (body.includes('polygon(50% 0, 100% 25%') || HEX_VAR.test(body))
		) {
			let depth = 0
			let current = ''
			for (const ch of rule[1]) {
				if (ch === '(' || ch === '[') depth++
				if (ch === ')' || ch === ']') depth--
				if (ch === ',' && depth === 0) {
					found.push(current)
					current = ''
				} else {
					current += ch
				}
			}
			found.push(current)
		}
	}
	return found.map((s) =>
		s.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim(),
	)
}

const dir = path.join(ROOT, 'css/workplace-apps')
const hexRules = fs
	.readdirSync(dir)
	.filter((name) => name.endsWith('.css'))
	.flatMap((name) =>
		hexSelectors(path.join(dir, name)).map((sel) => ({ name, sel })),
	)
const flat = override
	.replace(/:not\(#x\)/g, '')
	.replace(/\s+/g, ' ')
	.replace(/\( /g, '(')
	.replace(/ \)/g, ')')

describe('Office EU item shape', () => {
	it('finds the hexagon rules it is meant to take back', () => {
		expect(hexRules.length).toBeGreaterThan(25)
	})

	hexRules.forEach(({ name, sel }) => {
		it(`takes back the hexagon of ${name}: ${sel.slice(0, 70)}`, () => {
			expect(flat).toContain(sel)
		})
	})

	it('keeps the Talk status element unmasked and shapes only its ::before', () => {
		const own = override.match(
			/\.app-spreed \.avatardiv__user-status:not\(#x\)\s*\{([^}]*)\}/,
		)
		expect(own).not.toBeNull()
		expect(own[1]).toContain('mask-image: none')
		expect(own[1]).not.toContain('var(--thematiq-item-shape-mask)')
		expect(flat).toContain('.app-spreed .avatardiv__user-status::before')
	})

	it('names the three shape tokens', () => {
		expect(override).toMatch(/--thematiq-item-shape:\s*label;/)
		expect(override).toMatch(/--thematiq-item-shape-radius:\s*12\.5%;/)
		expect(override).toMatch(/--thematiq-item-shape-mask:/)
	})

	it('keeps no polygon hexagon of its own', () => {
		expect(override).not.toContain('polygon(50% 0, 100% 25%')
	})

	it('draws the header user avatar as the label, not a circle', () => {
		const rule = override.match(/\.thematiq-user-chip__avatar\s*\{([^}]*)\}/)
		expect(rule).not.toBeNull()
		expect(rule[1]).toContain('var(--thematiq-item-shape-radius)')
		expect(rule[1]).toContain('var(--thematiq-item-shape-mask)')
	})

	it('draws the Mail sender avatars as the label', () => {
		expect(flat).toMatch(
			/\.app-mail :is\(\.envelope-list, #mail-message\) \.avatardiv/,
		)
	})

	it('starts the desktop sign-in at the top and lets the footer sit low', () => {
		expect(override).toMatch(
			/@media \(min-width: 760px\)\s*\{[^@]*?body#body-login \.wrapper\s*\{\s*padding-top: 88px/,
		)
		expect(override).toMatch(/body#body-login \.wrapper\s*\{\s*flex: 1 0 auto;/)
	})
})

describe('Office EU signature sign-in', () => {
	const stripe = fs.readFileSync(
		path.join(ROOT, 'css/brand-motion-stripe.css'),
		'utf8',
	)
	const assets = path.join(ROOT, 'img/brand-motion/officeeu')

	it('is the label kind, and the stripe fill yields to it', () => {
		expect(override).toMatch(/--brand-motion-kind:\s*label;/)
		expect(stripe).toMatch(
			/@container style\(--brand-motion-kind: label\)\s*\{[^}]*\{[^}]*animation:\s*none/,
		)
	})

	it('stamps the EU tag on the 16s cycle and stops it under reduced motion', () => {
		expect(override).toMatch(/animation:\s*thematiq-brand-motion-press 16s/)
		expect(override).toMatch(
			/prefers-reduced-motion: reduce\)\s*\{[\s\S]*?::after\s*\{\s*animation:\s*none/,
		)
		expect(override).toMatch(
			/background-image:\s*var\(--brand-motion-image-still\)/,
		)
	})

	it('does not clear the page with the watermark-off sheet', () => {
		const sets = JSON.parse(
			fs.readFileSync(path.join(ROOT, 'token-sets.json'), 'utf8'),
		)
		const set = sets.find((s) => s.id === 'officeeu')
		expect(set.layout.login_watermark).not.toBe(false)
		expect(override).toMatch(/--nldesign-login-watermark-image:\s*none;/)
	})

	const files = fs.readdirSync(assets).filter((f) => f.endsWith('.svg'))

	it('ships the light, dark, still and phone images', () => {
		expect(files.sort()).toEqual([
			'label-line-dark.svg',
			'label-line-phone-dark.svg',
			'label-line-phone-still-dark.svg',
			'label-line-phone-still.svg',
			'label-line-phone.svg',
			'label-line-still-dark.svg',
			'label-line-still.svg',
			'label-line.svg',
		])
	})

	files.forEach((file) => {
		const svg = fs.readFileSync(path.join(assets, file), 'utf8')
		it(`${file} has no script and no external reference`, () => {
			expect(svg).not.toMatch(/<script|href=|url\(\s*['"]?https?:/i)
		})
		it(`${file} ${file.includes('still') ? 'animates nothing' : 'animates only transform and opacity'}`, () => {
			if (file.includes('still')) {
				expect(svg).not.toMatch(/@keyframes|animation:/)
			} else {
				const frames = [
					...svg.matchAll(/@keyframes[^{]*\{((?:[^{}]|\{[^}]*\})*)\}/g),
				]
				expect(frames.length).toBe(5)
				frames.forEach((f) => {
					const props = [...f[1].matchAll(/([a-z-]+)\s*:/g)].map(
						(m) => m[1],
					)
					expect(
						props.filter((p) => !['transform', 'opacity'].includes(p)),
					).toEqual([])
				})
			}
		})
	})
})
