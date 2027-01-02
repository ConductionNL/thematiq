// SPDX-License-Identifier: EUPL-1.2
// SPDX-FileCopyrightText: 2027 Conduction B.V. <info@conduction.nl>

/**
 * frankendesk and rijkshuisstijl each drew the sidebar's create button (fill,
 * ink, height, radius, width) with their own rule. Those are shared rules
 * behind `--thematiq-nav-create-button-fill`, `-full` and `-sized` in
 * css/component-scopes.css; a set keeps its flags and tokens.
 * ConductionNL/thematiq#4652.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'

const root = join(__dirname, '..', '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const norm = (text) => text.replace(/\s+/g, ' ').trim()
const SHEETS = [
	'css/component-scopes.css',
	'scripts/mapping/component-scopes-tail.css',
]
const BUTTON =
	':root :is(#content, #content-vue) #app-navigation-vue .cn-app-nav__primary-action .button-vue'

/** Declarations of the button rule inside the container query of a flag. */
function shared(css, flag) {
	let found
	postcss.parse(css).walkAtRules('container', (at) => {
		if (!at.params.includes(`${flag}: 1`)) {
			return
		}
		at.walkRules((rule) => {
			if (norm(rule.selector) !== BUTTON) {
				return
			}
			found = {}
			rule.walkDecls((decl) => {
				found[decl.prop] = norm(
					`${decl.value}${decl.important ? ' !important' : ''}`,
				)
			})
		})
	})
	return found
}

/** A token declared in a set's `:root` or `:root body` block. */
function token(css, name) {
	let value
	postcss.parse(css).walkRules((rule) => {
		if (/^:root( body)?$/.test(norm(rule.selector))) {
			rule.walkDecls(name, (decl) => {
				value = decl.value
			})
		}
	})
	return value
}

/** Selectors of a set that style the create button itself. */
function buttonRules(css) {
	const out = []
	postcss.parse(css).walkRules((rule) => {
		if (/cn-app-nav__primary-action\s+\.button-vue$/.test(norm(rule.selector))) {
			out.push(norm(rule.selector))
		}
	})
	return out
}

describe('the sidebar create button box', () => {
	it.each(SHEETS)('is filled by one shared rule in %s', (sheet) => {
		expect(shared(read(sheet), '--thematiq-nav-create-button-fill')).toEqual({
			'--nldesign-color-on-surface':
				'var(--thematiq-nav-create-button-ink-color)',
			'background-color':
				'var(--thematiq-nav-create-button-fill-color) !important',
			color: 'var(--thematiq-nav-create-button-ink-color) !important',
		})
	})

	it.each(SHEETS)('is as wide as its row by one shared rule in %s', (sheet) => {
		expect(shared(read(sheet), '--thematiq-nav-create-button-full')).toEqual({
			width: '100% !important',
		})
	})

	it.each(SHEETS)('is sized by one shared rule in %s', (sheet) => {
		expect(shared(read(sheet), '--thematiq-nav-create-button-sized')).toEqual({
			height: 'var(--thematiq-nav-create-button-height) !important',
			'min-height': 'var(--thematiq-nav-create-button-height) !important',
			'border-radius':
				'var(--thematiq-nav-create-button-radius, 0) !important',
		})
	})

	it('keeps the fill and size of frankendesk as tokens', () => {
		const css = read('css/token-overrides/frankendesk.css')
		expect(token(css, '--thematiq-nav-create-button-fill')).toBe('1')
		expect(token(css, '--thematiq-nav-create-button-sized')).toBe('1')
		expect(token(css, '--thematiq-nav-create-button-height')).toBe('40px')
		expect(token(css, '--thematiq-nav-create-button-fill-color')).toBe(
			'var(--frankendesk-workplace-button)',
		)
		expect(token(css, '--thematiq-nav-create-button-full')).toBeUndefined()
		expect(buttonRules(css)).toEqual([])
	})

	it('keeps the fill and width of rijkshuisstijl as tokens', () => {
		const css = read('css/token-overrides/rijkshuisstijl.css')
		expect(token(css, '--thematiq-nav-create-button-fill')).toBe('1')
		expect(token(css, '--thematiq-nav-create-button-full')).toBe('1')
		expect(token(css, '--thematiq-nav-create-button-fill-color')).toBe(
			'var(--nldesign-color-primary)',
		)
		expect(token(css, '--thematiq-nav-create-button-sized')).toBeUndefined()
		expect(buttonRules(css)).toEqual([])
	})

	it.each(['baarn', 'kvk', 'zuiddrecht', 'conduction-new'])(
		'leaves %s without the flags',
		(set) => {
			const css = read(`css/token-overrides/${set}.css`)
			for (const flag of ['fill', 'full', 'sized']) {
				expect(
					token(css, `--thematiq-nav-create-button-${flag}`),
				).toBeUndefined()
			}
		},
	)
})
