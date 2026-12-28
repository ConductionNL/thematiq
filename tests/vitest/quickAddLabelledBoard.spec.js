/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The written create button ("Nieuw") in the board look (board
 * conduction/DqHeader) is a shared rule in
 * css/systems/nldesign/element-overrides.css behind
 * `--thematiq-quick-add-labelled-board: 1`, driven by tokens whose defaults
 * are the board's, so every nldesign set can opt in. conduction-new is the
 * first set that does and keeps only the flag.
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../' + file), 'utf8')
const norm = (s) =>
	s.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim()

const shared = postcss.parse(read('css/systems/nldesign/element-overrides.css'))
const conduction = postcss.parse(read('css/token-overrides/conduction-new.css'))

const flagged = []
shared.walkAtRules('container', (at) => {
	if (/--thematiq-quick-add-labelled-board:\s*1/.test(at.params)) {
		flagged.push(at)
	}
})

const rulesOf = (at, inMedia) => {
	const out = {}
	at.walkRules((rule) => {
		const media = rule.parent.type === 'atrule' && rule.parent.name === 'media'
		if (media !== inMedia) {
			return
		}
		const decls = {}
		rule.walkDecls((d) => {
			decls[d.prop] = norm(d.important ? `${d.value} !important` : d.value)
		})
		out[norm(rule.selector)] = decls
	})
	return out
}

const ROOT = ':root body:not(#body-login) #header:not(#x)'
const WRAP = `${ROOT} .thematiq-quick-add--labelled`
const BUTTON = `${WRAP} .thematiq-quick-add__button`
const LABEL = `${ROOT} .thematiq-quick-add__label`

describe('written create button behind --thematiq-quick-add-labelled-board', () => {
	it('sits behind exactly one flag block', () => {
		expect(flagged).toHaveLength(1)
	})

	it('drives gap, padding, edge, type, plus and end space from tokens', () => {
		expect(rulesOf(flagged[0], false)).toEqual({
			[WRAP]: {
				'margin-inline-end':
					'var(--thematiq-quick-add-labelled-end-space, 8px)',
			},
			[BUTTON]: {
				gap: 'var(--thematiq-quick-add-labelled-gap, 8px)',
				width: 'auto',
				padding: 'var(--thematiq-quick-add-labelled-padding, 0 16px 0 12px)',
				border: 'var(--thematiq-quick-add-labelled-border, 1px solid var(--thematiq-quick-add-fill, var(--color-primary-element)))',
				'font-size': 'var(--thematiq-quick-add-labelled-font-size, 15px)',
				'font-weight': 'var(--thematiq-quick-add-labelled-font-weight, 600)',
				'white-space': 'nowrap',
			},
			[`${BUTTON} > svg`]: {
				width: 'var(--thematiq-quick-add-labelled-icon-size, 18px)',
				height: 'var(--thematiq-quick-add-labelled-icon-size, 18px)',
				'stroke-width': 'var(--thematiq-quick-add-labelled-icon-stroke, 2)',
			},
			[LABEL]: {
				color: 'var(--thematiq-quick-add-ink, var(--color-primary-element-text)) !important',
			},
		})
	})

	it('folds to a square with a screen-reader label on a phone', () => {
		const phone = rulesOf(flagged[0], true)
		expect(phone[BUTTON]).toEqual({
			width: 'var(--thematiq-quick-add-size, 40px)',
			padding: '0',
		})
		expect(phone[LABEL]).toMatchObject({
			position: 'absolute',
			width: '1px',
			height: '1px',
			overflow: 'hidden',
			'clip-path': 'inset(50%)',
		})
	})

	it('leaves conduction-new with the flag only', () => {
		const tokens = {}
		let ownRules = 0
		conduction.walkRules((rule) => {
			if (norm(rule.selector) === ':root') {
				rule.walkDecls((d) => {
					tokens[d.prop] = norm(d.value)
				})
			} else if (
				/thematiq-quick-add(--labelled|__label)/.test(rule.selector)
			) {
				ownRules++
			}
		})
		expect(tokens['--thematiq-quick-add-labelled']).toBe('1')
		expect(tokens['--thematiq-quick-add-labelled-board']).toBe('1')
		expect(ownRules).toBe(0)
	})
})
