/**
 * The setup wizard's stylesheet (src/setupWizard.css): the rules that fix how the steps look without
 * a house style, read straight from the file.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/first-time-setup/spec.md
 */

import { readFileSync } from './helpers/cssSource.js'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const CSS = readFileSync(
	fileURLToPath(new URL('../../src/setupWizard.css', import.meta.url)),
	'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '')

/**
 * The declarations of the rule with exactly this selector, joined.
 *
 * @param {string} selector The selector as written.
 * @return {string} The declarations, '' when there is no such rule.
 */
function rule(selector) {
	return CSS.split('}')
		.map((block) => block.split('{'))
		.filter(
			([head]) =>
				head !== undefined
				&& head
					.split(',')
					.map((part) => part.trim())
					.includes(selector),
		)
		.map(([, body]) => body.trim())
		.join(' ')
}

describe('the setup wizard stylesheet', () => {
	it("draws the done step's checks in the solid success green, which a house style maps to its own (#2486)", () => {
		expect(rule('.tq-setup__part--ok .tq-setup__icon')).toContain(
			'color: var(--color-element-success, var(--color-success))',
		)
		// The banner's icon takes the banner's text colour, which reads on its tint.
		expect(rule('.tq-setup__applied .tq-setup__icon')).toContain(
			'color: var(--color-success-text)',
		)
		expect(rule('.tq-setup__applied')).toContain(
			'color: var(--color-success-text)',
		)
	})

	it('shows the hand over the whole of a card, not only over its radio (#2498)', () => {
		expect(rule('.tq-setup__card')).toContain('cursor: pointer')
		expect(rule('.tq-setup__card *')).toContain('cursor: inherit')
	})

	it('lines up the switch cards at the top and writes the section labels in sentence case (#2500)', () => {
		expect(rule('.tq-setup__switch-card')).toContain('align-items: flex-start')
		expect(rule('.tq-setup__section')).not.toContain('uppercase')
		expect(rule('.tq-setup__section')).toContain('font-weight: 600')
		expect(rule('.tq-setup__label')).toContain('font-weight: 600')
	})

	it('gives the six step labels room, and wraps one rather than cutting it off (#2487)', () => {
		expect(rule('.modal-mask.cn-dialog-board:has(.tq-setup__step)')).toContain(
			'--cn-dialog-width: 880px !important',
		)
		const label = rule(
			'.cn-dialog-board:has(.tq-setup__step) .cn-stepper--board .cn-stepper__label',
		)
		expect(label).toContain('white-space: normal')
		expect(label).toContain('text-overflow: clip')
		expect(
			rule(
				'.cn-dialog-board:has(.tq-setup__step) .cn-stepper--board .cn-stepper__item',
			),
		).toContain('min-width: auto')
		expect(
			rule(
				'.cn-dialog-board:has(.tq-setup__step) .cn-stepper--board .cn-stepper__connector',
			),
		).toContain('flex: 1 100 8px')
	})

	it('draws a passed-over theme step as skipped in the rail, without "completed" (#2493)', () => {
		const item =
			".cn-dialog-board:has(.tq-setup__step[data-tq-theme-skipped]) .cn-stepper__item[data-step-id='nextcloud-theme']"
		expect(rule(item + ' .cn-stepper__dot')).toContain('dashed')
		// The label itself says "skipped" (setupWizardSteps.spec.js); no strike-through.
		expect(rule(item + ' .cn-stepper__label')).not.toContain('line-through')
		expect(rule(item + ' .cn-stepper__sr')).toContain('display: none')
	})
})
