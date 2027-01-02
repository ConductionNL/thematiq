/**
 * css/header-search.css: no literal colours, and the Ask AI surfaces read
 * `--thematiq-search-ask-accent`, which the zuiddrecht set sets to its purple
 * with a text colour that reaches 4.5:1 on it.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
 */

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const panel = readFileSync('css/header-search.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const zuiddrecht = readFileSync('css/tokens/zuiddrecht.css', 'utf8')

const channel = (value) => {
	const unit = value / 255
	return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
}
const luminance = (hex) => {
	const [r, g, b] = [1, 3, 5].map((at) => channel(parseInt(hex.slice(at, at + 2), 16)))
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
	const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
	return (high + 0.05) / (low + 0.05)
}

describe('the search panel colours', () => {
	it('uses no literal colour outside a var() fallback', () => {
		const withoutFallbacks = panel.replace(/var\([^)]*\)/g, 'var()')
		expect(withoutFallbacks).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/)
	})

	it('draws the Ask row and the selected Ask tab in the Ask accent', () => {
		expect(panel).toMatch(/__ask-row\s*\{[^}]*color:\s*var\(--thematiq-search-ask-accent\)/)
		expect(panel).toMatch(/__tab--ask\[aria-selected="true"\]\s*\{[^}]*background:\s*var\(--thematiq-search-ask-accent\)/)
	})

	it('lets the Ask accent default to the search accent', () => {
		expect(panel).toMatch(/--thematiq-search-ask-accent:\s*var\(--thematiq-search-accent\)/)
	})

	it('sets the zuiddrecht purple and white text on it reaches 4.5:1', () => {
		const accent = zuiddrecht.match(/--thematiq-search-ask-accent:\s*(#[0-9A-Fa-f]{6})/)[1]
		expect(accent.toLowerCase()).toBe('#5b3fa8')
		expect(contrast(accent, '#FFFFFF')).toBeGreaterThanOrEqual(4.5)
	})
})
