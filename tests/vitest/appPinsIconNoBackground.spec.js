/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A top-bar pin's icon is drawn on the icon span's ::before (css/app-menu.css: a mask
 * filled with currentcolor), so a set may only colour the span. A background on the
 * span itself paints a solid block over the glyph: Office EU showed four white
 * squares in front of its pins (thematiq#3565, measured 18 Dec 2026).
 *
 * @spec openspec/specs/officeeu-token-set/spec.md
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const DIR = path.join(ROOT, 'css/token-overrides')
const sheets = fs.readdirSync(DIR).filter((name) => name.endsWith('.css'))

const offenders = (name) => {
	const css = fs
		.readFileSync(path.join(DIR, name), 'utf8')
		.replace(/\/\*[\s\S]*?\*\//g, '')
	return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
		.filter(([, sel]) =>
			sel
				.split(',')
				.some((part) => /\.thematiq-app-pins__icon\s*$/.test(part.trim())),
		)
		.filter(([, , body]) => /(^|[;\s])background(-color|-image)?\s*:/.test(body))
		.map(([, sel]) => sel.replace(/\s+/g, ' ').trim())
}

describe('top-bar pin icons', () => {
	it.each(sheets)('%s sets no background on the pin icon span', (name) => {
		expect(offenders(name)).toEqual([])
	})
})
