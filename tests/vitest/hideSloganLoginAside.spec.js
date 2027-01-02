/**
 * @vitest-environment jsdom
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The login page with an aside (`data-thematiq-login-aside`, 1024px and up)
 * draws its footer as a flex column with a top border. With the slogan hidden
 * that footer must not stay behind as an empty bar, and the device login link
 * the workplace puts in it must stay visible. jsdom does not evaluate media
 * queries, so the rules of the 1024px block are applied as they are.
 *
 * @spec openspec/specs/hide-slogan/spec.md
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { afterEach, describe, expect, it } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')

/** The workplace login rules of the 1024px block, without the media query. */
function wideRules() {
	let out = ''
	postcss.parse(read('css/workplace-login.css')).walkAtRules('media', (at) => {
		if (at.params.replace(/\s+/g, '') === '(min-width:1024px)') {
			at.each((node) => {
				out += node.toString() + '\n'
			})
		}
	})
	return out
}

function page(footer) {
	for (const css of [wideRules(), read('css/hide-slogan.css')]) {
		const style = document.createElement('style')
		style.textContent = css
		document.head.appendChild(style)
	}
	document.body.id = 'body-login'
	document.body.setAttribute('data-thematiq-login-aside', '')
	document.body.innerHTML = `<main><div class="guest-box login-box"></div></main>${footer}`
}

const SLOGAN = '<p class="info">Nextcloud – a safe home for all your data</p>'
const DEVICE = '<a class="thematiq-login-device" href="#">Log in with a device</a>'

describe('hide slogan on the login page with an aside', () => {
	afterEach(() => {
		document.head.innerHTML = ''
		document.body.removeAttribute('id')
		document.body.removeAttribute('data-thematiq-login-aside')
		document.body.innerHTML = ''
	})

	it('takes a footer that holds only the slogan out of the layout', () => {
		page(`<footer class="guest-box">${SLOGAN}</footer>`)
		expect(getComputedStyle(document.querySelector('footer')).display).toBe(
			'none',
		)
	})

	it('hides the slogan but keeps the device login link visible in the footer', () => {
		page(`<footer class="guest-box">${DEVICE}${SLOGAN}</footer>`)
		expect(getComputedStyle(document.querySelector('p.info')).display).toBe(
			'none',
		)
		const link = document.querySelector('.thematiq-login-device')
		expect(getComputedStyle(link).visibility).toBe('visible')
		expect(getComputedStyle(link).display).not.toBe('none')
		expect(getComputedStyle(document.querySelector('footer')).display).not.toBe(
			'none',
		)
	})

	it('restores display on the footer that holds the device link, with more weight than the base rule', () => {
		const sheet = read('css/hide-slogan.css')
		let restored = null
		postcss.parse(sheet).walkRules((rule) => {
			if (
				rule.selector.includes(':has(> .thematiq-login-device)')
				&& !rule.selector.includes(':not(')
			) {
				rule.walkDecls('display', (d) => {
					restored = d
				})
			}
		})
		expect(restored.value).toBe('flex')
		expect(restored.important).toBe(true)
	})
})
