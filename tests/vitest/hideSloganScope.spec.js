/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * css/hide-slogan.css beside the token sets: the slogan footer shows when the
 * stylesheet is not loaded, is gone from the layout (and so from what a screen
 * reader reaches) when it is, and no token set's own stylesheet touches the
 * footer's display, so the hiding does not depend on the set chosen. The
 * stylesheets are read with postcss and applied to a login page fixture in
 * jsdom; whether the file is loaded at all is PHPUnit's part
 * (CssInjectionServiceTest::testConditionalStylesheetsLoadedWhenEnabled).
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { afterEach, describe, expect, it } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const hideSlogan = read('css/hide-slogan.css')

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

/** The files of a stylesheet folder, as repo paths. */
function sheetsIn(folder) {
	return fs
		.readdirSync(path.join(root, folder))
		.filter((name) => name.endsWith('.css'))
		.map((name) => `${folder}/${name}`)
}

/** Put the stylesheets and the login page on the document. */
function loginPage(sheets) {
	for (const sheet of sheets) {
		const style = document.createElement('style')
		style.textContent = sheet
		document.head.appendChild(style)
	}
	document.body.id = 'body-login'
	document.body.className = 'body-login-container'
	document.body.innerHTML = LOGIN
}

/** Whether an element or one of its ancestors is taken out of the layout. */
function inLayout(element) {
	for (let node = element; node && node !== document; node = node.parentNode) {
		if (node.nodeType === 1 && getComputedStyle(node).display === 'none') {
			return false
		}
	}
	return true
}

describe('the hide-slogan stylesheet beside the rest of the theme', () => {
	afterEach(() => {
		document.head.innerHTML = ''
		document.body.removeAttribute('id')
		document.body.className = ''
		document.body.innerHTML = ''
	})

	/** @spec openspec/specs/hide-slogan/spec.md#scenario-slogan-visible-when-feature-disabled */
	it('leaves the slogan footer shown when the stylesheet is not loaded', () => {
		loginPage([])
		const footer = document.querySelector('footer.guest-box')
		expect(getComputedStyle(footer).display).not.toBe('none')
		expect(getComputedStyle(footer).visibility).not.toBe('hidden')
		expect(footer.textContent).toContain('a safe home for all your data')
		expect(document.head.querySelectorAll('style')).toHaveLength(0)
	})

	/** @spec openspec/specs/hide-slogan/spec.md#scenario-accessibility-tree-impact */
	it('takes the slogan out of the layout, so no screen reader reaches it, and keeps the form', () => {
		loginPage([hideSlogan])
		const footer = document.querySelector('footer.guest-box')
		expect(inLayout(footer)).toBe(false)
		expect(inLayout(footer.querySelector('p.info'))).toBe(false)
		expect(footer.hasAttribute('aria-hidden')).toBe(false)
		expect(inLayout(document.querySelector('#login input'))).toBe(true)
	})

	/** @spec openspec/specs/hide-slogan/spec.md#scenario-admin-sees-effect-by-navigating-to-login-page */
	// @spec openspec/specs/hide-slogan/spec.md#scenario-admin-sees-effect-by-navigating-to-login-page
	it('hides the slogan on a login page that loads with the stylesheet', () => {
		loginPage([hideSlogan])
		expect(inLayout(document.querySelector('footer.guest-box'))).toBe(false)
	})

	/**
	 * @spec openspec/specs/hide-slogan/spec.md#scenario-rijkshuisstijl-login-page-compliance
	 * @spec openspec/specs/hide-slogan/spec.md#scenario-municipality-login-page-compliance
	 */
	// @spec openspec/specs/hide-slogan/spec.md#scenario-rijkshuisstijl-login-page-compliance
	// @spec openspec/specs/hide-slogan/spec.md#scenario-municipality-login-page-compliance
	it.each(['rijkshuisstijl', 'amsterdam'])(
		'hides the slogan footer with the %s set active and leaves nothing of it to show',
		(set) => {
			const sheets = [read(`css/tokens/${set}.css`)]
			const overrides = `css/token-overrides/${set}.css`
			if (fs.existsSync(path.join(root, overrides))) {
				sheets.push(read(overrides))
			}
			loginPage([...sheets, hideSlogan])
			const footer = document.querySelector('footer.guest-box')
			expect(inLayout(footer)).toBe(false)
			expect(getComputedStyle(footer).visibility).toBe('hidden')
			expect(inLayout(document.querySelector('#login'))).toBe(true)
		},
	)

	/** @spec openspec/specs/hide-slogan/spec.md#scenario-feature-works-with-all-token-sets */
	// @spec openspec/specs/hide-slogan/spec.md#scenario-feature-works-with-all-token-sets
	it('scopes its rules to the footer alone, with no token set in a selector', () => {
		postcss.parse(hideSlogan).walkRules((rule) => {
			for (const selector of rule.selectors) {
				expect(selector.trim()).toMatch(
					/^(#body-login |body\.body-login-container )?footer\.guest-box$/,
				)
			}
		})
	})

	/** @spec openspec/specs/hide-slogan/spec.md#scenario-feature-works-with-all-token-sets */
	it('is not undone by any token set: no set stylesheet sets the display of the slogan footer', () => {
		const sheets = [
			...sheetsIn('css/tokens'),
			...sheetsIn('css/token-overrides'),
		]
		expect(sheets.length).toBeGreaterThan(40)
		const offenders = []
		for (const sheet of sheets) {
			postcss.parse(read(sheet)).walkRules((rule) => {
				const onFooter = rule.selectors.some((selector) =>
					/footer(\.guest-box)?$/.test(selector.trim()),
				)
				if (!onFooter) {
					return
				}
				rule.walkDecls(/^(display|visibility)$/, (decl) => {
					offenders.push(`${sheet}: ${rule.selector} ${decl.prop}`)
				})
			})
		}
		expect(offenders).toEqual([])
	})
})
