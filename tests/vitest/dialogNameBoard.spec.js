/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The dialog title in the board look (board conduction/Dialog) is a shared
 * rule in css/systems/nldesign/element-overrides.css behind
 * `--thematiq-dialog-name-board: 1`, for NcDialog's .dialog__name and an
 * NcModal header's h2 alike, driven by tokens, so every nldesign set can opt
 * in. conduction-new is the first set that does and keeps only its colour.
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../' + file), 'utf8')
const norm = (s) => s.replace(/\s+/g, ' ').trim()

const shared = postcss.parse(read('css/systems/nldesign/element-overrides.css'))
const conduction = postcss.parse(read('css/token-overrides/conduction-new.css'))

const flagged = []
shared.walkAtRules('container', (at) => {
	if (/--thematiq-dialog-name-board:\s*1/.test(at.params)) {
		flagged.push(at)
	}
})

const declsOf = (at) => {
	const out = {}
	at.walkRules((rule) => {
		expect(norm(rule.selector)).toBe(
			':root :is(.dialog__name, .modal-header h2)',
		)
		rule.walkDecls((d) => {
			out[d.prop] = norm(d.value)
		})
	})
	return out
}

describe('dialog title behind --thematiq-dialog-name-board', () => {
	it('sits behind exactly one flag block', () => {
		expect(flagged).toHaveLength(1)
	})

	it('drives padding, colour, weight, size, line height and tracking from tokens', () => {
		const d = declsOf(flagged[0])
		expect(d).toEqual({
			padding: 'var(--thematiq-dialog-name-padding, 0)',
			color: 'var(--thematiq-dialog-name-color, var(--color-main-text))',
			'font-weight': 'var(--thematiq-dialog-name-font-weight, 700)',
			'font-size': 'var(--thematiq-dialog-name-font-size, 21px)',
			'line-height':
				'var(--thematiq-dialog-name-line-height, var(--default-clickable-area))',
			'letter-spacing': 'var(--thematiq-dialog-name-letter-spacing, normal)',
		})
	})

	it('uses no !important', () => {
		flagged[0].walkDecls((d) => {
			expect(d.important).not.toBe(true)
		})
	})

	it('conduction-new sets the flag and its colour and no longer carries the rule', () => {
		const tokens = {}
		conduction.walkDecls(/^--thematiq-dialog-name-/, (d) => {
			tokens[d.prop] = norm(d.value)
		})
		expect(tokens['--thematiq-dialog-name-board']).toBe('1')
		expect(tokens['--thematiq-dialog-name-color']).toBe(
			'var(--conduction-color-text-strong)',
		)
		const selectors = []
		conduction.walkRules((rule) => selectors.push(norm(rule.selector)))
		expect(
			selectors.filter((s) => /dialog__name|modal-header h2/.test(s)),
		).toEqual([])
	})

	it('no other set opts in yet, so every other set keeps its look', () => {
		const dir = path.resolve(__dirname, '../../css/token-overrides')
		const others = fs
			.readdirSync(dir)
			.filter((f) => f.endsWith('.css') && f !== 'conduction-new.css')
			.filter((f) =>
				/--thematiq-dialog-name-board\s*:/.test(
					fs.readFileSync(path.join(dir, f), 'utf8'),
				),
			)
		expect(others).toEqual([])
	})
})
