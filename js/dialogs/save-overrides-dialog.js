/**
 * Save the overrides (the TqSaveOverrides board): asked before the token
 * editor writes its changes on top of a token set. Lists each changed token
 * with what it was and what it becomes.
 *
 * js/admin.js opens it with `window.ThematiqSaveOverridesDialog.open({opener,
 * setName, changes, onConfirm})`. A change is `{name, label, was, becomes}`.
 * The "do not ask again" box carries the class `nldesign-dialog-dontask`, which
 * admin.js wires to the stored flag.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */
;(function thematiqSaveOverridesDialog() {
	var BLOCK = 'thematiq-admin-dialog'

	/**
	 * A translated string of the app, with `{name}` placeholders filled.
	 *
	 * @param {string} text The English text.
	 * @param {object} [values] The placeholders.
	 * @return {string} The text in the reader's language.
	 */
	function tr(text, values) {
		return typeof window.t === 'function'
			? window.t('thematiq', text, values)
			: text
	}

	/**
	 * Whether a value is a colour, so it gets a swatch beside it.
	 *
	 * @param {string} value The value.
	 * @return {boolean} True for a colour.
	 */
	function isColour(value) {
		if (
			typeof value !== 'string'
			|| value.trim() === ''
			|| value.indexOf('var(') !== -1
		) {
			return false
		}
		if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function') {
			return CSS.supports('color', value)
		}
		return /^#[0-9a-f]{3,8}$/i.test(value.trim())
	}

	/**
	 * The lead paragraph of the dialog.
	 *
	 * @param {Function} h The element builder of the dialog frame.
	 * @param {string} setName The token set the overrides go on top of.
	 * @return {Element} The paragraph.
	 */
	function leadParagraph(h, setName) {
		return h('p', {
			class: BLOCK + '__lead',
			text: tr(
				'They go on top of {set}. Save puts them live for everyone and writes a line in the log.',
				{ set: setName },
			),
		})
	}

	/**
	 * The cell that names a changed token.
	 *
	 * @param {Function} h The element builder of the dialog frame.
	 * @param {object} change The changed token.
	 * @return {Element} The cell.
	 */
	function tokenCell(h, change) {
		return h('span', {}, [
			h('span', {
				class: BLOCK + '__token-label',
				text: change.label || change.name,
			}),
			h('code', { text: change.name }),
		])
	}

	/**
	 * One row of the changes table: the token, its old value and its new value.
	 *
	 * @param {Function} h The element builder of the dialog frame.
	 * @param {object} frame The dialog frame.
	 * @param {object} change The changed token.
	 * @return {Array<Element>} The three cells.
	 */
	function changeRow(h, frame, change) {
		var shown = function (value) {
			return frame.value(value, { colour: isColour(value), code: true })
		}
		return [tokenCell(h, change), shown(change.was), shown(change.becomes)]
	}

	/**
	 * The body of the dialog: lead, changes table and the do-not-ask checkbox.
	 *
	 * @param {object} frame The dialog frame.
	 * @param {object} options The dialog options.
	 * @return {Array<Element>} The body elements.
	 */
	function dialogBody(frame, options) {
		var h = frame.h
		var changes = options.changes || []
		var body = [leadParagraph(h, options.setName)]
		if (changes.length > 0) {
			body.push(
				frame.table(
					[tr('Token'), tr('Was'), tr('Becomes')],
					changes.map(function (change) {
						return changeRow(h, frame, change)
					}),
				),
			)
		}
		body.push(dontAskAgain(h))
		return body
	}

	/**
	 * The checkbox that stops the dialog from asking again.
	 *
	 * @param {Function} h The element builder of the dialog frame.
	 * @return {Element} The label with the checkbox.
	 */
	function dontAskAgain(h) {
		return h('label', { class: BLOCK + '__check' }, [
			h('input', { type: 'checkbox', class: 'nldesign-dialog-dontask' }),
			h('span', {}, [
				tr('Do not ask again before saving'),
				h('span', {
					class: BLOCK + '__check-hint',
					text: tr('Can be reset below the token list.'),
				}),
			]),
		])
	}

	/**
	 * The Cancel and Save buttons of the dialog.
	 *
	 * @param {Function} onConfirm Called once the admin saves.
	 * @return {Array<object>} The action definitions.
	 */
	function dialogActions(onConfirm) {
		return [
			{
				label: tr('Cancel'),
				cancel: true,
				className: 'nldesign-dialog-cancel',
			},
			{
				label: tr('Save overrides'),
				variant: 'primary',
				// content-save, as TqSaveOverrides draws it
				icon: 'M17 3H5C3.89 3 3 3.9 3 5V19C3 20.1 3.89 21 5 21H19C20.1 21 21 20.1 21 19V7L17 3M19 19H5V5H16.17L19 7.83V19M12 12C10.34 12 9 13.34 9 15S10.34 18 12 18 15 16.66 15 15 13.66 12 12 12M6 6H15V10H6V6Z',
				className: 'nldesign-dialog-confirm',
				onClick: function (dialog) {
					dialog.close()
					onConfirm()
				},
			},
		]
	}

	/**
	 * The title of the dialog, by the number of changes.
	 *
	 * @param {number} count How many tokens change.
	 * @return {string} The title.
	 */
	function dialogTitle(count) {
		return count === 1
			? tr('Save 1 override?')
			: tr('Save {count} overrides?', { count: count })
	}

	/**
	 * What the dialog frame opens.
	 *
	 * @param {object} frame The dialog frame.
	 * @param {object} options The dialog options.
	 * @return {object} The frame's open options.
	 */
	function dialogSpec(frame, options) {
		return {
			id: 'nldesign-save-dialog-overlay',
			width: 720,
			opener: options.opener,
			focus: '.nldesign-dialog-confirm',
			eyebrow: tr('Components and tokens'),
			title: dialogTitle((options.changes || []).length),
			body: dialogBody(frame, options),
			actions: dialogActions(options.onConfirm),
		}
	}

	/**
	 * Open the dialog.
	 *
	 * @param {object} options The dialog.
	 * @param {Element} [options.opener] What gets focus back when it closes.
	 * @param {string} options.setName The token set the overrides go on top of.
	 * @param {Array<object>} options.changes The changed tokens.
	 * @param {Function} options.onConfirm Called once the admin saves.
	 * @return {object|null} The open dialog, or null without the dialog frame.
	 */
	function open(options) {
		var frame = window.ThematiqAdminDialog
		if (frame === undefined) {
			return null
		}
		return frame.open(dialogSpec(frame, options))
	}

	window.ThematiqSaveOverridesDialog = { open: open }
})()
