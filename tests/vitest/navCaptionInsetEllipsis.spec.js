/**
 * SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A navigation group caption's inline inset and its ellipsis are shared rules
 * behind tokens (1 Jan 2027, upstreamed from frankendesk and zuiddrecht).
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const SHEETS = [
	'css/component-scopes.css',
	'scripts/mapping/component-scopes-tail.css',
]
const CAPTION = '.app-navigation-caption__name'

const block = (css, flag) => {
	const start = css.indexOf(`@container style(${flag})`)
	if (start === -1) return ''
	return css.slice(start, css.indexOf('\n}\n', start))
}

describe('caption inset and ellipsis in the shared layer', () => {
	for (const sheet of SHEETS) {
		it(`${sheet} pads the caption from the inset token behind its flag`, () => {
			const rule = block(read(sheet), '--thematiq-nav-caption-inset-fixed: 1')
			expect(rule).toContain(CAPTION)
			expect(rule).toContain(
				'padding-inline: var(--thematiq-nav-caption-inset-start, 0) 0 !important;',
			)
		})

		it(`${sheet} cuts a long caption with an ellipsis behind its flag`, () => {
			const rule = block(read(sheet), '--thematiq-nav-caption-ellipsis: 1')
			expect(rule).toContain(CAPTION)
			expect(rule).toContain('overflow: hidden;')
			expect(rule).toContain('text-overflow: ellipsis;')
			expect(rule).toContain('white-space: nowrap;')
		})
	}

	it('frankendesk names the inset as a token and no longer declares the rule', () => {
		const css = read('css/token-overrides/frankendesk.css')
		expect(css).toContain('--thematiq-nav-caption-inset-fixed: 1;')
		expect(css).toContain('--thematiq-nav-caption-inset-start: 10px;')
		expect(css).not.toContain(CAPTION)
	})

	it('zuiddrecht turns the ellipsis on and no longer declares the rule', () => {
		const css = read('css/token-overrides/zuiddrecht.css')
		expect(css).toContain('--thematiq-nav-caption-ellipsis: 1;')
		expect(css).not.toContain(`${CAPTION} {`)
	})

	it('a set without the flags keeps the caption untouched', () => {
		for (const set of ['baarn', 'kvk', 'rijkshuisstijl']) {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).not.toContain('--thematiq-nav-caption-inset-fixed')
			expect(css).not.toContain('--thematiq-nav-caption-ellipsis')
		}
	})
})
