/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The KVK set draws launchpad's "Widgets aanpassen" button as board
 * kvk/Dashboard's bordered button, and only that button.
 *
 * @spec openspec/changes/kvk-customize-widgets-button/specs/kvk-token-set/spec.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const sheet = fs
	.readFileSync(path.join(ROOT, 'css/token-overrides/kvk.css'), 'utf8')
	.replace(/\/\*[\s\S]*?\*\//g, '')
const rules = [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({
	sel: sel.trim(),
	body,
}))

describe('the KVK Widgets aanpassen button', () => {
	it('is a bordered white 40px button with 4px corners and a 15px 500 label', () => {
		const rule = rules.find((r) =>
			r.sel.endsWith('.lp-more-menu__trigger--customize.button-vue'),
		)
		expect(rule).toBeDefined()
		expect(rule.body).toMatch(/height:\s*40px/)
		expect(rule.body).toMatch(
			/border:\s*1px solid var\(--kvk-basis-form-control-read-only-border-color\)/,
		)
		expect(rule.body).toMatch(/border-radius:\s*4px/)
		expect(rule.body).toMatch(
			/background-color:\s*var\(--color-main-background\)/,
		)
		expect(rule.body).toMatch(/font-size:\s*15px/)
		expect(rule.body).toMatch(/font-weight:\s*500/)
		expect(
			fs.readFileSync(path.join(ROOT, 'css/tokens/kvk.css'), 'utf8'),
		).toMatch(/--kvk-basis-form-control-read-only-border-color: #bebebe;/)
	})

	it('leaves the plain More button alone', () => {
		const touchingMore = rules.filter((r) =>
			r.sel.includes('lp-more-menu__trigger'),
		)
		expect(touchingMore.length).toBeGreaterThan(0)
		for (const r of touchingMore) {
			expect(r.sel).toContain('lp-more-menu__trigger--customize')
		}
	})
})
