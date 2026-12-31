/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A stacked app menu tile centres its name over the purpose line through the
 * shared tile tokens in css/app-menu.css, not with a copy of the rule per set
 * (thematiq#3742). frankendesk, kvk and rijkshuisstijl draw the stacked tile.
 *
 * @spec openspec/specs/kvk-token-set/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')
const read = (file) => strip(fs.readFileSync(path.join(ROOT, file), 'utf8'))
const shared = read('css/app-menu.css')

const rules = (sheet) =>
	[...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, raw, body]) => ({
		selectors: raw
			.trim()
			.split(/,\s*(?![^()]*\))/)
			.map((s) => s.replace(/\s+/g, ' ').trim()),
		decls: Object.fromEntries(
			body
				.split(';')
				.map((d) => d.trim())
				.filter((d) => d.includes(':'))
				.map((d) => {
					const at = d.indexOf(':')
					return [d.slice(0, at).trim(), d.slice(at + 1).trim()]
				}),
		),
	}))

const sharedRule = (pick) => rules(shared).find((r) => r.selectors.some(pick))

describe('the shared app menu tile text', () => {
	it('places the name with the tile text tokens, the row tile by default', () => {
		const name = sharedRule(
			(s) =>
				s.endsWith('> a.app-item > .app-item__label')
				&& !s.includes(':has('),
		)
		expect(name.decls['text-align']).toBe(
			'var(--thematiq-app-menu-tile-text-align, start)',
		)
		const nameOverLine = sharedRule((s) =>
			s.endsWith(
				'> a.app-item:has(.thematiq-app-menu__description) > .app-item__label',
			),
		)
		expect(nameOverLine.decls['align-self']).toBe(
			'var(--thematiq-app-menu-tile-text-self, end)',
		)
	})

	it('places the purpose line with the same tokens, the row tile by default', () => {
		const line = sharedRule(
			(s) =>
				s
				=== 'body:not(#body-login) .app-menu__popover-base .thematiq-app-menu__description',
		)
		expect(line.decls['align-self']).toBe(
			'var(--thematiq-app-menu-tile-text-self, start)',
		)
		expect(line.decls['text-align']).toBe(
			'var(--thematiq-app-menu-tile-text-align, start)',
		)
	})
})

describe.each(['frankendesk', 'kvk', 'rijkshuisstijl'])(
	'the %s stacked tile',
	(set) => {
		const own = rules(read(`css/token-overrides/${set}.css`))

		it('centres its name and purpose line with the tile tokens', () => {
			const tile = own.find(
				(r) => r.decls['--thematiq-app-menu-tile-direction'] === 'column',
			)
			expect(tile).toBeDefined()
			expect(tile.decls['--thematiq-app-menu-tile-align']).toBe('center')
			expect(tile.decls['--thematiq-app-menu-tile-text-align']).toBe('center')
			expect(tile.decls['--thematiq-app-menu-tile-text-self']).toBe('center')
		})

		it('keeps no copy of the shared alignment rules', () => {
			const copies = own.filter(
				(r) =>
					r.selectors.some(
						(s) =>
							s.includes('.app-item__label')
							|| s.includes('.thematiq-app-menu__description'),
					)
					&& ('align-self' in r.decls || 'text-align' in r.decls),
			)
			expect(copies).toEqual([])
		})
	},
)
