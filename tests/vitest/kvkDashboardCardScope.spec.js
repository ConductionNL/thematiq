/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The kvk Dashboard card look (board kvk/Dashboard): 18px card titles and a
 * 14px chevron in the action colour after a header link, on a launchpad page
 * that greets as its heading (a ground header, or launchpad's title widget in
 * greeting mode). A page whose title carries figures (the kvk/LpStart band)
 * gets neither and keeps the set's 20px titles and plain links. A widget
 * table writes its body cells in the set's default text colour.
 *
 * @spec openspec/specs/kvk-dashboard-card-scope/spec.md
 * @spec openspec/specs/kvk-dashboard-cards/spec.md
 * @spec openspec/specs/kvk-widget-table-cell-colour/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const flat = (selector) =>
	selector.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim()

const kvk = read('css/token-overrides/kvk.css')
const tokens = read('css/tokens/kvk.css')
const token = (name) => {
	const match = tokens.match(new RegExp(`${name}:\\s*([^;]+);`))
	return match ? match[1].trim() : undefined
}

const SCOPE =
	/^#launchpad-app:has\((.+?)\):not\(:has\(\.lp-title-widget__figures\)\) \.cn-widget-wrapper/

/** Every top-level rule with its flattened selector and declarations. */
const rules = () => {
	const out = []
	postcss.parse(kvk).walkRules((rule) => {
		if (rule.parent.type !== 'root') {
			return
		}
		const decls = {}
		rule.walkDecls((d) => {
			decls[d.prop] = d.important ? `${d.value} !important` : d.value
		})
		out.push({ selector: flat(rule.selector), decls })
	})
	return out
}

const isChevron = (r) =>
	r.selector.includes('.cn-widget-wrapper__header-link')
	&& r.selector.endsWith('::after')
	&& r.decls.mask !== undefined

describe('kvk dashboard card scope', () => {
	it('closes a header link on a 14px chevron in the action colour, beside 18px titles, on a page that greets as its heading', () => {
		const chevrons = rules().filter(isChevron)
		expect(chevrons).toHaveLength(1)
		const [chevron] = chevrons
		const scope = chevron.selector.match(SCOPE)
		expect(scope).not.toBeNull()
		expect(scope[1]).toContain('.cn-header-widget--ground')
		expect(scope[1]).toContain('.lp-title-widget--greeting-heading')
		// A footer link is not in the header.
		expect(chevron.selector).toContain(
			':not(.cn-widget-wrapper__header-link--footer)',
		)
		expect(chevron.decls.content).toBe("''")
		expect(chevron.decls.width).toBe('14px')
		expect(chevron.decls.height).toBe('14px')
		expect(chevron.decls['background-color']).toBe(
			'var(--kvk-basis-color-action-1-color-default)',
		)
		expect(token('--kvk-basis-color-action-1-color-default')).toBe('#aa418c')

		const title = rules().find(
			(r) =>
				SCOPE.test(r.selector)
				&& r.selector.endsWith('.cn-widget-wrapper')
				&& r.decls['--cn-widget-title-size'],
		)
		expect(title.decls['--cn-widget-title-size']).toBe('18px')
	})

	it('keeps 20px titles and plain header links on a page whose title carries figures', () => {
		// The set's title size falls back to 20px when no scope sets it.
		// The size is a token of the shared widget title rule now.
		expect(
			fs.readFileSync(
				path.resolve(__dirname, '../../css/token-overrides/kvk.css'),
				'utf8',
			),
		).toMatch(
			/--thematiq-widget-title-size:\s*var\(--cn-widget-title-size, 20px\);/,
		)
		// Every rule that sets 18px or draws the chevron needs a greeting
		// heading AND no figures, so the band page matches none of them.
		const scoped = rules().filter(
			(r) => r.decls['--cn-widget-title-size'] === '18px' || isChevron(r),
		)
		expect(scoped.length).toBeGreaterThanOrEqual(2)
		for (const r of scoped) {
			expect(r.selector).toMatch(SCOPE)
		}
	})
})

describe('kvk widget table cell colour', () => {
	it('writes the body cells of a widget table in the default text colour, rgb(52, 52, 52)', () => {
		const cell = rules().find(
			(r) =>
				r.selector
				=== '#app-content-vue .cn-widget-wrapper .cn-data-table td',
		)
		expect(cell.decls.color).toBe('var(--kvk-basis-color-default-color-default)')
		const hex = token('--kvk-basis-color-default-color-default')
		expect(hex).toBe('#343434')
		const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
		expect(`rgb(${rgb.join(', ')})`).toBe('rgb(52, 52, 52)')
	})
})
