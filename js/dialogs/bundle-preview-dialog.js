/**
 * What an uploaded configuration bundle would change, asked before it is
 * applied: one line per section ("Token set: Nextcloud (Base) → Gemeente
 * Zuiddrecht", "Layout: 4 options change", "Token overrides: 3 added"), with
 * Cancel and Apply. A bundle that changes nothing says so and offers Close.
 *
 * js/admin.js opens it with `window.ThematiqBundlePreviewDialog.open({opener,
 * fileName, changes, onApply})`, where `changes` is the dry run's list
 * (lib/Service/ConfigBundleChanges.php), and sends the import itself in
 * `onApply(dialog)`.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/config-portability/spec.md#requirement-the-panel-previews-an-upload-before-it-applies
 */
;(function thematiqBundlePreviewDialog() {
	var BLOCK = 'thematiq-admin-dialog'

	/**
	 * A translated string of the app, with `{name}` placeholders filled.
	 *
	 * @param {string} text The English text.
	 * @param {object} [values] The placeholders.
	 * @return {string} The text in the reader's language.
	 */
	function tr(text, values) {
		// Neither escaped nor sanitised: every string goes in through textContent.
		return typeof window.t === 'function'
			? window.t('thematiq', text, values, undefined, {
					escape: false,
					sanitize: false,
				})
			: text
	}

	/**
	 * Each section's name, as the panel names it.
	 *
	 * @return {object} Section key to label.
	 */
	function labels() {
		return {
			toggles: tr('Display options'),
			layoutOptions: tr('Layout'),
			disabledApps: tr('Theme per app'),
			emailFooter: tr('Email footer'),
			customOverridesCss: tr('Token overrides'),
			customTokenSets: tr('Own token sets'),
			scheduledSwitches: tr('Scheduled switches'),
			ownTokens: tr('Own tokens'),
			tokenDeprecations: tr('Deprecated tokens'),
			assistantMark: tr('AI assistant'),
			documentStyle: tr('Extra footer line'),
			appBrands: tr('Brand per app'),
			appMenu: tr('App menu defaults'),
		}
	}

	// Sections of fixed settings: only their values change.
	var SETTINGS = [
		'toggles',
		'layoutOptions',
		'emailFooter',
		'assistantMark',
		'appMenu',
	]

	/**
	 * A count in words: one, or many.
	 *
	 * @param {number} count The count.
	 * @param {string} one The text for one.
	 * @param {string} many The text for any other count, with {count}.
	 * @return {string} The words.
	 */
	function count(count, one, many) {
		return count === 1 ? tr(one) : tr(many, { count: count })
	}

	/**
	 * What a section's change amounts to, in words.
	 *
	 * @param {object} change The change: `{section, added, changed, removed}`.
	 * @return {string} The words.
	 */
	function amount(change) {
		if (change.section === 'documentStyle') {
			return tr('changes')
		}
		if (SETTINGS.indexOf(change.section) !== -1) {
			return count(
				change.changed,
				'1 option changes',
				'{count} options change',
			)
		}
		var parts =
			change.section === 'disabledApps'
				? [
						[
							change.added,
							'1 app turned off',
							'{count} apps turned off',
						],
						[
							change.removed,
							'1 app turned on',
							'{count} apps turned on',
						],
					]
				: [
						[change.added, '1 added', '{count} added'],
						[change.changed, '1 changed', '{count} changed'],
						[change.removed, '1 removed', '{count} removed'],
					]
		return parts
			.filter(function (part) {
				return part[0] > 0
			})
			.map(function (part) {
				return count(part[0], part[1], part[2])
			})
			.join(', ')
	}

	/**
	 * One line per change.
	 *
	 * @param {Array<object>} changes The dry run's changes.
	 * @return {string[]} The lines.
	 */
	function lines(changes) {
		var names = labels()
		return changes.map(function (change) {
			if (change.section === 'tokenSet') {
				return tr('Token set: {from} → {to}', {
					from: change.from.name,
					to: change.to.name,
				})
			}
			return (names[change.section] || change.section) + ': ' + amount(change)
		})
	}

	/**
	 * Open the dialog.
	 *
	 * @param {object} options The dialog.
	 * @param {Element} [options.opener] What gets focus back when it closes.
	 * @param {string} options.fileName The uploaded file's name.
	 * @param {Array<object>} options.changes What applying would change; empty when nothing would.
	 * @param {Function} options.onApply Called with the open dialog when Apply is chosen; it closes the dialog.
	 * @return {object|null} The open dialog, or null without the dialog frame.
	 */
	function open(options) {
		var frame = window.ThematiqAdminDialog
		if (frame === undefined) {
			return null
		}
		var h = frame.h
		var changes = options.changes || []
		var none = changes.length === 0
		// Once Apply is sent, Escape and the close button wait for the answer.
		var applying = false
		var dialog = frame.open({
			id: 'thematiq-bundle-preview-dialog',
			opener: options.opener,
			onDismiss: function () {
				if (!applying) {
					dialog.close()
				}
			},
			eyebrow: tr('Upload configuration'),
			title: none ? tr('Nothing to change') : tr('Apply this configuration?'),
			body: none
				? [
						h('p', {
							class: BLOCK + '__lead',
							text: tr(
								'{file} holds the configuration this server already has. Nothing would change.',
								{ file: options.fileName },
							),
						}),
					]
				: [
						h('p', {
							class: BLOCK + '__lead',
							text: tr(
								'Applying {file} changes the following. Nothing changes until you choose Apply.',
								{ file: options.fileName },
							),
						}),
						frame.list(lines(changes), 'changes'),
					],
			actions: none
				? [
						{
							label: tr('Close'),
							cancel: true,
							className: 'nldesign-dialog-cancel',
						},
					]
				: [
						{
							label: tr('Cancel'),
							cancel: true,
							className: 'nldesign-dialog-cancel',
						},
						{
							label: tr('Apply'),
							variant: 'primary',
							icon: 'check',
							className: 'nldesign-dialog-confirm',
							onClick: function (handle) {
								applying = true
								options.onApply(handle)
							},
						},
					],
		})
		return dialog
	}

	window.ThematiqBundlePreviewDialog = { open: open, lines: lines }
})()
