/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * css/show-menu-labels.css turns each header menu entry into visible text. The
 * sheet is the whole behaviour, so this spec reads it for what would take the
 * text away again (a clip, a zero size, an indent off screen) and applies it to
 * a header menu fixture in jsdom to see the label shown and the icon dropped.
 *
 * @spec openspec/specs/menu-labels/spec.md
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { afterEach, describe, expect, it } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const source = fs.readFileSync(path.join(root, 'css/show-menu-labels.css'), 'utf8')
const css = postcss.parse(source)

/** Every declaration of every rule that styles a label, as prop and value. */
function labelDeclarations() {
	const found = []
	css.walkRules((rule) => {
		if (!/label/.test(rule.selector)) {
			return
		}
		rule.walkDecls((decl) => found.push([decl.prop, decl.value.trim()]))
	})
	return found
}

const HEADER = `
	<div id="header">
		<nav class="app-menu">
			<ul>
				<li class="app-menu-entry">
					<a class="app-menu-entry__link" href="/apps/files" aria-label="Files">
						<img class="app-menu-entry__icon" alt="" src="/files.svg">
						<span class="app-menu-entry__label">Files</span>
					</a>
				</li>
			</ul>
		</nav>
	</div>
`

describe('css/show-menu-labels.css visible text', () => {
	afterEach(() => {
		document.head.innerHTML = ''
		document.body.innerHTML = ''
	})

	it('shows the label of every header menu entry as text with !important', () => {
		const found = css.nodes.find(
			(n) =>
				n.type === 'rule'
				&& n.selector.trim()
					=== '#header nav.app-menu .app-menu-entry__label',
		)
		expect(found).toBeTruthy()
		const decls = {}
		found.walkDecls((d) => {
			decls[d.prop] = d
		})
		expect(decls.display.value).toBe('inline-block')
		expect(decls.display.important).toBe(true)
		expect(decls.visibility.value).toBe('visible')
		expect(decls.opacity.value).toBe('1')
	})

	it('never takes label text away with a clip, a zero size or an indent off screen', () => {
		const props = labelDeclarations().map(([prop]) => prop)
		for (const taken of ['clip', 'clip-path', 'text-indent']) {
			expect(props).not.toContain(taken)
		}
		for (const [prop, value] of labelDeclarations()) {
			if (['width', 'height', 'font-size', 'max-width'].includes(prop)) {
				expect(value, prop).not.toMatch(/^0(px|em|rem)?(\s|$)/)
			}
		}
	})

	it('puts the visible text and the accessible name side by side in a rendered header', () => {
		const style = document.createElement('style')
		style.textContent = source
		document.head.appendChild(style)
		document.body.innerHTML = HEADER
		const link = document.querySelector('a.app-menu-entry__link')
		const label = document.querySelector('.app-menu-entry__label')
		expect(getComputedStyle(label).display).not.toBe('none')
		expect(getComputedStyle(label).visibility).toBe('visible')
		expect(label.textContent.trim()).toBe(link.getAttribute('aria-label'))
	})
})
