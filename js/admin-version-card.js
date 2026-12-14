/**
 * The version card on thematiq's Theming settings page (first-time-setup REQ-TQFS-012, board
 * TqTheming): the version rows, the first-time setup's state and detail, and Set up again,
 * Apps menu walkthrough and Help us. Set up again loads the wizard bundle and opens it with the stored
 * choices filled in; nothing changes until Apply there. Under a configuration source Set up again is
 * disabled with the note who manages the house style.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-version-card-shows-the-setup-and-runs-it-again-req-tqfs-012
 */
;(function thematiqVersionCard(win, doc) {
	var BUNDLE = 'vendor/setupWizard.js'

	/**
	 * A translated string of the app, with `{name}` placeholders filled.
	 *
	 * @param {string} text The English text.
	 * @param {object} [vars] The placeholders.
	 * @return {string} The text in the reader's language.
	 */
	function tr(text, vars) {
		if (typeof win.t === 'function') {
			// Every line goes into textContent, so a set name like 's-Hertogenbosch is not escaped.
			return win.t('thematiq', text, vars, undefined, { escape: false })
		}
		return text.replace(/{(\w+)}/g, function (match, key) {
			return vars && key in vars ? String(vars[key]) : match
		})
	}

	/**
	 * The address of a route of this app.
	 *
	 * @param {string} path The path under /apps/thematiq.
	 * @return {string} The URL.
	 */
	function url(path) {
		var OC = win.OC || {}
		return typeof OC.generateUrl === 'function'
			? OC.generateUrl('/apps/thematiq' + path)
			: '/index.php/apps/thematiq' + path
	}

	/**
	 * GET a JSON route of this app.
	 *
	 * @param {string} path The path under /apps/thematiq.
	 * @return {Promise<object|null>} The body, or null when it failed.
	 */
	function read(path) {
		return win
			.fetch(url(path), {
				headers: {
					requesttoken: (win.OC || {}).requestToken || '',
					'OCS-APIRequest': 'true',
				},
			})
			.then(function (response) {
				return response.ok ? response.json() : null
			})
			.catch(function () {
				return null
			})
	}

	/**
	 * A stored time as the board writes it: 27-11-2026, 13:52.
	 *
	 * @param {string} at An ISO time.
	 * @return {string} The date and time.
	 */
	function when(at) {
		var date = new Date(at)
		if (isNaN(date.getTime())) {
			return String(at || '')
		}
		var two = function (n) {
			return (n < 10 ? '0' : '') + n
		}
		return (
			two(date.getDate())
			+ '-'
			+ two(date.getMonth() + 1)
			+ '-'
			+ date.getFullYear()
			+ ', '
			+ two(date.getHours())
			+ ':'
			+ two(date.getMinutes())
		)
	}

	/**
	 * A set as the page names it: its name and, when it carries one, its version (the upstream
	 * package's, or its licence's), from the page's `tokenSets` state. Unknown sets keep their id.
	 *
	 * @param {string} id The set's id.
	 * @return {{name: string, version: string}} The name and version.
	 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-version-card-shows-the-setup-and-runs-it-again-req-tqfs-012
	 */
	function setNamed(id) {
		var sets = []
		try {
			sets = win.OCP.InitialState.loadState('thematiq', 'tokenSets', [])
		} catch (e) {
			sets = []
		}
		var found =
			(Array.isArray(sets) ? sets : []).filter(function (set) {
				return set && set.id === id
			})[0] || {}
		return {
			name: found.name || id || '',
			version:
				found.upstreamVersion
				|| (found.licence && found.licence.version)
				|| '',
		}
	}

	/**
	 * "Token set <name> applied", with the set's version when it has one.
	 *
	 * @param {string} id The set's id.
	 * @param {boolean} applied Whether the setup applied it (else it was set by an earlier version).
	 * @return {string} The line.
	 */
	function setLine(id, applied) {
		var set = setNamed(id)
		if (set.version !== '') {
			return applied
				? tr('Token set {set}, version {version}, applied', {
						set: set.name,
						version: set.version,
					})
				: tr('Token set {set}, version {version}', {
						set: set.name,
						version: set.version,
					})
		}
		return applied
			? tr('Token set {set} applied', { set: set.name })
			: tr('Token set {set}', { set: set.name })
	}

	/**
	 * The setup's state line and detail from the status document.
	 *
	 * @param {object} status The answer of GET /api/setup/status.
	 * @return {{state: string, detail: string}} The two lines.
	 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-version-card-shows-the-setup-and-runs-it-again-req-tqfs-012
	 */
	function describe(status) {
		var current = status.current || {}
		if (status.completed) {
			return {
				state: tr('Completed by {user} on {date}', {
					user: status.completed.by,
					date: when(status.completed.at),
				}),
				detail:
					setLine(current.tokenSet || '', true)
					+ (current.nextcloudThemeFollows
						? ' · ' + tr('Nextcloud theme kept in line')
						: ''),
			}
		}
		if (status.skipped) {
			return {
				state: tr('Skipped by {user} on {date}', {
					user: status.skipped.by,
					date: when(status.skipped.at),
				}),
				detail: '',
			}
		}
		if (status.configured) {
			return {
				state: tr('Set up by an earlier version'),
				detail: setLine(current.tokenSet || '', false),
			}
		}
		return { state: tr('Not set up yet'), detail: '' }
	}

	/**
	 * The version rows from the status document: the code's version, the version Nextcloud
	 * recorded as installed (up to date, or waiting for the upgrade) and Nextcloud's own.
	 *
	 * @param {object} status The answer of GET /api/setup/status.
	 * @return {{version: string, configured: string, nextcloud: string}} The three rows.
	 * @spec openspec/specs/admin-settings/spec.md#requirement-settings-hint-text
	 */
	function versions(status) {
		var code = status.appVersion || status.version || ''
		var installed = status.version || ''
		var configured = '-'
		if (installed !== '') {
			configured =
				installed === code
					? tr('{version}, up to date', { version: installed })
					: tr('{version}, waiting for the upgrade', {
							version: installed,
						})
		}
		return {
			version: code || '-',
			configured: configured,
			nextcloud: status.nextcloudVersion || '-',
		}
	}

	/**
	 * Load the wizard bundle once and open it with the stored choices.
	 *
	 * @param {object} status The setup status.
	 * @return {void}
	 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-version-card-shows-the-setup-and-runs-it-again-req-tqfs-012
	 */
	function setUpAgain(status) {
		if (
			win.thematiqSetupWizard
			&& typeof win.thematiqSetupWizard.open === 'function'
		) {
			win.thematiqSetupWizard.open(status)
			return
		}
		// The bundle opens itself on load unless told it is opened by hand.
		win.thematiqSetupWizardManual = true
		var script = doc.createElement('script')
		script.src =
			win.OC && typeof win.OC.filePath === 'function'
				? win.OC.filePath('thematiq', 'js', BUNDLE)
				: '/apps/thematiq/js/' + BUNDLE
		script.setAttribute('data-thematiq-setup-wizard-manual', '')
		script.addEventListener('load', function () {
			if (win.thematiqSetupWizard) {
				win.thematiqSetupWizard.open(status)
			}
		})
		doc.head.appendChild(script)
	}

	/**
	 * Enable "Apps menu walkthrough" only when the apps menu is on the page to replay it: a set without
	 * the workplace top bar loads no apps menu, so the button is marked unavailable with the note why.
	 * aria-disabled rather than disabled: the button stays reachable by keyboard and announces the note.
	 *
	 * @param {Element} card The version card.
	 * @param {HTMLButtonElement} walkthrough The button.
	 * @return {void}
	 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-version-card-shows-the-setup-and-runs-it-again-req-tqfs-012
	 */
	function offerWalkthrough(card, walkthrough) {
		var ready = typeof win.thematiqAppMenuReplay === 'function'
		var note = card.querySelector('.thematiq-version-card__walkthrough-note')
		if (note !== null) {
			note.hidden = ready
		}
		if (ready) {
			walkthrough.removeAttribute('aria-disabled')
			walkthrough.removeAttribute('aria-describedby')
			return
		}
		walkthrough.setAttribute('aria-disabled', 'true')
		if (note !== null) {
			walkthrough.setAttribute('aria-describedby', note.id)
		}
	}

	/**
	 * Fill and wire the card.
	 *
	 * @return {Promise<void>}
	 */
	function init() {
		var card = doc.getElementById('thematiq-version-card')
		if (card === null) {
			return Promise.resolve()
		}
		var setup = card.querySelector('.thematiq-version-card__setup')
		var walkthrough = card.querySelector('.thematiq-version-card__walkthrough')
		var status = null
		setup.disabled = true
		walkthrough.addEventListener('click', function () {
			// Unavailable: a no-op, the note says why.
			if (
				walkthrough.getAttribute('aria-disabled') !== 'true'
				&& typeof win.thematiqAppMenuReplay === 'function'
			) {
				win.thematiqAppMenuReplay()
			}
		})
		offerWalkthrough(card, walkthrough)
		// The apps menu script may run after this one; look again once the page is loaded.
		if (doc.readyState !== 'complete') {
			win.addEventListener('load', function () {
				offerWalkthrough(card, walkthrough)
			})
		}
		setup.addEventListener('click', function () {
			if (status !== null) {
				setUpAgain(status)
			}
		})
		return Promise.all([
			read('/api/setup/status'),
			read('/settings/config-source'),
		]).then(function (answers) {
			status = answers[0]
			var source = answers[1] || {}
			if (status === null) {
				return
			}
			var lines = describe(status)
			var rows = versions(status)
			card.querySelector('.thematiq-version-card__version').textContent =
				rows.version
			card.querySelector('.thematiq-version-card__configured').textContent =
				rows.configured
			card.querySelector('.thematiq-version-card__nextcloud').textContent =
				rows.nextcloud
			card.querySelector('.thematiq-version-card__state').textContent =
				lines.state
			card.querySelector('.thematiq-version-card__detail').textContent =
				lines.detail
			var managed = source.managed === true
			setup.disabled = managed
			card.querySelector('.thematiq-version-card__locked').hidden = !managed
		})
	}

	win.thematiqVersionCard = { describe: describe, versions: versions, init: init }
	if (doc.readyState === 'loading') {
		doc.addEventListener('DOMContentLoaded', init)
	} else {
		init()
	}
})(window, document)
