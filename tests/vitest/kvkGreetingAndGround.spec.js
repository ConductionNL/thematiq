/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The kvk set's greeting and page ground on a launchpad start page: the
 * greeting band with figures (kvk/LpStart), the greeting as the page's
 * heading on the ground (kvk/Dashboard) and a look's ground carried to the
 * window's sides. Each colour is read through the set's own token file, so a
 * token that drifts fails here too. No other set reads any of it.
 *
 * @spec openspec/specs/kvk-greeting-band/spec.md
 * @spec openspec/specs/kvk-ground-greeting/spec.md
 * @spec openspec/specs/kvk-look-ground-full-width/spec.md
 * @spec openspec/specs/kvk-band-title/spec.md
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (file) =>
	fs.readFileSync(path.resolve(__dirname, '../../', file), 'utf8')

const flat = (selector) =>
	selector.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim()

const declsFor = (css, test) => {
	const out = {}
	postcss.parse(css).walkRules((rule) => {
		if (rule.parent && rule.parent.type === 'atrule') {
			return
		}
		if (test(flat(rule.selector))) {
			rule.walkDecls((d) => {
				out[d.prop] = d.important ? `${d.value} !important` : d.value
			})
		}
	})
	return out
}

const tokens = read('css/tokens/kvk.css')
const token = (name) => {
	const match = tokens.match(new RegExp(`${name}:\\s*([^;]+);`))
	return match ? match[1].trim() : undefined
}

const kvk = read('css/token-overrides/kvk.css')
const otherSets = fs
	.readdirSync(path.resolve(__dirname, '../../css/token-overrides'))
	.filter((file) => file.endsWith('.css') && file !== 'kvk.css')

const BAND_CONTENT = (s) =>
	s.includes(
		'.grid-stack-item:has(.cn-header-widget--with-figures, .lp-title-widget__figures) > .grid-stack-item-content',
	)

describe('kvk greeting band', () => {
	it('paints the band from window side to window side in the subtle accent, closed by a 1px subtle border line, with a 15px heading-coloured date', () => {
		const item = declsFor(
			kvk,
			(s) =>
				s.endsWith(
					'.grid-stack-item:has( .cn-header-widget--with-figures, .lp-title-widget__figures )',
				)
				|| s.endsWith(
					'.grid-stack-item:has(.cn-header-widget--with-figures, .lp-title-widget__figures)',
				),
		)
		// The bleed is the distance from the centred column to the window's edge.
		expect(item['--kvk-band-bleed']).toBe('calc(50vw - 50%)')

		const band = declsFor(kvk, BAND_CONTENT)
		expect(band.inset).toMatch(
			/^calc\(-1 \* var\(--kvk-band-rise\)\) calc\(-1 \* var\(--kvk-band-bleed\)\)/,
		)
		expect(band.background).toBe(
			'var(--kvk-basis-color-accent-1-bg-subtle) !important',
		)
		expect(token('--kvk-basis-color-accent-1-bg-subtle')).toBe('#e6f2f5')
		expect(band.border).toBe('0 !important')
		expect(band['border-bottom']).toBe(
			'1px solid var(--kvk-basis-color-default-border-subtle) !important',
		)
		expect(token('--kvk-basis-color-default-border-subtle')).toBe('#d9d9d9')
		expect(band['box-shadow']).toBe('none !important')

		// The window clips the overhang, so no sideways scroll appears.
		expect(
			declsFor(
				kvk,
				(s) =>
					s
					=== '#app-content-vue:has(.lp-title-widget__figures, .cn-header-widget--with-figures)',
			)['overflow-x'],
		).toBe('clip')

		const date = declsFor(kvk, (s) =>
			s.endsWith('.cn-header-widget--with-figures .cn-header-widget__date'),
		)
		expect(date['font-size']).toBe('15px !important')
		expect(date.color).toBe('var(--kvk-basis-heading-color) !important')
	})

	it('leaves the zuiddrecht start page its greeting card: no band, and no other set reads the kvk band', () => {
		const zuiddrecht = read('css/token-overrides/zuiddrecht.css')
		expect(zuiddrecht).not.toMatch(/with-figures|lp-title-widget__figures/)
		for (const file of otherSets) {
			expect(read(`css/token-overrides/${file}`)).not.toContain('--kvk-band-')
		}
	})

	it("dates launchpad's title with figures in the heading colour at 15px, and keeps its page out of the 18px dashboard titles", () => {
		// The date line is the shared greeting band rule (--thematiq-title-band-text),
		// fed by kvk's tokens.
		expect(kvk).toMatch(/--thematiq-title-band-text:\s*1;/)
		expect(kvk).toMatch(/--thematiq-title-band-date-size:\s*15px;/)
		expect(kvk).toMatch(
			/--thematiq-title-band-date-color:\s*var\(--kvk-basis-heading-color\);/,
		)

		const eighteen = []
		postcss.parse(kvk).walkDecls('--cn-widget-title-size', (d) => {
			if (d.value === '18px') {
				eighteen.push(flat(d.parent.selector))
			}
		})
		expect(eighteen.length).toBeGreaterThan(0)
		for (const selector of eighteen) {
			expect(selector).toContain(':not(:has(.lp-title-widget__figures))')
		}
	})
})

describe('kvk greeting as the heading on the ground', () => {
	it('draws a ground greeting at 40px in the heading face and colour, its date line at 15px in the muted text colour', () => {
		const title = declsFor(
			kvk,
			(s) =>
				s
				=== '#app-content-vue .cn-header-widget--ground:not(.cn-header-widget--greeting-line) .cn-header-widget__title',
		)
		// The size is the shared rule's (--thematiq-header-title-ground), at kvk's 40px.
		expect(title['font-size']).toBeUndefined()
		expect(kvk).toMatch(/--thematiq-header-title-ground:\s*1;/)
		expect(kvk).toMatch(/--thematiq-header-title-size:\s*40px;/)
		expect(title['font-family']).toBe(
			'var(--kvk-basis-heading-font-family) !important',
		)
		expect(title.color).toBe('var(--kvk-basis-heading-color) !important')
		expect(token('--kvk-basis-heading-color')).toBe('#00526e')

		const date = declsFor(
			kvk,
			(s) =>
				s
				=== '#app-content-vue .cn-header-widget--ground:not(.cn-header-widget--greeting-line) .cn-header-widget__date',
		)
		expect(date['font-size']).toBe('15px')
		expect(date.color).toBe('var(--color-text-maxcontrast) !important')
	})

	it("draws launchpad's greeting heading in the heading face and petrol", () => {
		const title = declsFor(
			kvk,
			(s) =>
				s
				=== '#app-content-vue .lp-title-widget--greeting-heading .lp-title-widget__title',
		)
		expect(title['font-family']).toBe(
			'var(--kvk-basis-heading-font-family) !important',
		)
		expect(title.color).toBe('var(--kvk-basis-heading-color) !important')
		expect(token('--kvk-basis-heading-color')).toBe('#00526e')
	})
})

describe("kvk look's ground to the window's sides", () => {
	const LOOK = "[style*='--launchpad-look-background']"

	it('paints the look background from window side to window side behind the cards, clipping the overhang', () => {
		const ground = declsFor(
			kvk,
			(s) => s === `#launchpad-app .launchpad-container${LOOK}::before`,
		)
		expect(ground.content).toBe("''")
		expect(ground.position).toBe('absolute')
		expect(ground.inset).toBe('0 calc(50% - 50vw)')
		expect(ground['z-index']).toBe('-1')
		expect(ground['background-color']).toBe('var(--launchpad-look-background)')
		expect(
			declsFor(kvk, (s) => s === `#launchpad-app .launchpad-container${LOOK}`)
				.isolation,
		).toBe('isolate')
		expect(
			declsFor(
				kvk,
				(s) =>
					s
					=== `#app-content-vue:has(#launchpad-app .launchpad-container${LOOK})`,
			)['overflow-x'],
		).toBe('clip')
	})

	it('changes nothing on a page without a look background', () => {
		const gated = []
		postcss.parse(kvk).walkRules((rule) => {
			const s = flat(rule.selector)
			const paintsLook = rule.nodes.some(
				(d) =>
					d.type === 'decl'
					&& d.value.includes('--launchpad-look-background'),
			)
			if (paintsLook || /\.launchpad-container[^ ]*::before/.test(s)) {
				gated.push(s)
				expect(s).toContain(LOOK)
			}
		})
		expect(gated.length).toBeGreaterThan(0)
	})
})
