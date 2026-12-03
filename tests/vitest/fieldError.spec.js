/**
 * @vitest-environment jsdom
 *
 * The error state of a form field (js/lib/fieldError.js): aria-invalid, the
 * reason under the field linked through aria-describedby, cleared when the
 * field changes.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md
 */

import { beforeEach, describe, expect, it } from 'vitest'
import fieldError from '../../js/lib/fieldError.js'

describe('the error state of a field', () => {
	let field

	beforeEach(() => {
		document.body.innerHTML = `
			<div>
				<input id="end" aria-describedby="end-hint">
				<span id="end-hint">Leave empty for no end.</span>
				<p id="slot" class="thematiq-field-error" hidden></p>
			</div>
		`
		field = document.getElementById('end')
	})

	it('marks the field and puts the reason under it, read before the hint', () => {
		fieldError.show(field, 'The end must be after the start.')

		const message = document.getElementById('end-error')
		expect(field.getAttribute('aria-invalid')).toBe('true')
		expect(message.textContent).toBe('The end must be after the start.')
		expect(message.className).toBe('thematiq-field-error')
		expect(field.nextElementSibling).toBe(message)
		expect(field.getAttribute('aria-describedby')).toBe('end-error end-hint')
	})

	it('keeps one message when shown twice', () => {
		fieldError.show(field, 'First')
		fieldError.show(field, 'Second')

		expect(
			document.querySelectorAll('.thematiq-field-error:not([hidden])'),
		).toHaveLength(1)
		expect(document.getElementById('end-error').textContent).toBe('Second')
		expect(field.getAttribute('aria-describedby')).toBe('end-error end-hint')
	})

	it('clears itself when the field changes, and keeps the hint', () => {
		fieldError.show(field, 'Wrong')
		field.dispatchEvent(new Event('input'))

		expect(field.hasAttribute('aria-invalid')).toBe(false)
		expect(document.getElementById('end-error')).toBeNull()
		expect(field.getAttribute('aria-describedby')).toBe('end-hint')
	})

	it('leaves no aria-describedby behind on a field that had none', () => {
		const plain = document.createElement('input')
		plain.id = 'plain'
		document.body.appendChild(plain)
		fieldError.show(plain, 'Wrong')
		fieldError.clear(plain)

		expect(plain.hasAttribute('aria-describedby')).toBe(false)
	})

	it('writes a message about the whole form into its slot, and hides it when empty', () => {
		const slot = document.getElementById('slot')
		fieldError.showAt(slot, 'The window overlaps.')
		expect(slot.hidden).toBe(false)
		expect(slot.textContent).toBe('The window overlaps.')

		fieldError.showAt(slot, '')
		expect(slot.hidden).toBe(true)
	})
})
