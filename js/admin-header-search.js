/**
 * Search and Ask AI block: an administrator turns the top bar search panel
 * and Ask AI on or off, writes the suggested questions and sees which AI
 * provider answers. Ask AI stays disabled, with the reason, while no provider
 * for Context Chat exists.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
 */
;(function thematiqHeaderSearchInit() {
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init)
	} else {
		init()
	}

	/**
	 * Wire the block when the page has it.
	 */
	function init() {
		var block = document.getElementById('thematiq-header-search')
		if (!block) {
			return
		}
		if (typeof window.ThematiqWhenShown !== 'function') {
			load()
			return
		}
		window.ThematiqWhenShown(block, load)
	}

	/**
	 * Load the settings and wire the buttons, once the block is shown.
	 */
	function load() {
		var save = document.getElementById('thematiq-header-search-save')
		var url = OC.generateUrl('/apps/thematiq/settings/header-search')
		var feedback = document.getElementById('thematiq-header-search-feedback')

		/**
		 * @param {string} text The words to show next to the button.
		 */
		function say(text) {
			feedback.textContent = text
		}

		/**
		 * Split a textarea into its non-empty lines.
		 *
		 * @param {string} id The textarea id.
		 * @return {string[]} The lines.
		 */
		function lines(id) {
			return document
				.getElementById(id)
				.value.split('\n')
				.map(function (line) {
					return line.trim()
				})
				.filter(function (line) {
					return line !== ''
				})
		}

		/**
		 * Fill the form from saved settings.
		 *
		 * @param {object} settings The settings from the server.
		 */
		function fill(settings) {
			document.getElementById('thematiq-header-search-enabled').checked =
				settings.enabled === true
			var ask = document.getElementById('thematiq-header-search-ask')
			ask.checked = settings.ask === true
			ask.disabled = settings.askPossible !== true
			document.getElementById('thematiq-header-search-ask-hint').textContent =
				settings.askPossible === true
					? ''
					: t(
							'thematiq',
							'Install Context Chat and an AI provider to offer Ask AI.',
						)
			document.getElementById('thematiq-header-search-suggestions-en').value =
				settings.suggestions.en.join('\n')
			document.getElementById('thematiq-header-search-suggestions-nl').value =
				settings.suggestions.nl.join('\n')
			document.getElementById('thematiq-header-search-provider').textContent =
				settings.provider
					? t(
							'thematiq',
							"Answers are written by {provider} from passages Context Chat finds in what each person can read. Questions and those passages leave this server only if that provider sends them elsewhere. Check where {provider} processes data before you turn Ask AI on. Follow-ups in the Assistant reach people's documents only when a Context Agent provider is installed.",
							{
								provider: settings.provider,
							},
						)
					: t('thematiq', 'No AI provider answers text questions yet.')
			var months = settings.feedback ? Object.keys(settings.feedback) : []
			document.getElementById('thematiq-header-search-ratings').textContent =
				months
					.slice(0, 6)
					.map(function (month) {
						return t(
							'thematiq',
							'{month}: {helpful} helpful, {notHelpful} not helpful',
							{
								month: month,
								helpful: settings.feedback[month].helpful,
								notHelpful: settings.feedback[month].notHelpful,
							},
						)
					})
					.join('. ')
		}

		fetch(url, { headers: { requesttoken: OC.requestToken } })
			.then(function (response) {
				return response.json()
			})
			.then(fill)
			.catch(function () {
				say(t('thematiq', 'The search settings could not be loaded.'))
			})

		save.addEventListener('click', function () {
			say('')
			fetch(url, {
				method: 'POST',
				headers: {
					requesttoken: OC.requestToken,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					enabled: document.getElementById(
						'thematiq-header-search-enabled',
					).checked,
					ask: document.getElementById('thematiq-header-search-ask')
						.checked,
					suggestions: {
						en: lines('thematiq-header-search-suggestions-en'),
						nl: lines('thematiq-header-search-suggestions-nl'),
					},
				}),
			})
				.then(function (response) {
					return response.json().then(function (body) {
						return { ok: response.ok, body: body }
					})
				})
				.then(function (result) {
					if (!result.ok) {
						say(
							result.body.error
								|| t(
									'thematiq',
									'The search settings could not be saved.',
								),
						)
						return
					}
					fill(result.body)
					say(t('thematiq', 'Search settings saved.'))
				})
				.catch(function () {
					say(t('thematiq', 'The search settings could not be saved.'))
				})
		})
	}
})()
