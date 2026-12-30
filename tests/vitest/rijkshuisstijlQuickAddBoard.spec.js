/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * rijkshuisstijl's written create button ("Nieuwe nota") is drawn by the
 * shared written create button in css/systems/nldesign/element-overrides.css
 * (`--thematiq-quick-add-board` and `--thematiq-quick-add-labelled-board`).
 * The set gives only token values and keeps the two rules the shared button
 * does not cover: the label ink and the 420px cap (thematiq#3742).
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../' + file), 'utf8')
const norm = (s) => s.replace(/\s+/g, ' ').trim()

const sheet = postcss.parse(read('css/token-overrides/rijkshuisstijl.css'))

const htmlTokens = {}
sheet.walkRules((rule) => {
	if (rule.selector === 'html') {
		rule.walkDecls((d) => {
			htmlTokens[d.prop] = norm(d.value)
		})
	}
})

const buttonRules = []
sheet.walkRules((rule) => {
	if (/\.thematiq-quick-add__button/.test(rule.selector)) {
		buttonRules.push(rule)
	}
})

describe('rijkshuisstijl written create button on the shared board', () => {
	it('turns on both shared boards and keeps the word on a phone', () => {
		expect(htmlTokens['--thematiq-quick-add-board']).toBe('1')
		expect(htmlTokens['--thematiq-quick-add-labelled-board']).toBe('1')
		expect(htmlTokens['--thematiq-quick-add-labelled-phone-word']).toBe('1')
	})

	it('gives its look as token values', () => {
		expect(htmlTokens).toMatchObject({
			'--thematiq-quick-add-size': '44px',
			'--thematiq-quick-add-radius': '0',
			'--thematiq-quick-add-fill': 'var(--nldesign-color-primary)',
			'--thematiq-quick-add-ink': 'var(--nldesign-color-primary-text)',
			'--thematiq-quick-add-hover-fill': 'var(--nldesign-color-primary-hover)',
			'--thematiq-quick-add-hover-filter': 'none',
			'--thematiq-quick-add-labelled-end-space': '4px',
			'--thematiq-quick-add-labelled-padding': '6px 12px 6px 10px',
			'--thematiq-quick-add-labelled-border': '1px solid transparent',
			'--thematiq-quick-add-labelled-font-size': '16px',
			'--thematiq-quick-add-labelled-font-weight': '700',
			'--thematiq-quick-add-labelled-icon-size': '22px',
			'--thematiq-quick-add-labelled-icon-stroke': '1.75',
		})
	})

	it('no longer copies what the shared button draws', () => {
		const props = new Set()
		buttonRules.forEach((rule) => rule.walkDecls((d) => props.add(d.prop)))
		for (const prop of [
			'gap',
			'height',
			'min-height',
			'padding',
			'border',
			'border-radius',
			'background',
			'font-size',
			'font-weight',
			'white-space',
		]) {
			expect(props.has(prop), prop).toBe(false)
		}
		// The 420px cap is the shared rule behind --thematiq-quick-add-written-ink
		// (tests/vitest/quickAddWrittenInk.spec.js); the button's own ink stays here.
		expect(props.has('max-width')).toBe(false)
		expect(props.has('color')).toBe(true)
	})
})
