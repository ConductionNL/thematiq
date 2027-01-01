/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The App view of the admin preview is a scale model of the Nextcloud shell:
 * a header bar with the logo, the app entries and the account glyphs, and a
 * navigation of labelled entries under captions whose selected entry is
 * filled with the set's primary colour. Both read the `--prev-*` variables
 * that one write loop in js/admin.js sets on the preview, so a change of
 * token set repaints them together.
 *
 * @spec openspec/specs/admin-settings/spec.md#scenario-the-preview-shows-the-app-shell-navigation
 */
import { describe, expect, it } from 'vitest'
import fs from './helpers/cssSource.js'
import path from 'node:path'

const ROOT = path.resolve(__dirname, '..', '..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

const template = read('templates/settings/admin.php')
const css = read('css/admin.css').replace(/\/\*[\s\S]*?\*\//g, '')
const script = read('js/admin.js')

/** The markup of the App stage of the preview, up to its closing stage comment or the next stage. */
function appStage() {
	const start = template.indexOf(
		'<div class="nldesign-preview-stage" data-view="app">',
	)
	expect(start).toBeGreaterThan(-1)
	const end = template.indexOf('data-view="login"', start)
	return template.slice(start, end)
}

/** The declarations of the rule whose selector is exactly `selector`. */
function declarations(selector) {
	const out = {}
	const re = /([^{}]+)\{([^{}]*)\}/g
	let match
	while ((match = re.exec(css)) !== null) {
		if (match[1].trim().replace(/\s+/g, ' ') !== selector) {
			continue
		}
		for (const line of match[2].split(';')) {
			const at = line.indexOf(':')
			if (at > -1) {
				out[line.slice(0, at).trim()] = line
					.slice(at + 1)
					.trim()
					.replace(/\s+/g, ' ')
			}
		}
	}
	return out
}

const count = (html, needle) => html.split(needle).length - 1

describe('the admin preview shows the app shell', () => {
	it('draws a header bar with the logo, the app entries and the account glyphs', () => {
		const stage = appStage()
		const navbar = stage.slice(
			stage.indexOf('nl-mini__navbar'),
			stage.indexOf('nl-mini__body'),
		)
		expect(count(navbar, 'class="nl-mini__logo"')).toBe(1)
		expect(count(navbar, 'class="nl-mini__navitem')).toBe(3)
		expect(count(navbar, 'class="nl-mini__navglyph"')).toBe(2)
		expect(count(navbar, 'class="nl-mini__avatar"')).toBe(1)
	})

	it('draws a navigation of labelled entries under captions', () => {
		const stage = appStage()
		const nav = stage.slice(
			stage.indexOf('<nav class="nl-mini__menu">'),
			stage.indexOf('</nav>'),
		)
		expect(count(nav, 'class="nl-mini__caption"')).toBe(2)
		const labels = [
			...nav.matchAll(/<\/i><\?php p\(\$l->t\('([^']+)'\)\); \?><\/span>/g),
		].map((m) => m[1])
		expect(labels).toEqual(['Dashboard', 'Orders', 'Reports', 'Settings'])
	})

	it('fills the selected entry with the primary colour and labels it in the paired text colour', () => {
		const stage = appStage()
		expect(count(stage, 'nl-mini__menuitem nl-mini__menuitem--active')).toBe(1)
		const active = declarations('.nl-mini__menuitem--active')
		expect(active.background).toContain('var(--prev-primary)')
		expect(active.color).toBe('var(--prev-primary-text)')
	})

	it('repaints the header bar and the navigation from the same variables, written in one place', () => {
		const navbar = declarations('.nl-mini__navbar')
		expect(navbar.background).toContain('var(--prev-header-bg)')
		const menu = declarations('.nl-mini__menu')
		expect(menu.background).toBe('var(--prev-surface)')
		// One map holds the variables of both, and one loop writes them on the preview.
		const map = script.slice(
			script.indexOf('var values = {'),
			script.indexOf('// ---- write phase'),
		)
		expect(map).toContain("'--prev-header-bg'")
		expect(map).toContain("'--prev-primary'")
		expect(map).toContain("'--prev-surface'")
		const write = script.slice(script.indexOf('// ---- write phase'))
		expect(write.slice(0, 400)).toContain('Object.keys(values).forEach')
	})
})
