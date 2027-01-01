// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>

/**
 * kvk and rijkshuisstijl each styled a widget card's title in their own
 * token-overrides file. That is one shared rule now, behind
 * `--thematiq-widget-title-text: 1` in css/component-scopes.css, with the
 * colour, size, weight and line height as tokens. A set without the flag gets
 * nothing from it.
 */
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(__dirname, '..', '..')
const overrides = join(root, 'css', 'token-overrides')
const read = (file) => readFileSync(join(overrides, file), 'utf8')
const sets = readdirSync(overrides).filter((file) => file.endsWith('.css'))
const scopes = readFileSync(join(root, 'css', 'component-scopes.css'), 'utf8')
const tail = readFileSync(
	join(root, 'scripts', 'mapping', 'component-scopes-tail.css'),
	'utf8',
)

describe('the widget title is shared', () => {
	it('only kvk and rijkshuisstijl turn the flag on', () => {
		const on = sets.filter((file) =>
			/--thematiq-widget-title-text:\s*1;/.test(read(file)),
		)
		expect(on).toEqual(['kvk.css', 'rijkshuisstijl.css'])
	})

	it('the shared layer reads each token with a default for an unset one', () => {
		expect(scopes).toMatch(/@container style\(--thematiq-widget-title-text: 1\)/)
		expect(scopes).toMatch(/--thematiq-widget-title-size,\s*16px/)
		expect(scopes).toMatch(/--thematiq-widget-title-weight,\s*600/)
		expect(scopes).toMatch(/--thematiq-widget-title-line-height,\s*1\.25/)
	})

	it('the mapping tail carries the same rule', () => {
		expect(tail).toContain('--thematiq-widget-title-text: 1')
	})

	it('rijkshuisstijl keeps no title rule of its own', () => {
		expect(read('rijkshuisstijl.css')).not.toMatch(
			/\.cn-widget-wrapper \.cn-widget-wrapper__title\s*\{/,
		)
	})

	it('kvk keeps only its heading font on the title', () => {
		const rule = read('kvk.css').match(
			/#app-content-vue \.cn-widget-wrapper \.cn-widget-wrapper__title\s*\{([^}]*)\}/,
		)
		expect(rule[1].trim()).toBe(
			'font-family: var(--kvk-basis-heading-font-family) !important;',
		)
	})

	it('each set gives its own size and weight', () => {
		expect(read('rijkshuisstijl.css')).toMatch(
			/--thematiq-widget-title-size:\s*24px;/,
		)
		expect(read('kvk.css')).toMatch(/--thematiq-widget-title-weight:\s*700;/)
	})
})
