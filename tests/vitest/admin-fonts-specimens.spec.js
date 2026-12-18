/**
 * @vitest-environment jsdom
 *
 * The Fonts panel draws the library specimens in their own font on any set
 * (#2591): it registers the bundled faces of the listed families under a name
 * of its own when it opens, so the rest of the page keeps its fonts.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/custom-fonts/spec.md
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const FONTS_CSS = readFileSync(
	resolve(__dirname, '../../css/systems/nldesign/fonts.css'),
	'utf8',
)

const row = (name) =>
	`<div class="thematiq-font-row"><div class="thematiq-font-row__name"><span class="thematiq-font-row__title">${name}</span></div><span class="thematiq-font-row__sample" style="font-family: &quot;${name}&quot;, var(--font-face)">Waste and recycling</span></div>`

const PAGE = `
	<section id="thematiq-page-header">
		<h1 class="thematiq-page-header__title"></h1>
		<div id="thematiq-lead-line"></div>
		<div class="thematiq-tab-actions" id="thematiq-tab-actions"></div>
		<nav class="thematiq-page-header__crumbs"></nav>
		<p class="thematiq-page-header__intro"></p>
	</section>
	<div id="nldesign-settings">
		<section class="thematiq-panel" data-thematiq-panel="fonts" hidden>
			<div class="thematiq-fonts-panel__now"></div>
			<div id="nldesign-font-library">${row('Fira Sans')}${row('IBM Plex Mono')}</div>
			<div id="nldesign-font-list"></div>
		</section>
	</div>
`

const flush = () => new Promise((done) => setTimeout(done, 0))

describe('Fonts panel specimens', () => {
	let faces
	let added = []

	beforeEach(async () => {
		faces = []
		window.t = (app, text) => text
		window.scrollTo = vi.fn()
		window.OC = {
			linkTo: (app, path) => '/custom_apps/' + app + '/' + path,
		}
		window.FontFace = class {
			constructor(family, source, descriptors) {
				this.family = family
				this.source = source
				this.descriptors = descriptors
			}
		}
		Object.defineProperty(document, 'fonts', {
			configurable: true,
			value: { add: (face) => faces.push(face) },
		})
		vi.stubGlobal(
			'fetch',
			vi.fn(() =>
				Promise.resolve({
					ok: true,
					text: () => Promise.resolve(FONTS_CSS),
				}),
			),
		)
		document.body.innerHTML = PAGE
		window.history.replaceState(null, '', window.location.pathname)
		for (const target of [window, document]) {
			const original = target.addEventListener.bind(target)
			vi.spyOn(target, 'addEventListener').mockImplementation(
				(type, listener, options) => {
					added.push([target, type, listener])
					original(type, listener, options)
				},
			)
		}
		vi.resetModules()
		await import('../../js/admin-panels.js?t=' + Math.random())
		await import('../../js/admin-fonts-panel.js?t=' + Math.random())
	})

	afterEach(() => {
		vi.restoreAllMocks()
		vi.unstubAllGlobals()
		added.forEach(([target, type, listener]) =>
			target.removeEventListener(type, listener),
		)
		added = []
		document.body.innerHTML = ''
		delete window.ThematiqPanels
		delete window.OC
		delete window.FontFace
		delete document.fonts
		delete document.documentElement.dataset.thematiqOpenPanel
	})

	const open = async () => {
		window.history.replaceState(null, '', '#fonts')
		window.dispatchEvent(new HashChangeEvent('hashchange'))
		await flush()
		await flush()
	}

	const sample = (index) =>
		document.querySelectorAll('.thematiq-font-row__sample')[index]

	it('loads nothing until the panel opens', () => {
		expect(fetch).not.toHaveBeenCalled()
		expect(faces).toHaveLength(0)
	})

	it('fetches the bundled font stylesheet once when the panel opens', async () => {
		await open()
		expect(fetch).toHaveBeenCalledTimes(1)
		expect(fetch.mock.calls[0][0]).toBe(
			window.location.origin
				+ '/custom_apps/thematiq/css/systems/nldesign/fonts.css',
		)
	})

	it('registers the faces of the listed families only, under a name of its own', async () => {
		await open()
		const families = [...new Set(faces.map((face) => face.family))]
		expect(families.sort()).toEqual([
			'Thematiq specimen Fira Sans',
			'Thematiq specimen IBM Plex Mono',
		])
		// The real family names stay unregistered, so the page keeps its fonts.
		expect(faces.some((face) => face.family === 'Fira Sans')).toBe(false)
	})

	it('gives each face an absolute URL next to the stylesheet and keeps its descriptors', async () => {
		await open()
		const regular = faces.find(
			(face) =>
				face.family === 'Thematiq specimen Fira Sans'
				&& face.descriptors.weight === '400'
				&& face.descriptors.style === 'normal'
				&& face.descriptors.unicodeRange === undefined,
		)
		expect(regular.source).toContain(
			'url("'
				+ window.location.origin
				+ '/custom_apps/thematiq/css/systems/nldesign/fonts/fira-sans-latin-400-normal.woff2")',
		)
		expect(regular.descriptors.display).toBe('swap')
	})

	it('draws each specimen in its own face, with the family itself as a fallback', async () => {
		await open()
		expect(sample(0).style.fontFamily).toBe(
			'"Thematiq specimen Fira Sans", "Fira Sans", var(--font-face)',
		)
		expect(sample(1).style.fontFamily).toBe(
			'"Thematiq specimen IBM Plex Mono", "IBM Plex Mono", var(--font-face)',
		)
	})

	it('draws the specimens again after the library is redrawn', async () => {
		await open()
		const count = faces.length
		const library = document.getElementById('nldesign-font-library')
		library.innerHTML = row('Fira Sans')
		await flush()
		await flush()
		expect(sample(0).style.fontFamily).toBe(
			'"Thematiq specimen Fira Sans", "Fira Sans", var(--font-face)',
		)
		expect(faces).toHaveLength(count)
		expect(fetch).toHaveBeenCalledTimes(1)
	})

	it('leaves a specimen alone when the library has no faces for it', async () => {
		document.getElementById('nldesign-font-library').innerHTML =
			row('Unknown Sans')
		await open()
		expect(faces).toHaveLength(0)
		expect(sample(0).style.fontFamily).toBe('"Unknown Sans", var(--font-face)')
	})
})
