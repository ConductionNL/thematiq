/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The page watermark stays visible on a dashboard with a look ground: the kvk set draws
 * the mark on the look container, over its ground and under its cards, and only while the
 * page watermark sheet is loaded.
 *
 * @spec openspec/changes/page-watermark-over-look-ground/specs/workplace-layout/spec.md
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const read = (file) => strip(fs.readFileSync(path.join(ROOT, file), 'utf8'))
const kvk = read('css/token-overrides/kvk.css')
const sheet = read('css/page-watermark.css')
const body = (css, selector) => {
	const at = css.indexOf(selector + ' {')
	expect(at, selector).toBeGreaterThan(-1)
	return css.slice(at, css.indexOf('}', at))
}
const LOOK =
	"#launchpad-app .launchpad-container[style*='--launchpad-look-background']"

describe('the page watermark over a look ground', () => {
	it('is switched on by the page watermark sheet only', () => {
		expect(body(sheet, ':where(body:not(#body-login))')).toMatch(
			/--thematiq-page-watermark-display: flex;/,
		)
		for (const file of fs
			.readdirSync(path.join(ROOT, 'css'))
			.filter((f) => f.endsWith('.css') && f !== 'page-watermark.css')) {
			expect(read('css/' + file), file).not.toMatch(
				/--thematiq-page-watermark-display:/,
			)
		}
	})

	it('draws the mark after the ground, under the cards, as the panel does', () => {
		expect(kvk.indexOf(LOOK + '::before {')).toBeLessThan(
			kvk.indexOf(LOOK + '::after {'),
		)
		const mark = body(kvk, LOOK + '::after')
		expect(mark).toMatch(/position: fixed;/)
		expect(mark).toMatch(/z-index: -1;/)
		expect(mark).toMatch(
			/display: var\(--thematiq-page-watermark-display, none\);/,
		)
		expect(mark).toMatch(
			/background-image: var\(--thematiq-page-watermark-image, none\);/,
		)
		expect(mark).toMatch(
			/opacity: var\(--thematiq-page-watermark-opacity, 0\.06\);/,
		)
		expect(mark).toMatch(/pointer-events: none;/)
	})

	it('sits at the window\'s bottom right, past its edges, so the window crops it', () => {
		const mark = body(kvk, LOOK + '::after')
		expect(mark).toMatch(/position: fixed;/)
		const end = mark.match(/inset-inline-end: var\(--thematiq-page-watermark-inset-x, (-?\d+)px\);/)
		const bottom = mark.match(/bottom: var\(--thematiq-page-watermark-inset-y, (-?\d+)px\);/)
		expect(end, 'inset-inline-end').not.toBeNull()
		expect(bottom, 'bottom').not.toBeNull()
		expect(Number(end[1])).toBeLessThan(0)
		expect(Number(bottom[1])).toBeLessThan(0)
	})

	it('hides the mark on paper', () => {
		expect(kvk).toMatch(
			/@media print \{\s*#launchpad-app \.launchpad-container\[style\*='--launchpad-look-background'\]::after \{\s*display: none;/,
		)
	})

	// @spec openspec/specs/workplace-layout/spec.md#scenario-another-set-page-watermark-is-not-hidden-by-a-ground-inside
	it('is read by the kvk sheet only, so another set such as zuiddrecht draws nothing new', () => {
		const readers = []
		const walk = (dir) => {
			for (const entry of fs.readdirSync(path.join(ROOT, dir), {
				withFileTypes: true,
			})) {
				const rel = dir + '/' + entry.name
				if (entry.isDirectory()) {
					walk(rel)
				} else if (
					entry.name.endsWith('.css')
					&& /var\(--thematiq-page-watermark-display/.test(read(rel))
				) {
					readers.push(rel)
				}
			}
		}
		walk('css')
		expect(readers).toEqual(['css/token-overrides/kvk.css'])
		expect(
			fs.existsSync(path.join(ROOT, 'css/token-overrides/zuiddrecht.css')),
		).toBe(true)
	})
})
