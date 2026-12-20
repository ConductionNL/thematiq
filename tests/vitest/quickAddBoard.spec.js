/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The bar's create button as one filled block (board conduction/DqHeader) is a
 * shared rule in css/systems/nldesign/element-overrides.css behind
 * `--thematiq-quick-add-board: 1`, driven by tokens, so every nldesign set can
 * opt in. conduction-new is the first set that does and keeps only its tokens.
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
	if (/--thematiq-quick-add-board:\s*1/.test(at.params)) {
		flagged.push(at)
	}
})

const rulesOf = (at) => {
	const out = {}
	at.walkRules((rule) => {
		const decls = {}
		rule.walkDecls((d) => {
			decls[d.prop] = norm(d.important ? `${d.value} !important` : d.value)
		})
		out[norm(rule.selector)] = decls
	})
	return out
}

const BUTTON =
	':root body:not(#body-login) #header:not(#x) .thematiq-quick-add__button'

describe('create button behind --thematiq-quick-add-board', () => {
	it('sits behind exactly one flag block', () => {
		expect(flagged).toHaveLength(1)
	})

	it('drives size, corner, fill and ink from tokens, and hover, press and open', () => {
		expect(rulesOf(flagged[0])).toEqual({
			[BUTTON]: {
				width: 'var(--thematiq-quick-add-size, 40px)',
				height: 'var(--thematiq-quick-add-size, 40px)',
				'min-height': 'var(--thematiq-quick-add-size, 40px)',
				'border-radius':
					'var(--thematiq-quick-add-radius, var(--thematiq-icon-radius, 22px))',
				background:
					'var(--thematiq-quick-add-fill, var(--color-primary-element))',
				color: 'var(--thematiq-quick-add-ink, var(--color-primary-element-text)) !important',
			},
			[`${BUTTON}:is(:hover, :active, [aria-expanded='true'])`]: {
				background:
					'var(--thematiq-quick-add-hover-fill, var(--thematiq-quick-add-fill, var(--color-primary-element)))',
				filter: 'var(--thematiq-quick-add-hover-filter, brightness(0.92))',
			},
		})
	})

	it('leaves conduction-new with the tokens only: orange, its ink, 40px, a 6px corner', () => {
		const tokens = {}
		let ownRules = 0
		conduction.walkRules((rule) => {
			if (norm(rule.selector) === ':root') {
				rule.walkDecls((d) => {
					tokens[d.prop] = norm(d.value)
				})
			} else if (
				rule.selector.includes('.thematiq-quick-add__button')
				&& !rule.selector.includes('--labelled')
			) {
				ownRules++
			}
		})
		expect(tokens['--thematiq-quick-add-board']).toBe('1')
		expect(tokens['--thematiq-quick-add-size']).toBe('40px')
		expect(tokens['--thematiq-quick-add-radius']).toBe('6px')
		expect(tokens['--thematiq-quick-add-fill']).toBe(
			'var(--conduction-new-bar-create)',
		)
		expect(tokens['--thematiq-quick-add-ink']).toBe(
			'var(--conduction-new-bar-create-ink)',
		)
		expect(ownRules).toBe(0)
	})
})
