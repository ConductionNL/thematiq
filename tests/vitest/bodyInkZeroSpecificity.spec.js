/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The nldesign layer sets the body text colour on `body` alone, with zero
 * specificity and without `!important`, so a component's own colour (muted
 * text through `--color-text-maxcontrast`) outranks it and is drawn.
 *
 * @spec openspec/specs/body-ink-zero-specificity/spec.md
 */

import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const dir = path.resolve(__dirname, '../../css/systems/nldesign')

/** Every `color` declaration on a bare `body` selector across the layer. */
const bodyColours = []
for (const file of fs.readdirSync(dir).filter((name) => name.endsWith('.css'))) {
	postcss
		.parse(fs.readFileSync(path.join(dir, file), 'utf8'))
		.walkRules((rule) => {
			const bare = rule.selectors
				.map((s) => s.trim())
				.filter((s) => /^(:where\()?body\)?$/.test(s))
			if (bare.length === 0) return
			rule.walkDecls('color', (decl) =>
				bodyColours.push({ file, selector: bare[0], decl }),
			)
		})
}

describe('the body text colour', () => {
	it('is declared once on body', () => {
		expect(bodyColours).toHaveLength(1)
	})

	it('is wrapped in :where() so it has zero specificity', () => {
		expect(bodyColours[0].selector).toBe(':where(body)')
	})

	it('is not forced with !important', () => {
		expect(bodyColours.filter(({ decl }) => decl.important)).toEqual([])
	})

	it('reads the surface ink with the text colour as fallback', () => {
		expect(bodyColours[0].decl.value.replace(/\s+/g, ' ')).toBe(
			'var(--nldesign-color-on-surface, var(--nldesign-color-text))',
		)
	})

	it('leaves the muted text rules to win over the inherited colour', () => {
		const muted = []
		postcss
			.parse(fs.readFileSync(path.join(dir, 'element-overrides.css'), 'utf8'))
			.walkDecls('color', (decl) => {
				if (
					decl.value === 'var(--color-text-maxcontrast)'
					&& !decl.important
				)
					muted.push(decl)
			})
		expect(muted.length).toBeGreaterThan(0)
	})
})
