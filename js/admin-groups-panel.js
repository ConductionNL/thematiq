/**
 * House style per group (the TqGroups board), the panel of the Theming page
 * at #groups. js/admin.js loads, edits and saves the mapping and sends the rows
 * as `thematiq:group-theming` whenever it draws them; this script writes the
 * counts in the header, above the delegated card and in the aside, names the
 * default token set, writes the latest group theme change from the log (read
 * when the panel opens or the mapping is saved, and from
 * `thematiq:audit-rendered`) into the Last change card and gives the header
 * its Add connection button.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */
;(function thematiqGroupsPanel() {
	var rows = []

	/**
	 * A translated string of the app.
	 *
	 * @param {string} text The English text.
	 * @param {object} [vars] The placeholders.
	 * @return {string} The text in the reader's language.
	 */
	function tr(text, vars) {
		if (typeof window.t === 'function') {
			return window.t('thematiq', text, vars, undefined, { escape: false })
		}
		return Object.keys(vars || {}).reduce(function (acc, key) {
			return acc.replace('{' + key + '}', vars[key])
		}, text)
	}

	/**
	 * A translated string with a singular and a plural form, by Nextcloud's `n()`.
	 *
	 * @param {string} singular The English text for one, with %n.
	 * @param {string} plural The English text for more, with %n.
	 * @param {number} count The number that picks the form.
	 * @param {object} [vars] The other placeholders.
	 * @return {string} The text in the reader's language.
	 */
	function trn(singular, plural, count, vars) {
		if (typeof window.n === 'function') {
			return window.n('thematiq', singular, plural, count, vars, {
				escape: false,
			})
		}
		return tr(count === 1 ? singular : plural, vars).replace('%n', count)
	}

	/**
	 * How many rows are delegated.
	 *
	 * @return {number} The count.
	 */
	function delegated() {
		return rows.filter(function (row) {
			return row.delegated === true
		}).length
	}

	/**
	 * The header line.
	 *
	 * @return {string} The line.
	 */
	function line() {
		return trn(
			'%n group linked, {delegated} with delegated choice',
			'%n groups linked, {delegated} with delegated choice',
			rows.length,
			{ delegated: delegated() },
		)
	}

	/**
	 * Write the counts and the default token set.
	 *
	 * @return {void}
	 */
	function render() {
		var set = function (selector, text) {
			var el = document.querySelector(selector)
			if (el !== null) {
				el.textContent = text
			}
		}
		set(
			'.thematiq-groups-panel__delegated',
			tr('{delegated} of {linked} groups choose themselves', {
				linked: rows.length,
				delegated: delegated(),
			}),
		)
		set('.thematiq-groups-panel__linked', String(rows.length))
		set('.thematiq-groups-panel__delegated-count', String(delegated()))
		var select = document.getElementById('nldesign-token-set-select')
		if (select !== null && select.selectedIndex >= 0) {
			set(
				'.thematiq-groups-panel__default',
				select.options[select.selectedIndex].textContent.trim(),
			)
		}
		if (
			window.ThematiqPanels !== undefined
			&& window.ThematiqPanels.current() === 'groups'
		) {
			set('#thematiq-lead-line', line())
		}
	}

	/**
	 * The header button: a new row, as the card's own button adds it.
	 *
	 * @return {Array<HTMLElement>} The button.
	 */
	function actions() {
		var add = document.createElement('button')
		add.type = 'button'
		add.className =
			'thematiq-page-header__action thematiq-page-header__action--primary'
		add.textContent = tr('Add connection')
		add.dataset.thematiqIcon = 'plus'
		add.addEventListener('click', function () {
			var own = document.getElementById('nldesign-group-theming-add')
			if (own !== null) {
				own.click()
			}
		})
		return [add]
	}

	/**
	 * The user's Nextcloud locale as a BCP 47 tag (en_GB -> en-GB).
	 *
	 * @return {string|undefined} The tag; undefined lets the browser decide.
	 */
	function userLocale() {
		var root = document.documentElement
		var tag = (root.getAttribute('data-locale') || root.lang || '')
			.replace(/@.*/, '')
			.replace(/_/g, '-')
		try {
			return tag !== '' ? Intl.getCanonicalLocales(tag)[0] : undefined
		} catch (e) {
			return undefined
		}
	}

	/**
	 * A token set's name as the set picker shows it; the id when it is not listed.
	 *
	 * @param {string} id The set id.
	 * @return {string} The name.
	 */
	function setName(id) {
		var select = document.getElementById('nldesign-token-set-select')
		if (select !== null) {
			for (var i = 0; i < select.options.length; i++) {
				if (select.options[i].value === id) {
					return select.options[i].textContent.trim()
				}
			}
		}
		return String(id || '')
	}

	/**
	 * Whether a log entry changed a group's theme: an administrator's save of
	 * the mapping, or a sub-admin's choice for a delegated group.
	 *
	 * @param {object} entry The log entry.
	 * @return {boolean} True for a group theme change.
	 */
	function isGroupChange(entry) {
		return (
			entry.action === 'group_theming_changed'
			|| (entry.action === 'token_set_changed' && entry.delegated === true)
		)
	}

	/**
	 * The Last change card's sentence for an entry.
	 *
	 * @param {object} entry The latest group theme change.
	 * @return {string} The sentence.
	 */
	function lastChange(entry) {
		var moment = new Date(String(entry.ts || ''))
		var when = ''
		if (!isNaN(moment.getTime())) {
			when =
				tr('{date}, {time}.', {
					date: moment.toLocaleDateString(userLocale(), {
						day: 'numeric',
						month: 'short',
						year: 'numeric',
					}),
					time: moment.toLocaleTimeString(userLocale(), {
						hour: '2-digit',
						minute: '2-digit',
					}),
				}) + ' '
		}
		if (entry.delegated === true) {
			return (
				when
				+ tr(
					'Group theme changed by sub-admin {actor}: {group} from {old} to {new}.',
					{
						actor: String(entry.actor || ''),
						group: String(entry.group || ''),
						old: setName(entry.old),
						new: setName(entry.new),
					},
				)
			)
		}
		return (
			when
			+ tr('Group themes changed by {actor}.', {
				actor: String(entry.actor || ''),
			})
		)
	}

	/**
	 * Write the latest group theme change of the log, newest first, into the
	 * Last change card; without one the card keeps its text.
	 *
	 * @param {Array<object>} entries The log entries.
	 * @return {void}
	 */
	function showLastChange(entries) {
		var latest = entries.filter(isGroupChange)[0]
		var card = document.querySelector('.thematiq-groups-panel__last-change')
		if (card !== null && latest !== undefined) {
			card.textContent = lastChange(latest)
		}
	}

	var lastChangeRequest = 0

	/**
	 * Read the log for the Last change card, so it does not wait for the
	 * Changes tab. Only the latest request writes the card.
	 *
	 * @return {void}
	 */
	function loadLastChange() {
		if (typeof window.fetch !== 'function' || window.OC === undefined) {
			return
		}
		var request = ++lastChangeRequest
		window
			.fetch(
				window.OC.generateUrl('/apps/thematiq/settings/audit?limit=200'),
				{
					headers: { requesttoken: window.OC.requestToken },
				},
			)
			.then(function (response) {
				if (!response.ok) {
					throw new Error('HTTP ' + response.status)
				}
				return response.json()
			})
			.then(function (data) {
				if (request === lastChangeRequest) {
					showLastChange((data && data.entries) || [])
				}
			})
			.catch(function (err) {
				console.error('Error loading the last group theme change:', err)
			})
	}

	document.addEventListener('thematiq:audit-rendered', function (event) {
		showLastChange(
			event.detail && Array.isArray(event.detail.entries) === true
				? event.detail.entries
				: [],
		)
	})

	document.addEventListener('thematiq:group-theming', function (event) {
		// A row being added counts once it is saved, as TqGroups draws.
		rows =
			event.detail && Array.isArray(event.detail.rows) === true
				? event.detail.rows.filter(function (row) {
						return row.isNew !== true
					})
				: []
		render()
	})
	// admin.js sends this when the mapping is saved, which logs a change.
	document.addEventListener('thematiq:group-theming-saved', loadLastChange)
	document.addEventListener('change', function (event) {
		if (
			event.target !== null
			&& event.target.getAttribute('data-field') === 'delegated'
		) {
			render()
		}
	})

	if (window.ThematiqPanels !== undefined) {
		window.ThematiqPanels.register('groups', {
			title: tr('House style per group'),
			crumb: tr('Groups'),
			intro: line,
			actions: actions,
			onOpen: function () {
				render()
				loadLastChange()
			},
		})
	}
})()
