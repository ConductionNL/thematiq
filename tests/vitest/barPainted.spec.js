// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>

/**
 * conduction-new and officeeu each painted the workplace bar in their own
 * colour, dropped its bottom line, kept the icons unfiltered and drew a focus
 * ring in their own colour, and drew the brand divider in their bar's line colour, in their
 * own token-overrides file. That is one
 * shared rule now, behind `--thematiq-bar-painted: 1` in
 * css/component-scopes.css; the sets turn the flag on and only name the
 * colours on their `#header` rule.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) =>
	text.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim()
const BAR = ':root body:not(#body-login) #header:not(#x)'
const FOCUS = `${BAR} > * :is(a, button, input, [tabindex]):focus-visible`
const LINES = `${BAR} .thematiq-brand__divider, ${BAR} .header-end > :has(+ #user-menu)::after`

/** Declarations per selector inside the flag's container query. */
function shared(css) {
	const out = {}
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes('--thematiq-bar-painted: 1')) {
			return
		}
		at.walkRules((rule) => {
			const decls = (out[norm(rule.selector)] ??= {})
			rule.walkDecls((decl) => {
				decls[decl.prop] = decl.important
					? `${norm(decl.value)} !important`
					: norm(decl.value)
			})
		})
	})
	return out
}

/** Declarations of a top-level rule (outside any at-rule) in a set file. */
function topLevel(css, selector) {
	const decls = {}
	postcss.parse(css).walkRules((rule) => {
		if (rule.parent.type === 'root' && norm(rule.selector) === selector) {
			rule.walkDecls((decl) => {
				decls[decl.prop] = decl.important
					? `${norm(decl.value)} !important`
					: norm(decl.value)
			})
		}
	})
	return decls
}

describe('the painted workplace bar is shared', () => {
	it('component-scopes.css paints the bar and rings focus from the set tokens', () => {
		expect(shared(read('css/component-scopes.css'))).toEqual({
			[BAR]: {
				'--nldesign-header-icon-filter': 'none',
				'--background-image-invert-if-bright': 'no',
				'background-color': 'var(--thematiq-bar-background) !important',
				'border-bottom': '0 !important',
				color: 'var(--thematiq-bar-ink)',
			},
			[FOCUS]: {
				outline: '2px solid var(--thematiq-bar-focus) !important',
				'outline-offset': '2px',
			},
			[LINES]: { background: 'var(--thematiq-bar-line)' },
		})
	})

	it('the generator tail carries the same rule', () => {
		expect(shared(read('scripts/mapping/component-scopes-tail.css'))).toEqual(
			shared(read('css/component-scopes.css')),
		)
	})

	const colours = {
		'conduction-new': {
			'--thematiq-bar-background': 'var(--conduction-new-bar-background)',
			'--thematiq-bar-ink': 'var(--conduction-new-bar-ink)',
			'--color-background-plain-text': 'var(--conduction-new-bar-ink)',
			'--thematiq-bar-focus': 'var(--conduction-new-bar-focus)',
			'--thematiq-bar-line': 'var(--conduction-new-bar-line)',
		},
		officeeu: {
			'--thematiq-bar-background': 'var(--officeeu-bar)',
			'--thematiq-bar-ink': 'var(--officeeu-bar-ink)',
			'--color-background-plain-text': 'var(--officeeu-bar-ink)',
			'--thematiq-bar-focus': 'var(--officeeu-bar-tag)',
			'--thematiq-bar-line': 'var(--officeeu-bar-line)',
		},
	}

	for (const [set, expected] of Object.entries(colours)) {
		it(`${set} turns it on, names its colours on the bar and paints nothing itself`, () => {
			const css = read(`css/token-overrides/${set}.css`)
			expect(css).toMatch(/--thematiq-bar-painted:\s*1;/)
			const bar = topLevel(css, BAR)
			expect(bar).toMatchObject(expected)
			for (const prop of [
				'background-color',
				'border-bottom',
				'color',
				'--nldesign-header-icon-filter',
			]) {
				expect(bar[prop]).toBeUndefined()
			}
			expect(topLevel(css, FOCUS).outline).toBeUndefined()
			expect(topLevel(css, LINES).background).toBeUndefined()
		})
	}
})
