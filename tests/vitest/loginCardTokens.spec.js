/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The login card's shape is one shared rule per part in css/workplace-login.css,
 * read from --thematiq-login-* tokens. A set changes the title, the field, the
 * submit button and the SSO button with token values, not with its own
 * declarations, so a fix to the shared rule reaches every set.
 */

import fs from './helpers/cssSource.js'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

const read = (f) => fs.readFileSync(path.resolve(__dirname, '../../', f), 'utf8')

/** The declarations of every rule (outside an at-rule) whose selector passes. */
const declsFor = (file, test) => {
	const out = {}
	postcss.parse(read(file)).walkRules((rule) => {
		if (rule.parent.type === 'atrule' || !test(rule.selector)) {
			return
		}
		rule.walkDecls((d) => {
			out[d.prop] = d.value + (d.important ? ' !important' : '')
		})
	})
	return out
}

const shared = (selectorEnd) =>
	declsFor(
		'css/workplace-login.css',
		(s) => s.startsWith('body#body-login') && s.endsWith(selectorEnd),
	)

describe('shared login card rules read tokens', () => {
	it('the title', () => {
		const d = shared('.guest-box .thematiq-login-intro__title')
		expect(d['font-size']).toBe(
			'var(--thematiq-login-title-font-size, 24px) !important',
		)
		expect(d['font-weight']).toBe(
			'var(--thematiq-login-title-font-weight, 700) !important',
		)
		expect(d['line-height']).toBe(
			'var(--thematiq-login-title-line-height, normal) !important',
		)
		expect(d['letter-spacing']).toBe(
			'var(--thematiq-login-title-letter-spacing, normal)',
		)
	})

	it('the field', () => {
		expect(shared('.login-form .input-field__input')['border-radius']).toMatch(
			/^var\(\s*--thematiq-login-field-radius,\s*var\(--border-radius-element, 8px\)\s*\) !important$/,
		)
	})

	it('the submit button', () => {
		const d = shared(
			".login-form :is(button[type='submit'], [data-login-form-submit])",
		)
		expect(d['border-radius']).toMatch(
			/^var\(\s*--thematiq-login-button-radius,/,
		)
		expect(d['font-size']).toBe(
			'var(--thematiq-login-button-font-size, 15px) !important',
		)
		expect(d['font-weight']).toBe(
			'var(--thematiq-login-button-font-weight, 600) !important',
		)
	})

	it('the SSO button', () => {
		const d = shared('> #alternative-logins .button-vue')
		expect(d.height).toBe('var(--thematiq-login-sso-height, 46px) !important')
		expect(d['border-radius']).toMatch(/^var\(\s*--thematiq-login-sso-radius,/)
		expect(d['font-size']).toBe(
			'var(--thematiq-login-sso-font-size, 16px) !important',
		)
		expect(d['font-weight']).toBe(
			'var(--thematiq-login-sso-font-weight, 600) !important',
		)
		expect(d.color).toMatch(
			/^var\(\s*--thematiq-login-sso-text,\s*var\(--color-primary-element-text\)\s*\) !important$/,
		)
	})

	it('the SSO button label follows the button tokens', () => {
		const d = shared('> #alternative-logins .button-vue__text')
		expect(d['font-weight']).toBe(
			'var(--thematiq-login-sso-font-weight, 600) !important',
		)
		expect(d.color).toMatch(
			/^var\(\s*--thematiq-login-sso-text,\s*var\(--color-primary-element-text\)\s*\) !important$/,
		)
	})

	it('no set repeats the SSO label rule', () => {
		for (const set of ['frankendesk', 'rijkshuisstijl']) {
			const d = declsFor(
				`css/token-overrides/${set}.css`,
				(s) => s.endsWith('> #alternative-logins .button-vue__text'),
			)
			expect(d).toEqual({})
		}
		const f = declsFor(
			'css/token-overrides/frankendesk.css',
			(s) => s.endsWith('> #alternative-logins .button-vue'),
		)
		expect(f['--thematiq-login-sso-text']).toBe(
			'var(--frankendesk-workplace-button-text)',
		)
	})

	it('frankendesk draws the device button rule with the token', () => {
		const rule = declsFor(
			'css/token-overrides/frankendesk.css',
			(s) => s.endsWith('.button-vue--vue-tertiary:not(#lost-password)'),
		)
		expect(rule).toEqual({})
		const body = declsFor(
			'css/token-overrides/frankendesk.css',
			(s) => s === ':root body#body-login',
		)
		expect(body['--thematiq-login-device-rule']).toBe(
			'1px solid var(--frankendesk-workplace-line)',
		)
		expect(shared('.button-vue--vue-tertiary:not(#lost-password)')['border-top'])
			.toMatch(/^var\(\s*--thematiq-login-device-rule,\s*1px solid var\(--color-border\)\s*\) !important$/)
	})
})

describe('sets keep token values, not their own shape declarations', () => {
	const cases = [
		[
			'officeeu',
			'.guest-box .thematiq-login-intro__title',
			{ '--thematiq-login-title-line-height': '32px' },
			['font-size', 'font-weight', 'line-height'],
		],
		[
			'frankendesk',
			'.login-form .input-field__input',
			{ '--thematiq-login-field-radius': '0' },
			['border-radius', 'height'],
		],
		[
			'rijkshuisstijl',
			".login-form button[type='submit']",
			{ '--thematiq-login-button-font-size': '20px' },
			['border-radius', 'font-size', 'font-weight', 'height'],
		],
		[
			'rijkshuisstijl',
			'> #alternative-logins .button-vue',
			{ '--thematiq-login-sso-height': '48px' },
			['border-radius', 'font-size', 'font-weight', 'height'],
		],
	]
	it.each(cases)('%s %s', (set, end, tokens, gone) => {
		const d = declsFor(
			`css/token-overrides/${set}.css`,
			(s) =>
				s.startsWith(':root')
				&& s.includes('body#body-login')
				&& s.endsWith(end),
		)
		for (const [k, v] of Object.entries(tokens)) {
			expect(d[k]).toBe(v)
		}
		for (const p of gone) {
			expect(d[p]).toBeUndefined()
		}
	})
})

describe('the submit button words are one shared rule behind two flags', () => {
	const WORDS = "body#body-login .login-form button[type='submit'] .button-vue__text"

	/** The declarations of the shared words rule inside `@container <params>`. */
	const flagged = (params) => {
		const out = {}
		postcss.parse(read('css/workplace-login.css')).walkAtRules('container', (at) => {
			if (at.params !== params) {
				return
			}
			at.walkRules((rule) => {
				if (rule.selector.replace(/\s+/g, ' ').endsWith(WORDS)) {
					rule.walkDecls((d) => {
						out[d.prop] = d.value + (d.important ? ' !important' : '')
					})
				}
			})
		})
		return out
	}

	it('sets size and weight from tokens, defaulting to 16px at 500, without !important', () => {
		expect(flagged('style(--thematiq-login-submit-text-sized: 1)')).toEqual({
			'font-size': 'var(--thematiq-login-submit-text-size, 16px)',
			'font-weight': 'var(--thematiq-login-submit-text-weight, 500)',
		})
	})

	it('sets the colour from a token only under its own flag', () => {
		expect(flagged('style(--thematiq-login-submit-text-colored: 1)')).toEqual({
			color: 'var(--thematiq-login-submit-text-color) !important',
		})
	})

	it('has no unflagged copy, so a set without a flag keeps what it has today', () => {
		expect(shared("button[type='submit'] .button-vue__text")).toEqual({})
	})

	it.each(['conduction-new', 'rijkshuisstijl'])('%s no longer declares the words rule', (set) => {
		const found = []
		postcss.parse(read(`css/token-overrides/${set}.css`)).walkRules((rule) => {
			if (rule.selectors.some((s) => s.replace(/\s+/g, ' ').endsWith(WORDS))) {
				found.push(rule.selector)
			}
		})
		expect(found).toEqual([])
	})

	it('conduction-new raises only the size flag; rijkshuisstijl the colour flag with lintblauw', () => {
		const cn = read('css/token-overrides/conduction-new.css')
		const rk = read('css/token-overrides/rijkshuisstijl.css')
		expect(cn).toMatch(/--thematiq-login-submit-text-sized: 1;/)
		expect(cn).not.toMatch(/--thematiq-login-submit-text-colored/)
		expect(rk).toMatch(/--thematiq-login-submit-text-colored: 1;/)
		expect(rk).toMatch(/:root body#body-login \{[^}]*--thematiq-login-submit-text-color: var\(--nldesign-color-primary\);/)
	})
})
