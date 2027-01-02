/**
 * Own token sets (the TqOwnSets board), the panel of the Theming page at
 * #own-sets. js/admin.js uploads, creates, lists and deletes the sets and
 * sends the list as `thematiq:custom-sets`; this script writes the counts,
 * the groups and scheduled switches (or "Not used") in the Used column and the
 * contrast warnings in the aside, and gives the header its Create house style
 * button.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/admin-pages-as-the-tq-boards/specs/admin-settings/spec.md
 */
;(function thematiqOwnSetsPanel() {
	/**
	 * The user's Nextcloud locale as a BCP 47 tag (en_GB -> en-GB), so dates
	 * and numbers follow the locale set in Personal settings, not the browser.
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
	var sets = null
	var switches = []
	var switchesKnown = false
	// Group names per set id; null until read.
	var groups = null
	var groupsRequest = 0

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
	 * How many token sets the page offers in all: the shipped sets in the set
	 * picker plus the own sets as last listed, so a set just made or deleted
	 * counts before the picker is redrawn.
	 *
	 * @return {number} The count.
	 */
	function total() {
		var select = document.getElementById('nldesign-token-set-select')
		if (select === null) {
			return sets !== null ? sets.length : 0
		}
		if (sets === null) {
			return select.options.length
		}
		var shipped = Array.prototype.filter.call(select.options, function (option) {
			return option.value.indexOf('custom-') !== 0
		}).length
		return shipped + sets.length
	}

	/**
	 * The header line.
	 *
	 * @return {string} The line.
	 */
	function line() {
		var own = sets !== null ? sets.length : 0
		return trn(
			'%n own set, {total} token sets in total',
			'%n own sets, {total} token sets in total',
			own,
			{ total: total() },
		)
	}

	/**
	 * Add the groups and the scheduled switches to the Used column (admin.js
	 * writes Active there), and "Not used" when the set has none of them.
	 *
	 * @return {void}
	 */
	function markScheduled() {
		document
			.querySelectorAll('.nldesign-custom-set-row[data-set-id]')
			.forEach(function (row) {
				var cell = row.querySelector('.nldesign-custom-set-used')
				if (cell === null) {
					return
				}
				var id = row.getAttribute('data-set-id')
				cell.querySelectorAll('.thematiq-own-sets-panel__use').forEach(
					function (old) {
						old.remove()
					},
				)
				var uses = (groups !== null ? groups[id] || [] : []).map(
					function (group) {
						return { text: tr('Group {group}', { group: group }) }
					},
				)
				switches
					.filter(function (entry) {
						return (
							entry.tokenSet === id
							&& (entry.status || 'planned') === 'planned'
						)
					})
					.forEach(function (entry) {
						uses.push({
							scheduled: true,
							text: tr('Scheduled for {date}', {
								date: new Date(entry.startAt).toLocaleDateString(
									userLocale(),
									{
										day: 'numeric',
										month: 'short',
										year: 'numeric',
									},
								),
							}),
						})
					})
				// Unused only once the groups and the switches are known.
				if (
					uses.length === 0
					&& cell.textContent.trim() === ''
					&& groups !== null
					&& switchesKnown
				) {
					uses.push({ text: tr('Not used') })
				}
				uses.forEach(function (use) {
					var item = document.createElement('span')
					item.className =
						'thematiq-own-sets-panel__use'
						+ (use.scheduled === true
							? ' thematiq-own-sets-panel__scheduled'
							: '')
					item.textContent =
						(cell.textContent.trim() !== '' ? ', ' : '') + use.text
					cell.appendChild(item)
				})
			})
	}

	/**
	 * Read which groups wear which set, for the Used column.
	 *
	 * @return {void}
	 */
	function loadGroups() {
		if (typeof window.fetch !== 'function' || window.OC === undefined) {
			return
		}
		var request = ++groupsRequest
		window
			.fetch(window.OC.generateUrl('/apps/thematiq/settings/group-theming'), {
				headers: { requesttoken: window.OC.requestToken },
			})
			.then(function (response) {
				// An error answer leaves groups unknown, not "no group uses it".
				if (!response.ok) {
					throw new Error('HTTP ' + response.status)
				}
				return response.json()
			})
			.then(function (data) {
				if (request !== groupsRequest) {
					return
				}
				var names = {}
				;((data && data.groups) || []).forEach(function (group) {
					names[group.id] = group.displayName || group.id
				})
				var byId = {}
				;((data && data.mapping) || []).forEach(function (entry) {
					byId[entry.tokenSet] = (byId[entry.tokenSet] || []).concat(
						names[entry.group] || entry.group,
					)
				})
				groups = byId
				markScheduled()
			})
			.catch(function (err) {
				console.error('Error loading group mappings:', err)
			})
	}

	/**
	 * Write the counts and the contrast warnings.
	 *
	 * @return {void}
	 */
	function render() {
		var list = sets || []
		showCount(list)
		showWarnings(warnedSets(list))
		markScheduled()
		refreshLead()
	}

	/**
	 * The panel's count line.
	 *
	 * @param {Array<object>} list The own sets.
	 * @return {void}
	 */
	function showCount(list) {
		var count = document.querySelector('.thematiq-own-sets-panel__count')
		if (count !== null) {
			count.textContent =
				list.length === 1
					? tr('1 own token set')
					: tr('{count} own token sets', { count: list.length })
		}
	}

	/**
	 * The sets with a warning other than "incomplete".
	 *
	 * @param {Array<object>} list The own sets.
	 * @return {Array<object>} The warned sets.
	 */
	function warnedSets(list) {
		return list.filter(function (set) {
			return (set.warnings || []).some(function (warning) {
				return warning && warning.kind !== 'incomplete'
			})
		})
	}

	/**
	 * The warning card: shown with the names of the warned sets, else hidden.
	 *
	 * @param {Array<object>} warned The warned sets.
	 * @return {void}
	 */
	function showWarnings(warned) {
		var card = document.querySelector('.thematiq-own-sets-panel__warnings')
		var text = document.querySelector('.thematiq-own-sets-panel__warning-text')
		if (card === null || text === null) {
			return
		}
		card.hidden = warned.length === 0
		text.textContent = tr(
			'{names}: a colour pair is below the WCAG AA threshold. The set works, but text on it can be hard to read.',
			{ names: setNames(warned) },
		)
	}

	/**
	 * The sets' names, or ids without a name, joined by commas.
	 *
	 * @param {Array<object>} list The sets.
	 * @return {string} The names.
	 */
	function setNames(list) {
		return list
			.map(function (set) {
				return set.name || set.id
			})
			.join(', ')
	}

	/**
	 * The lead line, when this panel is the one open.
	 *
	 * @return {void}
	 */
	function refreshLead() {
		if (
			window.ThematiqPanels === undefined
			|| window.ThematiqPanels.current() !== 'own-sets'
		) {
			return
		}
		var intro = document.querySelector('#thematiq-lead-line')
		if (intro !== null) {
			intro.textContent = line()
		}
	}

	/**
	 * The header button: to the form that starts from colours.
	 *
	 * @return {Array<HTMLElement>} The button.
	 */
	function actions() {
		var create = document.createElement('button')
		create.type = 'button'
		create.className =
			'thematiq-page-header__action thematiq-page-header__action--primary'
		create.textContent = tr('Create house style')
		create.dataset.thematiqIcon = 'plus'
		create.addEventListener('click', function () {
			var tab = document.getElementById('nldesign-create-tab-colours')
			if (tab !== null) {
				tab.click()
			}
			var name = document.getElementById('nldesign-brand-name')
			if (name !== null) {
				name.focus()
			}
		})
		return [create]
	}

	document.addEventListener('thematiq:custom-sets', function (event) {
		sets =
			event.detail && Array.isArray(event.detail.sets) === true
				? event.detail.sets
				: []
		render()
	})
	document.addEventListener('thematiq:scheduled-switches', function (event) {
		switches =
			event.detail && Array.isArray(event.detail.switches) === true
				? event.detail.switches
				: []
		switchesKnown = true
		markScheduled()
	})

	if (window.ThematiqPanels !== undefined) {
		window.ThematiqPanels.register('own-sets', {
			title: tr('Own sets and gallery'),
			intro: line,
			actions: actions,
			onOpen: function () {
				render()
				loadGroups()
			},
		})
	}
})()
