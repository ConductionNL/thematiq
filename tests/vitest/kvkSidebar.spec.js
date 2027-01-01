/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * The KVK set draws the app navigation of board kvk/Sidebar from its own
 * override file, in its own tokens.
 *
 * @spec openspec/changes/kvk-sidebar/specs/token-sets/spec.md
 */
import fs from './helpers/cssSource.js'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const sheet = read('css/token-overrides/kvk.css').replace(/\/\*[\s\S]*?\*\//g, '')

/** The declarations of the first rule whose selector contains every part. */
const block = (...parts) => {
	const rules = [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
	const rule = rules.find(([, selector]) =>
		parts.every((part) => selector.includes(part)),
	)
	expect(rule, `rule with ${parts.join(' ')}`).toBeDefined()
	return rule[2]
}

describe('the KVK sidebar', () => {
	// @spec openspec/specs/token-sets/spec.md#scenario-the-create-button-wears-the-action-colour
	it('draws the create button in the action colour, 42px', () => {
		const button = block('.app-navigation-new .button-vue')
		expect(button).toMatch(
			/background-color: var\(--nldesign-color-action\) !important;/,
		)
		expect(button).toMatch(
			/color: var\(--nldesign-color-action-text\) !important;/,
		)
		expect(button).toMatch(/height: 42px !important;/)
		expect(block('.app-navigation-new .button-vue:hover')).toMatch(
			/var\(--nldesign-color-action-hover\)/,
		)
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-the-selected-entry-has-a-straight-primary-line
	it('draws the selected entry as a light tint with a straight 3px primary line', () => {
		const entry = block(
			'.app-navigation-entry:not(.app-navigation-entry--legacy).active',
		)
		expect(entry).toMatch(
			/background-color: var\(--nldesign-color-primary-light\) !important;/,
		)
		expect(entry).toMatch(
			/box-shadow: inset 3px 0 0 var\(--nldesign-color-primary\) !important;/,
		)
		const label = block(
			'.app-navigation-entry.active',
			'.app-navigation-entry-link',
		)
		expect(label).toMatch(/color: var\(--nldesign-color-primary\) !important;/)
		expect(label).toMatch(/font-weight: 500 !important;/)
		expect(block('.app-navigation-entry.active::before')).toMatch(
			/display: none !important;/,
		)
	})

	// @spec openspec/specs/token-sets/spec.md#scenario-counts-are-the-sets-badge
	it('draws counts in the set badge colours, 22px round', () => {
		const badge = block('#app-navigation-vue .counter-bubble__counter')
		expect(badge).toMatch(
			/background-color: var\(--nldesign-component-badge-background-color\) !important;/,
		)
		expect(badge).toMatch(
			/color: var\(--nldesign-component-badge-color\) !important;/,
		)
		// The 22px round shape comes from the shared count badge flag.
		expect(read('css/token-overrides/kvk.css')).toMatch(
			/--thematiq-nav-count-badge:\s*1;/,
		)
		expect(read('css/token-overrides/kvk.css')).not.toMatch(
			/--thematiq-nav-count-radius/,
		)
	})

	it('draws section labels in 12px 500 capitals in the subtle grey', () => {
		const caption = block('.app-navigation-caption__name')
		expect(caption).toMatch(/--thematiq-nav-caption-weight: 500;/)
		expect(caption).toMatch(/--thematiq-nav-caption-tracking: 0.06em;/)
		expect(caption).toMatch(/var\(--kvk-basis-color-default-color-subtle\)/)
		// The capitals come from the shared caption flag.
		expect(read('css/token-overrides/kvk.css')).toContain(
			'--thematiq-nav-caption-capitals: 1;',
		)
	})

	it('reads tokens the set declares', () => {
		const set = read('css/tokens/kvk.css')
		for (const token of [
			'--nldesign-color-action',
			'--nldesign-color-action-hover',
			'--nldesign-color-action-text',
			'--nldesign-color-primary',
			'--nldesign-color-primary-light',
			'--nldesign-component-badge-background-color',
			'--nldesign-component-badge-color',
			'--kvk-basis-color-default-color-subtle',
		]) {
			expect(set, token).toMatch(new RegExp(`${token}:`))
		}
	})

	it('draws the column rule once and the labels 42px into the row', () => {
		// The column's inset is the shared nav-column rule; kvk sets the flag and its 22px gap.
		expect(sheet).toMatch(/--thematiq-nav-column-fixed: 1;/)
		expect(sheet).toMatch(/--thematiq-nav-column-gap: 22px;/)
		// The rule on the column's end is the shared nav-end rule; kvk sets the flag.
		expect(sheet).toMatch(/--thematiq-nav-end-rule: 1;/)
		// The entry's start inset and label size are the shared nav-link tokens.
		expect(sheet).toMatch(/--thematiq-nav-inset: 10px;/)
		expect(sheet).toMatch(/--thematiq-nav-font-size: 15px;/)
		expect(
			block(
				"[data-testid='cn-nav-settings'] > :first-child .button-vue__wrapper",
			),
		).toMatch(/gap: 11px;/)
	})
})
