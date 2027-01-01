/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * css/hide-slogan.css is one self-contained sheet: it reads no token and no
 * other stylesheet draws on it. So the footer is shown while the sheet is not
 * loaded, hidden with it whichever token set is active, and a hidden footer
 * is out of the layout the way a screen reader reads it.
 *
 * @spec openspec/specs/hide-slogan/spec.md
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { afterEach, describe, expect, it } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const slogan = fs.readFileSync(path.join(root, 'css/hide-slogan.css'), 'utf8')

/** The names of every stylesheet under css/, with their text. */
function stylesheets(dir = path.join(root, 'css')) {
	const found = []
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const file = path.join(dir, entry.name)
		if (entry.isDirectory()) {
			found.push(...stylesheets(file))
		} else if (entry.name.endsWith('.css')) {
			found.push({ file, text: fs.readFileSync(file, 'utf8') })
		}
	}
	return found
}

const LOGIN = `
	<main><div class="guest-box"><form id="login"></form></div></main>
	<footer class="guest-box"><p>Nextcloud, a safe home for all your data</p></footer>
`

function login(...sheets) {
	for (const text of sheets) {
		const style = document.createElement('style')
		style.textContent = text
		document.head.appendChild(style)
	}
	document.body.id = 'body-login'
	document.body.className = 'body-login-container'
	document.body.innerHTML = LOGIN
	return document.querySelector('footer.guest-box')
}

describe('css/hide-slogan.css independence', () => {
	afterEach(() => {
		document.head.innerHTML = ''
		document.body.removeAttribute('id')
		document.body.className = ''
		document.body.innerHTML = ''
	})

	it('shows the slogan footer while the sheet is not loaded', () => {
		const footer = login()
		expect(getComputedStyle(footer).display).not.toBe('none')
		expect(getComputedStyle(footer).visibility).not.toBe('hidden')
	})

	it('leaves no other stylesheet hiding the footer, so nothing hides it without the sheet', () => {
		const hiding = []
		for (const sheet of stylesheets()) {
			if (path.basename(sheet.file) === 'hide-slogan.css') {
				continue
			}
			postcss.parse(sheet.text).walkRules((rule) => {
				// Only a rule that ends on the footer itself, not on a part inside it.
				if (
					!rule.selectors.some((sel) =>
						sel.trim().endsWith('footer.guest-box'),
					)
				) {
					return
				}
				rule.walkDecls((decl) => {
					const gone =
						(decl.prop === 'display' && decl.value === 'none')
						|| (decl.prop === 'visibility' && decl.value === 'hidden')
					if (gone) {
						hiding.push(path.relative(root, sheet.file))
					}
				})
			})
		}
		expect(hiding).toEqual([])
	})

	it('reads no variable, so no token set can change what it does', () => {
		expect(slogan).not.toMatch(/var\(/)
		expect(slogan).not.toMatch(/--[a-z]/i)
	})

	it('hides the footer whichever token set sheet is also on the page', () => {
		const sets = stylesheets(path.join(root, 'css/token-overrides'))
		expect(sets.length).toBeGreaterThan(5)
		for (const set of sets) {
			document.head.innerHTML = ''
			const footer = login(set.text, slogan)
			expect(
				getComputedStyle(footer).display,
				path.relative(root, set.file),
			).toBe('none')
		}
	})

	it('takes the hidden footer out of the layout, so its text is not read in order', () => {
		const footer = login(slogan)
		expect(getComputedStyle(footer).display).toBe('none')
		expect(footer.textContent).toContain('safe home')
		expect(getComputedStyle(footer.querySelector('p')).display).not.toBe('none')
		expect(footer.checkVisibility?.() ?? false).toBe(false)
	})
})
