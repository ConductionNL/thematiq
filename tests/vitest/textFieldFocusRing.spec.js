/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A focused text field draws one ring, not two.
 *
 * NcInputField and NcTextArea ship `.input-field__input[data-v-…]:focus-within:not([disabled])`
 * with `box-shadow: 0 0 0 2px var(--input-border-color), 0 0 0 4px
 * var(--color-main-background) !important` at 0,4,0. With the NL Design
 * `*:focus-visible` outline at offset 2px on top, a focused login field showed
 * a ring, a white gap and a second ring, cut into rounded stubs by the
 * floating label (Ruben, 30 Nov 2026, set kvk on /login).
 *
 * The NL Design sheet holds one rule for text fields: an outline laid over the
 * field's own edge and no shadow, at a specificity that beats Nextcloud's.
 * Every set that runs on the NL Design system inherits it, and no set's own
 * sheet may draw a field ring of its own on top.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const THEME = 'css/systems/nldesign/theme.css'

/** NcInputField's and NcTextArea's scoped focus ring. */
const NC_FIELD_RING_SPECIFICITY = [0, 4, 0]

/** The sheet's own plain field ring: `input[type='text']:focus` and `textarea:focus`. */
const PLAIN_FIELD_RING_SPECIFICITY = [0, 2, 1]

/** The fields the rule must reach: [label, selector pattern, the ring it must beat]. */
const FIELDS = [
	['NcInputField', /\.input-field__input\b.*:focus/, NC_FIELD_RING_SPECIFICITY],
	['NcTextArea', /\.textarea__input\b.*:focus/, NC_FIELD_RING_SPECIFICITY],
	[
		'a plain text input',
		/input:is\(\[type='text'\].*\):focus/,
		PLAIN_FIELD_RING_SPECIFICITY,
	],
	['a plain textarea', /^body textarea:focus$/, [0, 1, 1]],
]

/**
 * A rule's selectors with white space collapsed (the sheet is Prettier-formatted).
 *
 * @param {import('postcss').Rule} rule The rule.
 * @return {string[]} The selectors.
 */
function sel(rule) {
	return rule.selectors.map((s) =>
		s.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim(),
	)
}

/**
 * Specificity of one selector; `:is()` and `:not()` count as their argument.
 *
 * @param {string} selector The selector.
 * @return {number[]} [ids, classes, types].
 */
function specificity(selector) {
	// :is(a, b) and :not(x) take their most specific argument; the arguments here are one class or attribute each.
	const flat = selector.replace(/:(?:is|not)\(([^()]*)\)/g, (m, inner) =>
		inner.split(',')[0].trim(),
	)
	const ids = (flat.match(/#[\w-]+/g) ?? []).length
	const classes = (flat.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) ?? []).length
	const types = (
		flat.replace(/[#.][\w-]+|\[[^\]]+\]|:[\w-]+/g, ' ').match(/\b[a-z][\w-]*/gi)
		?? []
	).length
	return [ids, classes, types]
}

/**
 * Whether specificity a beats b.
 *
 * @param {number[]} a First.
 * @param {number[]} b Second.
 * @return {boolean} True when a wins.
 */
function beats(a, b) {
	for (let i = 0; i < 3; i++) {
		if (a[i] !== b[i]) {
			return a[i] > b[i]
		}
	}
	return false
}

/**
 * The top-level rules of a sheet that draw an outline on a focused field.
 *
 * @param {string} file The stylesheet.
 * @return {import('postcss').Rule[]} The rules.
 */
function fieldRingRules(file) {
	const out = []
	postcss
		.parse(fs.readFileSync(path.join(root, file), 'utf8'))
		.walkRules((rule) => {
			if (rule.parent.type !== 'root') {
				return
			}
			let outline = false
			rule.walkDecls('outline', () => {
				outline = true
			})
			if (
				outline
				&& FIELDS.some(([, re]) => sel(rule).some((s) => re.test(s)))
			) {
				out.push(rule)
			}
		})
	return out
}

/**
 * A rule's declarations by property.
 *
 * @param {import('postcss').Rule} rule The rule.
 * @return {Record<string, import('postcss').Declaration>} The declarations.
 */
function decls(rule) {
	const out = {}
	rule.walkDecls((d) => {
		out[d.prop] = {
			value: d.value
				.replace(/\s+/g, ' ')
				.replace(/\( /g, '(')
				.replace(/ \)/g, ')')
				.trim(),
			important: d.important,
		}
	})
	return out
}

describe('a focused text field draws one ring (NL Design)', () => {
	const rules = fieldRingRules(THEME)

	it('has exactly one field ring rule', () => {
		expect(rules).toHaveLength(1)
	})

	const rule = rules[0]
	const d = rule ? decls(rule) : {}

	for (const [label, re, rival] of FIELDS) {
		it(`reaches ${label} above the ring it replaces`, () => {
			const winners = sel(rule).filter(
				(s) => re.test(s) && beats(specificity(s), rival),
			)
			expect(winners, sel(rule).join(', ')).not.toEqual([])
		})
	}

	it('draws a 2px solid outline in the opaque focus colour', () => {
		expect(d.outline.value).toBe('2px solid var(--nldesign-focus-ring-color)')
		expect(d.outline.important).toBe(true)
		expect(d['--nldesign-focus-ring-color'].value).toBe(
			'rgb(var(--nldesign-color-focus-rgb))',
		)
	})

	it('lays the outline over the field edge, not outside it', () => {
		expect(d['outline-offset'].value).toBe(
			'calc(-1 * var(--nldesign-component-textbox-border-width, 1px))',
		)
		expect(d['outline-offset'].important).toBe(true)
	})

	it('drops every shadow, so no second ring and no halo', () => {
		expect(d['box-shadow'].value).toBe('none')
		expect(d['box-shadow'].important).toBe(true)
	})

	it('the specificity helper ranks Nextcloud field ring at 0,4,0 and the rule above it', () => {
		expect(
			specificity(
				'.input-field__input[data-v-8e16cbb5]:focus-within:not([disabled])',
			),
		).toEqual(NC_FIELD_RING_SPECIFICITY)
		expect(
			specificity(
				'body .input-field__input.input-field__input:not([disabled]):is(:focus, :active)',
			),
		).toEqual([0, 4, 1])
	})
})

/**
 * Sets whose brand rule forbids the over-edge outline, and whose override draws
 * the field ring itself: an unchanged edge width plus an outline OUTSIDE the
 * edge, no shadow. Each is held by its own spec.
 *  - conduction-new: the Conduction kit (5 Dec 2026) forbids a thickened or
 *    bending edge as focus (Ruben, 13 Dec 2026); tests/vitest/conductionNewFieldFocus.spec.js.
 */
const OWN_FIELD_RING = new Set([
	'css/token-overrides/conduction-new.css',
	'css/token-overrides/officeeu.css',
])

describe('no set draws a field ring of its own on top', () => {
	const files = [
		...fs
			.readdirSync(path.join(root, 'css/tokens'))
			.filter((f) => f.endsWith('.css'))
			.map((f) => `css/tokens/${f}`),
		...fs
			.readdirSync(path.join(root, 'css/token-overrides'))
			.filter((f) => f.endsWith('.css'))
			.map((f) => `css/token-overrides/${f}`),
	]

	it('walks the shipped sets', () => {
		expect(files.length).toBeGreaterThan(50)
	})

	it('no set sheet carries a focused field outline or shadow', () => {
		const offenders = []
		for (const file of files.filter((f) => !OWN_FIELD_RING.has(f))) {
			postcss
				.parse(fs.readFileSync(path.join(root, file), 'utf8'))
				.walkRules((rule) => {
					if (
						!FIELDS.some(([, re]) => sel(rule).some((s) => re.test(s)))
					) {
						return
					}
					rule.walkDecls(/^(outline|box-shadow)/, (decl) => {
						offenders.push(`${file}: ${rule.selector} { ${decl.prop} }`)
					})
				})
		}
		expect(offenders).toEqual([])
	})

	it('a set with its own field ring keeps the edge width and rings outside it', () => {
		for (const file of OWN_FIELD_RING) {
			let rings = 0
			postcss
				.parse(fs.readFileSync(path.join(root, file), 'utf8'))
				.walkRules((rule) => {
					if (
						!FIELDS.some(([, re]) => sel(rule).some((s) => re.test(s)))
					) {
						return
					}
					rule.walkDecls('outline-offset', (decl) => {
						rings++
						expect(
							parseFloat(decl.value),
							`${file} outline-offset`,
						).toBeGreaterThanOrEqual(0)
					})
					rule.walkDecls('box-shadow', (decl) => {
						expect(decl.value.trim(), `${file} box-shadow`).toBe('none')
					})
					rule.walkDecls(/^border-.*width$/, (decl) => {
						expect(decl.prop, `${file} only the even border-width`).toBe(
							'border-width',
						)
					})
				})
			expect(rings, `${file} draws its field ring`).toBeGreaterThan(0)
		}
	})
})
