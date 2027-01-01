/**
 * Every code block on the Theming page shares one rule that follows the active
 * set's code-block tokens and otherwise Nextcloud's theme, never the inverse
 * of the page (#2588).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path) => readFileSync(resolve(__dirname, '../..', path), 'utf8')
const flat = (text) => text.replace(/\s+/g, ' ')

const ADMIN_CSS = [
	'admin.css',
	'admin-panels.css',
	'admin-dialog.css',
	'admin-page.css',
]
const panels = flat(read('css/admin-panels.css'))
const template = read('templates/settings/admin.php')

const rule = (() => {
	const start = panels.indexOf('#nldesign-settings .thematiq-code-block {')
	return start === -1 ? '' : panels.slice(start, panels.indexOf('}', start))
})()

describe('code blocks on the Theming page', () => {
	it('draws no block in the inverse of the page', () => {
		for (const file of ADMIN_CSS) {
			const css = flat(read('css/' + file).replace(/\/\*[\s\S]*?\*\//g, ''))
			for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
				if (!/\bcode\b|code-block/.test(selector)) {
					continue
				}
				expect(body, file + ' ' + selector).not.toMatch(
					/background(-color)?: var\(--color-main-text\)|color: var\(--color-main-background\)/,
				)
			}
			expect(css, file).not.toContain('.thematiq-environment-panel__box code')
		}
	})

	it('gives every code block outside a table cell the shared class', () => {
		const blocks = template
			.split('\n')
			.filter((line) => line.includes('<code') && !line.includes('<td>'))
		expect(blocks.length).toBeGreaterThanOrEqual(14)
		for (const line of blocks) {
			expect(line).toMatch(/<code class="thematiq-code-block[ "]/)
		}
		expect(template).not.toContain('thematiq-log-panel__code')
		expect(template).not.toContain('thematiq-environment-panel__code')
	})

	// @spec openspec/specs/admin-settings/spec.md#scenario-no-code-block-tokens-in-the-set
	// @spec openspec/specs/admin-settings/spec.md#scenario-the-sets-code-block-tokens-show-through
	it('reads the set tokens first and Nextcloud variables as fallback', () => {
		expect(rule).not.toBe('')
		expect(rule).toContain(
			'background-color: var( --utrecht-code-block-background-color, var(--nl-code-block-background-color, var(--color-background-dark)) )',
		)
		expect(rule).toContain(
			'color: var( --utrecht-code-block-color, var(--nl-code-block-color, var(--color-main-text)) )',
		)
		expect(rule).toContain(
			'border: var(--nldesign-component-code-block-border-width, 1px) solid var( --nldesign-component-code-block-border-color, var(--color-border-dark, var(--color-border)) )',
		)
		expect(rule).toContain('--utrecht-code-block-font-family')
		expect(rule).toContain('--utrecht-code-block-font-size')
		expect(rule).not.toContain('!important')
	})

	it('keeps the wrapping and the keyboard focus of a long command', () => {
		expect(rule).toContain('overflow-x: auto;')
		expect(rule).toContain('white-space: pre-wrap;')
		expect(panels).toContain(
			'#nldesign-settings .thematiq-code-block:focus-visible { outline: 2px solid var(--color-primary-element);',
		)
	})
})
