/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * A focused field keeps an even edge and gets a separate ring (from
 * conduction-new, Ruben 13 Dec 2026).
 *
 * The NL Design sheet lays a 2px outline over a field's 1px edge and turns the
 * edge info blue; on a rounded field that read as a thicker coloured edge that
 * bent round the corner and faded into it. The Conduction kit forbids a
 * thickened side or partial border as focus. The shared nldesign rule behind
 * `--thematiq-field-focus-outside: 1` holds: the edge width stays on all four
 * sides, only its colour changes, and the ring is an outline outside the edge
 * (offset >= 0), never a shadow. conduction-new opts in with the flag and no
 * longer carries a rule of its own.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SHEET = 'css/systems/nldesign/element-overrides.css'
const SET = 'css/token-overrides/conduction-new.css'
const FLAG = '--thematiq-field-focus-outside: 1'

const css = postcss.parse(fs.readFileSync(path.join(root, SHEET), 'utf8'))
const set = postcss.parse(fs.readFileSync(path.join(root, SET), 'utf8'))

/** Selectors of a rule, white space collapsed. */
function sel(rule) {
	return rule.selectors.map((s) =>
		s.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim(),
	)
}

/** The rule that focuses the fields, in a sheet. */
function focusRule(sheet = css) {
	let found = null
	sheet.walkRules((rule) => {
		if (sel(rule).some((s) => /\.input-field__input\b.*:focus/.test(s))) {
			found = rule
		}
	})
	return found
}

/** A declaration's value in a rule, without !important. */
function decl(rule, prop) {
	let value = null
	rule.walkDecls(prop, (d) => {
		value = d.value.trim()
		expect(d.important, `${prop} is !important`).toBe(true)
	})
	return value
}

describe('field focus outside the edge', () => {
	const rule = focusRule()

	it('sits behind the flag, so only a set that opts in changes', () => {
		expect(rule).not.toBeNull()
		expect(rule.parent.type).toBe('atrule')
		expect(rule.parent.name).toBe('container')
		expect(rule.parent.params).toContain(FLAG)
	})

	it('conduction-new opts in and carries no field focus rule of its own', () => {
		expect(focusRule(set)).toBeNull()
		let flagged = false
		set.walkDecls('--thematiq-field-focus-outside', (d) => {
			if (d.parent.selector === ':root' && d.value.trim() === '1') {
				flagged = true
			}
		})
		expect(flagged).toBe(true)
	})

	it('has one rule for every kind of field', () => {
		expect(rule).not.toBeNull()
		const selectors = sel(rule).join('\n')
		for (const field of [
			/\.input-field__input/,
			/\.textarea__input/,
			/\[type='password'\]/,
			/\[type='email'\]/,
			/\[type='search'\]/,
			/textarea:focus/,
			/select:focus/,
			/\.v-select.*:focus-within \.vs__dropdown-toggle/,
		]) {
			expect(selectors, String(field)).toMatch(field)
		}
	})

	it("reaches the login page above the sheet's #body-login rules", () => {
		for (const s of sel(rule)) {
			expect(s).toContain(':is(#body-login, :not(#x))')
		}
	})

	it('keeps the edge width equal on all four sides and does not thicken it', () => {
		expect(decl(rule, 'border-width')).toBe(
			'var(--nldesign-component-textbox-border-width, 1px)',
		)
		expect(decl(rule, 'border-style')).toBe('solid')
		for (const side of [
			'top',
			'right',
			'bottom',
			'left',
			'block-end',
			'block-start',
			'inline-start',
			'inline-end',
		]) {
			expect(decl(rule, `border-${side}-width`), side).toBeNull()
			expect(decl(rule, `border-${side}`), side).toBeNull()
		}
	})

	it('draws the ring as an outline outside the edge, never as a shadow', () => {
		expect(decl(rule, 'outline')).toMatch(
			/^var\(--thematiq-field-focus-ring-width, 2px\) solid\s/,
		)
		expect(decl(rule, 'outline-offset')).toBe(
			'var(--thematiq-field-focus-ring-offset, 2px)',
		)
		const offset = parseFloat(
			decl(rule, 'outline-offset').match(/,\s*(-?[\d.]+)px\)$/)[1],
		)
		expect(offset).toBeGreaterThanOrEqual(0)
		expect(decl(rule, 'box-shadow')).toBe('none')
	})

	it('gives the edge and the ring the one focus colour, by default the set focus colour', () => {
		let resolved = null
		rule.walkDecls('--thematiq-field-focus-resolved', (d) => {
			resolved = d.value.replace(/\s+/g, ' ').trim()
		})
		expect(resolved).toBe(
			'var( --thematiq-field-focus-color, rgb(var(--nldesign-color-focus-rgb)) )',
		)
		expect(decl(rule, 'border-color')).toBe(
			'var(--thematiq-field-focus-resolved)',
		)
		expect(decl(rule, 'outline')).toMatch(
			/solid\s+var\(--thematiq-field-focus-resolved\)$/,
		)
	})
})
