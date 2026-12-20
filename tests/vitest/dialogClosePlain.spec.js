/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The dialog close button as just the X (board conduction/Dialog, Components
 * block 15) is a shared rule in css/systems/nldesign/element-overrides.css
 * behind `--thematiq-dialog-close-plain: 1`, driven by colour tokens, so every
 * nldesign set can opt in. conduction-new is the first set that does.
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../' + file), 'utf8')
const root = postcss.parse(read('css/systems/nldesign/element-overrides.css'))

const flagged = []
root.walkAtRules('container', (at) => {
	if (/--thematiq-dialog-close-plain:\s*1/.test(at.params)) {
		flagged.push(at)
	}
})

const norm = (s) => s.replace(/\s+/g, ' ').trim()

const declsFor = (test) => {
	const out = {}
	for (const at of flagged) {
		at.walkRules((rule) => {
			if (rule.parent.type === 'atrule' && rule.parent.name === 'media') {
				return
			}
			if (!test(norm(rule.selector))) {
				return
			}
			rule.walkDecls((d) => {
				out[d.prop] = norm(d.value)
			})
		})
	}
	return out
}

const both = (suffix) => (s) =>
	s.includes(`.modal-container .modal-container__close${suffix},`)
	&& s.endsWith(`.cn-dialog-header .cn-dialog-header__close${suffix}`)

describe('dialog close button behind --thematiq-dialog-close-plain', () => {
	it('sits behind exactly one flag block', () => {
		expect(flagged).toHaveLength(1)
	})

	it('draws a plain 44px X, in NcModal and the CnDialog header', () => {
		const d = declsFor(
			(s) =>
				s
				=== ':root .modal-container .modal-container__close, :root .cn-dialog-header .cn-dialog-header__close',
		)
		expect(d['width']).toBe('44px')
		expect(d['height']).toBe('44px')
		expect(d['background']).toBe('transparent')
		expect(d['border']).toBe('0')
		expect(d['color']).toBe(
			'var(--thematiq-dialog-close-color, var(--color-main-text))',
		)
	})

	it('has no hex: no clip-path and no pseudo-element ring', () => {
		let rules = 0
		for (const at of flagged) {
			at.walkRules((rule) => {
				rules++
				expect(rule.selector).not.toMatch(/::(before|after)/)
				rule.walkDecls((decl) => {
					expect(decl.prop).not.toBe('clip-path')
				})
			})
		}
		expect(rules).toBeGreaterThan(0)
	})

	it('gives one ring, on :focus-visible only', () => {
		const ring = declsFor(both(':focus-visible'))
		expect(ring['outline']).toBe('2px solid currentcolor')
		expect(ring['box-shadow']).toBe('none')
		const plain = declsFor(both(':focus'))
		expect(plain['outline']).toBe('none')
		expect(plain['box-shadow']).toBe('none')
	})

	it('takes hover, active and disabled colours from tokens with Nextcloud defaults', () => {
		const hover = declsFor(both(':hover:not(:disabled)'))
		expect(hover['background']).toBe(
			'var(--thematiq-dialog-close-hover-background, var(--color-background-hover))',
		)
		const active = declsFor(both(':active:not(:disabled)'))
		expect(active['background']).toMatch(
			/^var\(--thematiq-dialog-close-active-background,/,
		)
		const disabled = declsFor(both(':disabled'))
		expect(disabled['color']).toMatch(
			/^var\(--thematiq-dialog-close-disabled-color,/,
		)
	})
})
