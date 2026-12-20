/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * conduction-new: a hovered notification stays readable in light and dark
 * (thematiq#3544, WCAG 2.2 SC 1.4.3). In the dark the row hovered on the light
 * cobalt-100 wash under the dark scheme's white text.
 *
 * The tokens are read from the sheets themselves: the light token file, the
 * dark token file's `body[data-theme-dark]` block, and the set's
 * token-overrides with its dark block. The hover ground is
 * `--thematiq-notification-row-hover`; on it sit the row's text
 * (`--conduction-color-text-strong`, and `--nldesign-color-text` that
 * Nextcloud's own rules paint it with), the message (`--nldesign-color-text-muted`,
 * Nextcloud's max-contrast text) and the time
 * (`--conduction-new-notification-hover-ink`).
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import postcss from 'postcss'
import { describe, it, expect } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')

const DARK_BLOCK = /body\[data-theme-dark\]|:has\(> body\[data-theme-dark\]\)/

/**
 * Custom properties of a sheet, later declarations winning.
 *
 * @param {string} file The stylesheet.
 * @param {(rule: object) => boolean} pick Which rules count.
 * @param {Record<string, string>} into The map to fill.
 * @return {Record<string, string>} The map.
 */
function collect(file, pick, into) {
	postcss.parse(read(file)).walkDecls(/^--/, (d) => {
		const rule = d.parent
		if (rule.type === 'rule' && pick(rule)) {
			into[d.prop] = d.value.trim()
		}
	})
	return into
}

const plainRoot = (rule) =>
	rule.selector.trim() === ':root' && rule.parent.type === 'root'

function lightTokens() {
	const t = collect('css/tokens/conduction-new.css', () => true, {})
	return collect('css/token-overrides/conduction-new.css', plainRoot, t)
}

function darkTokens() {
	const t = lightTokens()
	collect(
		'css/tokens/dark/conduction-new.css',
		(rule) => rule.parent.type === 'root' && DARK_BLOCK.test(rule.selector),
		t,
	)
	return collect(
		'css/token-overrides/conduction-new.css',
		(rule) => rule.parent.type === 'root' && DARK_BLOCK.test(rule.selector),
		t,
	)
}

function resolve(tokens, value, depth = 0) {
	expect(depth).toBeLessThan(20)
	const m = value.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/)
	if (!m) {
		return value
	}
	if (tokens[m[1]] !== undefined) {
		return resolve(tokens, tokens[m[1]], depth + 1)
	}
	expect(m[2], 'unresolved ' + m[1]).toBeDefined()
	return resolve(tokens, m[2].trim(), depth + 1)
}

function rgb(hex) {
	const h = hex.replace('#', '')
	const full = h.length === 3 ? h.replace(/./g, '$&$&') : h.slice(0, 6)
	return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16))
}

function luminance([r, g, b]) {
	const c = [r, g, b].map((v) => {
		const s = v / 255
		return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
	})
	return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}

function ratio(a, b) {
	const [hi, lo] = [luminance(rgb(a)), luminance(rgb(b))].sort((x, y) => y - x)
	return (hi + 0.05) / (lo + 0.05)
}

describe('conduction-new: a hovered notification stays readable (thematiq#3544)', () => {
	for (const [scheme, tokens] of [
		['light', lightTokens],
		['dark', darkTokens],
	]) {
		it(`keeps 4.5:1 for the row's text, message and time in ${scheme}`, () => {
			const t = tokens()
			const ground = resolve(t, 'var(--thematiq-notification-row-hover)')
			for (const ink of [
				'--conduction-color-text-strong',
				'--nldesign-color-text',
				'--nldesign-color-text-muted',
				'--conduction-new-notification-hover-ink',
			]) {
				const colour = resolve(t, `var(${ink})`)
				expect(
					ratio(colour, ground),
					`${ink} ${colour} on ${ground}`,
				).toBeGreaterThanOrEqual(4.5)
			}
		})
	}

	it('hovers on cobalt-700 in the dark and keeps cobalt-100 in the light', () => {
		expect(resolve(darkTokens(), 'var(--thematiq-notification-row-hover)')).toBe(
			'#152D5C',
		)
		expect(
			resolve(lightTokens(), 'var(--thematiq-notification-row-hover)'),
		).toBe('#DCE3F0')
	})

	for (const [scheme, tokens] of [
		['light', lightTokens],
		['dark', darkTokens],
	]) {
		it(`keeps 4.5:1 for a notification's action button in ${scheme}`, () => {
			const t = tokens()
			const ground = resolve(
				t,
				'var(--conduction-new-notification-action-ground)',
			)
			const ink = resolve(t, 'var(--thematiq-notification-action-ink)')
			expect(ratio(ink, ground), `${ink} on ${ground}`).toBeGreaterThanOrEqual(
				4.5,
			)
		})
	}

	it("lets the action button's label and wrapper take the button's own colour in every state (shared layer)", () => {
		const inherit = []
		postcss.parse(read('css/component-scopes.css')).walkRules((rule) => {
			const selector = rule.selector.replace(/\s+/g, ' ')
			if (
				/#notifications \.notification-actions \.button-vue/.test(selector)
				&& /\.button-vue__text/.test(selector)
			) {
				rule.walkDecls('color', (d) =>
					inherit.push([
						selector,
						d.value
							.replace(/\s+/g, ' ')
							.replace('( ', '(')
							.replace(' )', ')') + (d.important ? ' !important' : ''),
					]),
				)
			}
		})
		expect(inherit).toHaveLength(1)
		expect(inherit[0][1]).toBe('inherit !important')
		// The wrapper too: a dark wrapper colour left the hovered label at 1.62:1 in the light.
		expect(inherit[0][0]).toContain('.button-vue__wrapper')
		expect(inherit[0][0]).not.toContain(':hover')
	})

	it("colours the action button above a set's own rule for the bell's buttons (4,2,1 in conduction-new)", () => {
		const button = {}
		postcss.parse(read('css/component-scopes.css')).walkRules((rule) => {
			const selector = rule.selector.replace(/\s+/g, ' ')
			if (
				/#notifications \.notification-actions \.button-vue\.button-vue/.test(
					selector,
				)
				&& !/__text/.test(selector)
			) {
				rule.walkDecls('color', (d) => {
					button[/:hover/.test(selector) ? 'hover' : 'rest'] = [
						selector,
						d.value
							.replace(/\s+/g, ' ')
							.replace('( ', '(')
							.replace(' )', ')') + (d.important ? ' !important' : ''),
					]
				})
			}
		})
		expect(button.rest[1]).toBe(
			'var(--thematiq-notification-action-ink, var(--color-primary-element-text)) !important',
		)
		expect(button.hover[1]).toBe(
			'var(--thematiq-notification-action-hover-ink, var(--color-primary-element-text)) !important',
		)
		// Four ids: #header, two pins and #notifications, against the set's #header:not(#x) :is(#notifications) rule.
		for (const [selector] of Object.values(button)) {
			expect(selector).toContain('#header:not(#x):not(#y) #notifications')
		}
	})
})
