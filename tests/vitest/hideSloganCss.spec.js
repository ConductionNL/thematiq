/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * css/hide-slogan.css: the login page footer with the Nextcloud slogan is
 * hidden, and nothing else is. The stylesheet is the whole behaviour, so the
 * spec reads it with postcss for the declarations the hide-slogan spec names,
 * and applies it to a login page fixture in jsdom to see which element hides.
 * Whether the file is loaded at all is PHPUnit's part
 * (CssInjectionServiceTest::testConditionalStylesheetsLoadedWhenEnabled).
 *
 * @spec openspec/specs/hide-slogan/spec.md
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { afterEach, describe, expect, it } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const source = fs.readFileSync(path.join(root, 'css/hide-slogan.css'), 'utf8')
const css = postcss.parse(source)

const SELECTORS = [
	'footer.guest-box',
	'#body-login footer.guest-box',
	'body.body-login-container footer.guest-box',
]

/** Every rule of the sheet with its selectors and declarations. */
function rules() {
	const found = []
	css.walkRules((rule) => {
		const decls = {}
		rule.walkDecls((d) => {
			decls[d.prop] = d
		})
		found.push({ rule, selectors: rule.selectors.map((s) => s.trim()), decls })
	})
	return found
}

/** Put the stylesheet and a page body on the document. */
function page(bodyId, bodyClass, html) {
	const style = document.createElement('style')
	style.textContent = source
	document.head.appendChild(style)
	document.body.id = bodyId
	document.body.className = bodyClass
	document.body.innerHTML = html
}

const LOGIN = `
	<main>
		<div class="guest-box login-box">
			<form id="login"><input name="user"></form>
		</div>
	</main>
	<footer class="guest-box">
		<p class="info">Nextcloud – a safe home for all your data</p>
	</footer>
`

describe('css/hide-slogan.css', () => {
	afterEach(() => {
		document.head.innerHTML = ''
		document.body.removeAttribute('id')
		document.body.className = ''
		document.body.innerHTML = ''
	})

	// @spec openspec/specs/hide-slogan/spec.md#scenario-multiple-selector-coverage-for-robustness
	it('targets the footer on its own, in the login page and in the login container', () => {
		const selectors = rules().flatMap((r) => r.selectors)
		for (const selector of SELECTORS) {
			expect(selectors).toContain(selector)
		}
	})

	// @spec openspec/specs/hide-slogan/spec.md#scenario-footer-element-hidden-with-display-none
	// @spec openspec/specs/hide-slogan/spec.md#scenario-both-hiding-mechanisms-applied
	it('removes the footer from the layout and hides it, both with !important, under every selector', () => {
		for (const selector of SELECTORS) {
			const rule = rules().find((r) => r.selectors.includes(selector))
			expect(rule.decls.display.value).toBe('none')
			expect(rule.decls.display.important).toBe(true)
			expect(rule.decls.visibility.value).toBe('hidden')
			expect(rule.decls.visibility.important).toBe(true)
		}
	})

	it('selects only footer.guest-box elements, so no other footer or guest box is touched', () => {
		for (const { selectors } of rules()) {
			for (const selector of selectors) {
				expect(selector.endsWith('footer.guest-box')).toBe(true)
			}
		}
	})

	// @spec openspec/specs/hide-slogan/spec.md#scenario-print-stylesheet-compatibility
	it('holds no media query, so the footer is hidden in print as on screen', () => {
		const atRules = []
		css.walkAtRules((at) => atRules.push(at.name))
		expect(atRules).toEqual([])
	})

	// @spec openspec/specs/hide-slogan/spec.md#scenario-other-guest-box-elements-unaffected
	// @spec openspec/specs/hide-slogan/spec.md#scenario-login-page-layout-preserved
	// @spec openspec/specs/hide-slogan/spec.md#scenario-accessibility-tree-impact
	it('hides the slogan footer on the login page and leaves the login box shown', () => {
		page('body-login', 'body-login-container', LOGIN)
		const footer = document.querySelector('footer.guest-box')
		const box = document.querySelector('div.guest-box')
		expect(getComputedStyle(footer).display).toBe('none')
		expect(getComputedStyle(footer).visibility).toBe('hidden')
		expect(getComputedStyle(box).display).not.toBe('none')
		expect(getComputedStyle(box).visibility).not.toBe('hidden')
	})

	// @spec openspec/specs/hide-slogan/spec.md#scenario-non-login-page-footers-unaffected
	it('leaves the footer of a non-login page alone', () => {
		page(
			'body-user',
			'',
			'<div id="content"></div><footer id="app-footer">Footer</footer>',
		)
		const footer = document.querySelector('footer')
		expect(getComputedStyle(footer).display).not.toBe('none')
		expect(getComputedStyle(footer).visibility).not.toBe('hidden')
	})
})
