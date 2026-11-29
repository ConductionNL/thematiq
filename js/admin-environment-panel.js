/**
 * Environment marker (the TqOmgevingsmarkering board), the panel of the
 * Theming page at #environment. The environment is read-only and the template
 * writes everything the panel says about it; this script puts the template's
 * line in the header, shows a copy of the overview's Documentation link and
 * gives the three marker previews the set's emblem, as the top bar has it.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */
;(function thematiqEnvironmentPanel() {
	/**
	 * A translated string of the app.
	 *
	 * @param {string} text The English text.
	 * @return {string} The text in the reader's language.
	 */
	function tr(text) {
		return typeof window.t === 'function' ? window.t('thematiq', text) : text
	}

	/**
	 * The set's emblem, as thematiq publishes it in the capabilities
	 * (`nldesign.logos.emblem`, the source of the top bar's brand block).
	 *
	 * @spec openspec/specs/environment-marker/spec.md
	 * @return {string} The emblem's URL, or '' when the set has none.
	 */
	function emblemUrl() {
		try {
			var capabilities =
				window.OCP && window.OCP.InitialState
					? window.OCP.InitialState.loadState('core', 'capabilities', {})
					: {}
			var logos = (capabilities && capabilities.nldesign && capabilities.nldesign.logos) || {}
			return typeof logos.emblem === 'string' ? logos.emblem : ''
		} catch (e) {
			return ''
		}
	}

	/**
	 * Draw the emblem in the marker previews, as the TqOmgevingsmarkering board
	 * does; without one they keep Nextcloud's logo.
	 *
	 * @spec openspec/specs/environment-marker/spec.md
	 * @return {void}
	 */
	function showEmblem() {
		var url = emblemUrl()
		var samples = document.querySelector('.thematiq-environment-panel__samples')
		if (url === '' || samples === null) {
			return
		}
		samples.style.setProperty(
			'--thematiq-environment-emblem',
			'url("' + url.replace(/["\\\n]/g, '') + '")',
		)
	}

	showEmblem()

	if (window.ThematiqPanels !== undefined) {
		window.ThematiqPanels.register('environment', {
			title: tr('Environment marker'),
			intro: function () {
				var line = document.querySelector(
					'.thematiq-environment-panel__line',
				)
				return line !== null ? line.textContent.trim() : ''
			},
			actions: function () {
				var docs = document.getElementById('nldesign-doc-link')
				if (docs === null) {
					return []
				}
				var link = docs.cloneNode(true)
				link.removeAttribute('id')
				return [link]
			},
		})
	}
})()
