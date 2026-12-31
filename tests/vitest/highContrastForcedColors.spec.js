/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Under `forced-colors: active` (Windows High Contrast Mode) the high-contrast
 * design system hands the colours to the operating system: inside the
 * forced-colors blocks it names only CSS system colours, keeps field borders
 * and the focus ring drawn, links underlined in LinkText, and nowhere opts
 * out with `forced-color-adjust: none`.
 *
 * @spec openspec/specs/high-contrast-token-set/spec.md
 * @spec openspec/specs/high-contrast-token-set/spec.md#scenario-forced-colors-mode-keeps-the-ui-operable
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const SHEETS = [
	'css/systems/high-contrast/theme.css',
	'css/systems/high-contrast/element-overrides.css',
]

const SYSTEM_COLOURS = new Set(
	[
		'AccentColor',
		'AccentColorText',
		'ActiveText',
		'ButtonBorder',
		'ButtonFace',
		'ButtonText',
		'Canvas',
		'CanvasText',
		'Field',
		'FieldText',
		'GrayText',
		'Highlight',
		'HighlightText',
		'LinkText',
		'Mark',
		'MarkText',
		'SelectedItem',
		'SelectedItemText',
		'VisitedText',
	].map((c) => c.toLowerCase()),
)

/** Every declaration inside the sheet's forced-colors blocks, with its selector. */
const forced = (file) => {
	const out = []
	postcss
		.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'))
		.walkAtRules('media', (media) => {
			if (/forced-colors:\s*active/.test(media.params)) {
				media.walkDecls((d) => {
					out.push({
						selector: d.parent.selector.replace(/\s+/g, ' '),
						prop: d.prop,
						value: d.value,
					})
				})
			}
		})
	return out
}

describe('the high-contrast system under forced colours', () => {
	it('keeps text, field borders and the focus ring visible in system colours, and never suppresses the OS colours', () => {
		const all = SHEETS.flatMap((file) => forced(file))
		expect(all.length).toBeGreaterThan(0)

		// Only system colours: nothing the operating system would override.
		for (const d of all) {
			if (/color|background|border|outline|fill|stroke/.test(d.prop)) {
				expect(d.value, `${d.selector} { ${d.prop} }`).not.toMatch(
					/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|var\(/i,
				)
			}
			if (
				/^(color|outline-color|border-color|background-color)$/.test(d.prop)
			) {
				expect(
					SYSTEM_COLOURS.has(
						d.value.replace(/\s*!important$/, '').toLowerCase(),
					),
					d.value,
				).toBe(true)
			}
			expect(d.value).not.toMatch(/\btransparent\b/)
		}

		const fields = forced(
			'css/systems/high-contrast/element-overrides.css',
		).filter((d) => d.prop === 'border' && /\binput\b/.test(d.selector))
		expect(fields.map((d) => d.value)).toContain('2px solid ButtonText')

		for (const file of SHEETS) {
			const ring = forced(file).filter(
				(d) =>
					d.prop === 'outline' && d.selector.includes('*:focus-visible'),
			)
			expect(
				ring.map((d) => d.value),
				file,
			).toContain('3px solid CanvasText')
		}

		const links = forced('css/systems/high-contrast/theme.css').filter(
			(d) => d.prop === 'color' && /(^|, )a:not/.test(d.selector),
		)
		expect(links.map((d) => d.value)).toContain('LinkText')

		for (const file of SHEETS) {
			const text = fs.readFileSync(path.join(ROOT, file), 'utf8')
			postcss.parse(text).walkDecls('forced-color-adjust', (d) => {
				expect(d.value, file).not.toMatch(/none/)
			})
		}
	})
})
