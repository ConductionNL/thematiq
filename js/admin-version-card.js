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
	 * A number with a leading zero below ten.
	 *
	 * @param {number} n The number.
	 * @return {string} The two-digit text.
	 */
	function pad2(n) {
		return (n < 10 ? '0' : '') + n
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
		var day = [
			pad2(date.getDate()),
			pad2(date.getMonth() + 1),
			date.getFullYear(),
		]
		var time = [pad2(date.getHours()), pad2(date.getMinutes())]
		return day.join('-') + ', ' + time.join(':')
	}

	/**
	 * The token sets of the page's state, or an empty list when it carries none.
	 *
	 * @return {Array<object>} The sets.
	 */
	function loadSets() {
		try {
			var sets = win.OCP.InitialState.loadState('thematiq', 'tokenSets', [])
			return Array.isArray(sets) ? sets : []
		} catch (e) {
			return []
		}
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
		var found = storedSet(id)
		return { name: found.name || id || '', version: setVersion(found) }
	}

	/**
	 * The set with this id in the page's `tokenSets` state, or an empty object.
	 *
	 * @param {string} id The set's id.
	 * @return {object} The set.
	 */
	function storedSet(id) {
		return (
			loadSets().filter(function (set) {
				return set && set.id === id
			})[0] || {}
		)
	}

	/**
	 * A set's version: the upstream package's, else its licence's, else ''.
	 *
	 * @param {object} set The set.
	 * @return {string} The version.
	 */
	function setVersion(set) {
		return set.upstreamVersion || (set.licence && set.licence.version) || ''
	}

	/**
	 * The line of a set that carries a version.
	 *
	 * @param {{name: string, version: string}} set The set.
	 * @param {boolean} applied Whether the setup applied it.
	 * @return {string} The line.
	 */
	function versionedSetLine(set, applied) {
		var values = { set: set.name, version: set.version }
		return applied
			? tr('Token set {set}, version {version}, applied', values)
			: tr('Token set {set}, version {version}', values)
	}

	/**
	 * The line of a set without a version.
	 *
	 * @param {{name: string}} set The set.
	 * @param {boolean} applied Whether the setup applied it.
	 * @return {string} The line.
	 */
	function plainSetLine(set, applied) {
		return applied
			? tr('Token set {set} applied', { set: set.name })
			: tr('Token set {set}', { set: set.name })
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
		return set.version !== ''
			? versionedSetLine(set, applied)
			: plainSetLine(set, applied)
	}

	/**
	 * The state line and detail of a setup that was completed.
	 *
	 * @param {object} status The answer of GET /api/setup/status.
	 * @return {{state: string, detail: string}} The two lines.
	 */
	function completedState(status) {
		var current = status.current || {}
		var follows = current.nextcloudThemeFollows
			? ' · ' + tr('Nextcloud theme kept in line')
			: ''
		return {
			state: tr('Completed by {user} on {date}', {
				user: status.completed.by,
				date: when(status.completed.at),
			}),
			detail: setLine(current.tokenSet || '', true) + follows,
		}
	}

	/**
	 * The setup's state line and detail from the status document.
	 *
	 * @param {object} status The answer of GET /api/setup/status.
	 * @return {{state: string, detail: string}} The two lines.
	 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-version-card-shows-the-setup-and-runs-it-again-req-tqfs-012
	 */
	function describe(status) {
		if (status.completed) {
			return completedState(status)
		}
		if (status.skipped) {
			return { state: skippedLine(status.skipped), detail: '' }
		}
		if (status.configured) {
			return configuredState(status)
		}
		return { state: tr('Not set up yet'), detail: '' }
	}

	/**
	 * The lines of a setup an earlier version made.
	 *
	 * @param {object} status The answer of GET /api/setup/status.
	 * @return {{state: string, detail: string}} The two lines.
	 */
	function configuredState(status) {
		return {
			state: tr('Set up by an earlier version'),
			detail: setLine((status.current || {}).tokenSet || '', false),
		}
	}

	/**
	 * The state line of a setup that was skipped.
	 *
	 * @param {{by: string, at: string}} skipped Who skipped it and when.
	 * @return {string} The line.
	 */
	function skippedLine(skipped) {
		return tr('Skipped by {user} on {date}', {
			user: skipped.by,
			date: when(skipped.at),
		})
	}

	/**
	 * How the recorded version reads against the code's version.
	 *
	 * @param {string} installed The version Nextcloud recorded.
	 * @param {string} code The version of the code.
	 * @return {string} The label, or "-" without a recorded version.
	 */
	function installedLabel(installed, code) {
		if (installed === '') {
			return '-'
		}
		return installed === code
			? tr('{version}, up to date', { version: installed })
			: tr('{version}, waiting for the upgrade', { version: installed })
	}

	/**
	 * The version of the code, or the recorded one when the status has none, or ''.
	 *
	 * @param {object} status The answer of GET /api/setup/status.
	 * @return {string} The version.
	 */
	function codeVersion(status) {
		return status.appVersion || status.version || ''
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
		var code = codeVersion(status)
		var installed = status.version || ''
		return {
			version: code || '-',
			configured: installedLabel(installed, code),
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
		loadWizardBundle(status)
	}

	/**
	 * Load the wizard bundle by hand and open it once it has loaded.
	 *
	 * @param {object} status The setup status.
	 * @return {void}
	 */
	function loadWizardBundle(status) {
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
		markWalkthrough(walkthrough, ready ? null : note, ready)
	}

	/**
	 * Mark the button usable, or unavailable and described by the note.
	 *
	 * @param {HTMLButtonElement} walkthrough The button.
	 * @param {Element|null} note The note that says why, when unavailable.
	 * @param {boolean} ready Whether the walkthrough can run.
	 * @return {void}
	 */
	function markWalkthrough(walkthrough, note, ready) {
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
		var loaded = { status: null }
		setup.disabled = true
		wireWalkthrough(card)
		setup.addEventListener('click', function () {
			if (loaded.status !== null) {
				setUpAgain(loaded.status)
			}
		})
		return Promise.all([
			read('/api/setup/status'),
			read('/settings/config-source'),
		]).then(function (answers) {
			loaded.status = answers[0]
			if (loaded.status !== null) {
				fillCard(card, loaded.status, answers[1] || {})
			}
		})
	}

	/**
	 * Wire the walkthrough button, and offer it again once the page is loaded,
	 * because the apps menu script may run after this one.
	 *
	 * @param {Element} card The version card.
	 * @return {void}
	 */
	function wireWalkthrough(card) {
		var walkthrough = card.querySelector('.thematiq-version-card__walkthrough')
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
		if (doc.readyState !== 'complete') {
			win.addEventListener('load', function () {
				offerWalkthrough(card, walkthrough)
			})
		}
	}

	/**
	 * Write the version rows and the setup's lines into the card, and lock
	 * the setup button when the configuration is managed elsewhere.
	 *
	 * @param {Element} card The version card.
	 * @param {object} status The answer of GET /api/setup/status.
	 * @param {object} source The answer of GET /settings/config-source.
	 * @return {void}
	 */
	function fillCard(card, status, source) {
		var lines = describe(status)
		var rows = versions(status)
		var texts = {
			version: rows.version,
			configured: rows.configured,
			nextcloud: rows.nextcloud,
			state: lines.state,
			detail: lines.detail,
		}
		Object.keys(texts).forEach(function (part) {
			card.querySelector('.thematiq-version-card__' + part).textContent =
				texts[part]
		})
		var managed = source.managed === true
		card.querySelector('.thematiq-version-card__setup').disabled = managed
		card.querySelector('.thematiq-version-card__locked').hidden = !managed
	}

	win.thematiqVersionCard = { describe: describe, versions: versions, init: init }
	if (doc.readyState === 'loading') {
		doc.addEventListener('DOMContentLoaded', init)
	} else {
		init()
	}
})(window, document)
