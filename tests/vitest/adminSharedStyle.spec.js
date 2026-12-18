/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Every card, card title, field and pill on the Theming page shares one style built from
 * Nextcloud's variables (#2549); a panel does not set its own.
 */
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const FILES = [
	'admin-page.css',
	'admin-panels.css',
	'admin.css',
	'admin-dialog.css',
	'admin-core-theming-cards.css',
	'admin-typography-cards.css',
	// Loads on the Theming page too while the light workplace layout is active.
	'workplace-layout.css',
]

const read = (file) =>
	fs
		.readFileSync(path.resolve(__dirname, '..', '..', 'css', file), 'utf8')
		.replace(/\/\*[\s\S]*?\*\//g, '')

/** Each rule of a stylesheet as { selector, body }, at-rules flattened. */
function rules(css) {
	const out = []
	const re = /([^{}]+)\{([^{}]*)\}/g
	let m
	while ((m = re.exec(css)) !== null) {
		out.push({ selector: m[1].replace(/\s+/g, ' ').trim(), body: m[2] })
	}
	return out
}

const SCOPE =
	':where(#nldesign-settings, #thematiq-core-cards, .thematiq-admin-dialog)'
const page = rules(read('admin-page.css'))
const all = FILES.flatMap((file) => rules(read(file)).map((r) => ({ ...r, file })))

describe('the shared style of the Theming page', () => {
	it("builds the card from Nextcloud's variables", () => {
		const root = page.find((r) => r.selector === ':root').body
		expect(root).toMatch(
			/--thematiq-card-padding-block:\s*calc\(5 \* var\(--default-grid-baseline, 4px\)\)/,
		)
		expect(root).toMatch(
			/--thematiq-card-padding-inline:\s*calc\(6 \* var\(--default-grid-baseline, 4px\)\)/,
		)
		expect(root).toMatch(
			/--thematiq-card-radius:\s*var\(--border-radius-container-large, 12px\)/,
		)
		expect(root).toMatch(
			/--thematiq-card-border:\s*1px solid var\(--color-border\)/,
		)
	})

	it('draws every kind of card with the shared padding, edge and corner', () => {
		const cards = [
			'#nldesign-settings .thematiq-card',
			'#nldesign-settings .thematiq-panel .thematiq-panel__card',
			'#thematiq-core-cards .thematiq-core-card',
			'#settings-admin-theming',
		]
		for (const selector of cards) {
			const body = all
				.filter((r) => r.selector === selector)
				.map((r) => r.body)
				.join('\n')
			expect(body, selector).toMatch(
				/padding:\s*var\(--thematiq-card-padding-block\) var\(--thematiq-card-padding-inline\)/,
			)
			expect(body, selector).toMatch(
				/border-radius:\s*var\(--thematiq-card-radius\)/,
			)
		}
	})

	it("gives a dropdown and a one-line field Nextcloud's height, line and corner, the set's select tokens first", () => {
		const field = page.find((r) =>
			r.selector.startsWith(SCOPE + ' :is( select,'),
		)
		expect(field.body).toMatch(/height:\s*var\(--default-clickable-area, 34px\)/)
		expect(field.body).toMatch(
			/border:\s*var\(--border-width-input, 1px\) solid var\(--color-border-maxcontrast\)/,
		)
		expect(field.body).not.toMatch(/!important/)
		const select = page.find((r) => r.selector === SCOPE + ' select')
		expect(select.body).toMatch(
			/var\(\s*--nldesign-component-form-select-border-color/,
		)
		expect(select.body).toMatch(
			/var\(\s*--nldesign-component-form-select-border-radius/,
		)
	})

	it('lets no rule give a dropdown a height of its own', () => {
		const own = all.filter(
			(r) =>
				/(^|[\s,>(])select([\s,:)\]]|$)|#nldesign-token-set-select\b/.test(
					r.selector,
				)
				&& !r.selector.startsWith(SCOPE)
				&& /(^|[;\s])(min-)?height:/.test(r.body),
		)
		expect(own.map((r) => `${r.file}: ${r.selector}`)).toEqual([])
	})

	it('draws the After card as the result modifier of the shared card', () => {
		const result = all.find((r) =>
			r.selector.endsWith('.thematiq-panel__card.thematiq-card--result'),
		)
		expect(result.body).toMatch(
			/box-shadow:\s*inset 4px 0 0 var\(--color-primary-element\)/,
		)
		expect(
			all.some(
				(r) =>
					r.selector.includes('thematiq-layout-panel__preview--after')
					&& /box-shadow/.test(r.body),
			),
		).toBe(false)
	})
})
