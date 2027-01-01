// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>

/**
 * kvk and rijkshuisstijl each styled a widget card's title in their own
 * token-overrides file with the same selector. The weight, size, line height
 * and colour are one shared rule now, behind `--thematiq-widget-title-text: 1`
 * in css/component-scopes.css; kvk keeps only its font. A set without the flag
 * gets nothing from it.
 */
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(__dirname, '..', '..')
const overrides = join(root, 'css', 'token-overrides')
const read = (file) => readFileSync(join(overrides, file), 'utf8')
const sets = readdirSync(overrides).filter((file) => file.endsWith('.css'))
const scopes = readFileSync(join(root, 'css', 'component-scopes.css'), 'utf8')

describe('the widget card title is shared', () => {
	it('only kvk and rijkshuisstijl turn the flag on', () => {
		const on = sets.filter((file) =>
			/--thematiq-widget-title-text:\s*1;/.test(read(file)),
		)
		expect(on).toEqual(['kvk.css', 'rijkshuisstijl.css'])
	})

	it('the shared layer falls back to the library size token and 20px', () => {
		expect(scopes).toMatch(/@container style\(--thematiq-widget-title-text: 1\)/)
		expect(scopes).toMatch(/var\(--cn-widget-title-size, 20px\)/)
		expect(scopes).toMatch(/--thematiq-widget-title-line-height,\s*1\.2/)
	})

	it('rijkshuisstijl gives 24px on a 1.25 line in the primary colour', () => {
		const css = read('rijkshuisstijl.css')
		expect(css).toMatch(/--thematiq-widget-title-size:\s*24px;/)
		expect(css).toMatch(/--thematiq-widget-title-line-height:\s*1\.25;/)
		expect(css).toMatch(
			/--thematiq-widget-title-color:\s*var\(--nldesign-color-primary\);/,
		)
	})

	it('kvk keeps only its font under its own selector', () => {
		const css = read('kvk.css')
		expect(css).toMatch(
			/\.cn-widget-wrapper__title \{\s*font-family: var\(--kvk-basis-heading-font-family\) !important;\s*\}/,
		)
		expect(css).not.toMatch(/--thematiq-widget-title-size:/)
	})
})
