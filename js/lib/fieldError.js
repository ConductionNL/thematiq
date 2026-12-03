/**
 * The error state of a form field, as Nextcloud's own inputs draw it.
 *
 * `window.ThematiqFieldError.show(field, message)` marks the field
 * `aria-invalid="true"` (css/admin.css draws the red border from that), puts
 * the message under it in a `.thematiq-field-error` and links it with
 * `aria-describedby`. The error clears itself when the field changes, or with
 * `clear(field)`. `showAt(slot, message)` writes a message that belongs to a
 * whole form into a slot of its own.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/admin-settings/spec.md
 */
;(function (root, factory) {
	var api = factory()
	if (typeof module !== 'undefined' && module.exports) {
		module.exports = api
	} else {
		root.ThematiqFieldError = api
	}
})(typeof window !== 'undefined' ? window : this, function () {
	'use strict'

	// The handler that clears each field's error, so it is added once and removed with it.
	var clearers = new WeakMap()

	/**
	 * The id of a field's message element.
	 *
	 * @param {HTMLElement} field The field.
	 * @return {string} The id.
	 */
	function messageId(field) {
		return (field.id || 'thematiq-field') + '-error'
	}

	/**
	 * The ids in a field's aria-describedby, without the message's.
	 *
	 * @param {HTMLElement} field The field.
	 * @return {string[]} The ids.
	 */
	function otherDescriptions(field) {
		var own = messageId(field)
		return (field.getAttribute('aria-describedby') || '')
			.split(/\s+/)
			.filter(function (id) {
				return id !== '' && id !== own
			})
	}

	/**
	 * Take the error state off a field.
	 *
	 * @param {HTMLElement|null} field The field.
	 * @return {void}
	 */
	function clear(field) {
		if (!field) {
			return
		}
		var clearer = clearers.get(field)
		if (clearer !== undefined) {
			field.removeEventListener('input', clearer)
			field.removeEventListener('change', clearer)
			clearers.delete(field)
		}
		var message = field.ownerDocument.getElementById(messageId(field))
		if (message !== null) {
			message.remove()
		}
		field.removeAttribute('aria-invalid')
		var rest = otherDescriptions(field)
		if (rest.length > 0) {
			field.setAttribute('aria-describedby', rest.join(' '))
		} else {
			field.removeAttribute('aria-describedby')
		}
	}

	/**
	 * Mark a field invalid with the reason under it, until it changes.
	 *
	 * @param {HTMLElement|null} field The field.
	 * @param {string} text The reason.
	 * @return {void}
	 */
	function show(field, text) {
		if (!field) {
			return
		}
		clear(field)
		var message = field.ownerDocument.createElement('p')
		message.id = messageId(field)
		message.className = 'thematiq-field-error'
		message.textContent = text
		field.insertAdjacentElement('afterend', message)
		field.setAttribute('aria-invalid', 'true')
		// The reason first, so it is read before the field's hint.
		field.setAttribute(
			'aria-describedby',
			[message.id].concat(otherDescriptions(field)).join(' '),
		)
		var done = function () {
			clear(field)
		}
		clearers.set(field, done)
		field.addEventListener('input', done)
		field.addEventListener('change', done)
	}

	/**
	 * Write a message about a whole form into its slot; an empty text hides it.
	 *
	 * @param {HTMLElement|null} slot The slot, a `.thematiq-field-error` element.
	 * @param {string} text The message.
	 * @return {void}
	 */
	function showAt(slot, text) {
		if (!slot) {
			return
		}
		slot.textContent = text || ''
		slot.hidden = !text
	}

	return { show: show, clear: clear, showAt: showAt }
})
