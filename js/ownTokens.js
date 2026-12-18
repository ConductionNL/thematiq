/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 * SPDX-License-Identifier: EUPL-1.2
 *
 * "Your own tokens" and the deprecations list under the token editor
 * (openspec/specs/own-tokens, openspec/specs/token-deprecations). Adds, edits and removes an
 * administrator's own `--nldesign-org-*` tokens, records deprecations for any
 * thematiq token, and marks deprecated rows in the token editor with a badge.
 *
 * Vanilla JS like admin.js. The two dialogs are native `<dialog>` elements in
 * the template, opened modal, so focus stays inside and Escape closes them;
 * focus returns to the button that opened them.
 *
 * @spec openspec/specs/own-tokens/spec.md#requirement-an-administrator-edits-and-removes-own-tokens
 * @spec openspec/specs/token-deprecations/spec.md#requirement-a-passed-removal-date-is-flagged-never-acted-on
 */

;(function ownTokensModule() {
	'use strict'

	var BASE = '/apps/thematiq/settings/tokens'

	/** The section, the dialogs and the lists, found once the page is ready. */
	var el = {}

	/** The last loaded own tokens and deprecations. */
	var state = { tokens: [], deprecations: [], prefix: '--nldesign-org-' }

	/** The element that opened a dialog, so focus can go back to it. */
	var opener = null

	/**
	 * A request to the token endpoints.
	 *
	 * @param {string} method The HTTP method.
	 * @param {string} path The path under /settings/tokens.
	 * @param {object} [body] The JSON body.
	 * @return {Promise<{ok: boolean, data: object}>} The answer.
	 */
	function request(method, path, body) {
		var options = {
			method: method,
			headers: { requesttoken: OC.requestToken },
		}
		if (body !== undefined) {
			options.headers['Content-Type'] = 'application/json'
			options.body = JSON.stringify(body)
		}
		return fetch(OC.generateUrl(BASE + path), options).then(function (r) {
			return r.json().then(function (data) {
				return { ok: r.ok, data: data || {} }
			})
		})
	}

	/**
	 * Say something in the section's status region.
	 *
	 * @param {string} text The message.
	 * @return {void}
	 */
	function say(text) {
		if (el.status) {
			el.status.textContent = text
		}
	}

	/**
	 * The severity label, as text, so colour is never the only signal.
	 *
	 * @param {string} severity info, warning or critical.
	 * @return {string} The label.
	 */
	function severityLabel(severity) {
		if (severity === 'critical') {
			return t('thematiq', 'Deprecated: critical')
		}
		if (severity === 'info') {
			return t('thematiq', 'Deprecated: info')
		}
		return t('thematiq', 'Deprecated: warning')
	}

	/**
	 * A deprecation badge for a row.
	 *
	 * @param {object} record The deprecation.
	 * @return {HTMLElement} The badge.
	 */
	function badge(record) {
		var span = document.createElement('span')
		span.className =
			'nldesign-deprecation-badge nldesign-deprecation-badge--'
			+ record.severity
		var text = severityLabel(record.severity)
		if (record.due) {
			text += ', ' + t('thematiq', 'Due for removal')
		}
		span.textContent = text
		return span
	}

	/**
	 * A row's actions behind one 34 px menu button, as the TqOwnTokens board
	 * draws them. Each item keeps its own accessible name; the dialog an item
	 * opens returns the focus to the menu button, which survives a redraw by
	 * its own accessible name.
	 *
	 * @param {string} accessibleName The menu button's name.
	 * @param {Array<{label: string, name: string, run: Function}>} items The actions.
	 * @return {HTMLTableCellElement} The cell.
	 */
	function menuCell(accessibleName, items) {
		var toggle = document.createElement('button')
		toggle.type = 'button'
		toggle.className = 'thematiq-token-sets__toggle nldesign-own-token-toggle'
		toggle.setAttribute('aria-label', accessibleName)
		// The board's three dots, inline as the boards draw them.
		var ns = 'http://www.w3.org/2000/svg'
		var svg = document.createElementNS(ns, 'svg')
		svg.setAttribute('width', '18')
		svg.setAttribute('height', '18')
		svg.setAttribute('viewBox', '0 0 24 24')
		svg.setAttribute('fill', 'currentColor')
		svg.setAttribute('aria-hidden', 'true')
		var path = document.createElementNS(ns, 'path')
		path.setAttribute(
			'd',
			'M16,12A2,2 0 0,1 18,10A2,2 0 0,1 20,12A2,2 0 0,1 18,14A2,2 0 0,1 16,12M10,12A2,2 0 0,1 12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12M4,12A2,2 0 0,1 6,10A2,2 0 0,1 8,12A2,2 0 0,1 6,14A2,2 0 0,1 4,12Z',
		)
		svg.appendChild(path)
		toggle.appendChild(svg)
		toggle.setAttribute('aria-haspopup', 'menu')
		toggle.setAttribute('aria-expanded', 'false')
		var menu = document.createElement('div')
		menu.className = 'thematiq-token-sets__menu'
		menu.setAttribute('role', 'menu')
		menu.hidden = true
		function close() {
			menu.hidden = true
			toggle.setAttribute('aria-expanded', 'false')
		}
		items.forEach(function (item) {
			var b = document.createElement('button')
			b.type = 'button'
			b.className = 'thematiq-token-sets__item'
			b.setAttribute('role', 'menuitem')
			b.textContent = item.label
			b.setAttribute('aria-label', item.name)
			b.addEventListener('click', function () {
				close()
				item.run(toggle)
			})
			menu.appendChild(b)
		})
		toggle.addEventListener('click', function (event) {
			event.stopPropagation()
			var open = menu.hidden
			Array.prototype.forEach.call(
				document.querySelectorAll(
					'.nldesign-own-token-actions [role="menu"]',
				),
				function (other) {
					other.hidden = true
					other.previousSibling.setAttribute('aria-expanded', 'false')
				},
			)
			menu.hidden = !open
			toggle.setAttribute('aria-expanded', open ? 'true' : 'false')
			if (open) {
				menu.firstChild.focus()
				document.addEventListener('click', close, { once: true })
			}
		})
		menu.addEventListener('keydown', function (event) {
			if (event.key === 'Escape') {
				close()
				toggle.focus()
			}
		})
		var td = cell([toggle, menu], 'nldesign-own-token-actions')
		td.classList.add('thematiq-token-sets__actions')
		return td
	}

	/**
	 * The board's severity pill in the deprecations list: an icon and the
	 * severity in one word, in the status colour's tint.
	 *
	 * @param {object} record The deprecation.
	 * @return {HTMLElement} The pill.
	 */
	function severityPill(record) {
		var span = document.createElement('span')
		span.className =
			'nldesign-deprecation-badge nldesign-deprecation-severity nldesign-deprecation-badge--'
			+ record.severity
		var icon = document.createElement('span')
		icon.className = 'nldesign-deprecation-severity__icon'
		icon.setAttribute('aria-hidden', 'true')
		var text =
			{
				critical: t('thematiq', 'Critical'),
				info: t('thematiq', 'Info'),
			}[record.severity] || t('thematiq', 'Warning')
		if (record.due) {
			text += ', ' + t('thematiq', 'Due for removal')
		}
		span.append(icon, text)
		return span
	}

	/**
	 * The contrast hint of an own colour against the page background (WCAG AA for
	 * non-text contrast is 3:1). Empty when the colour cannot be read.
	 *
	 * @param {string} value The colour.
	 * @return {string} The hint.
	 */
	function contrastHint(value) {
		var converter = window.NldesignTokenConverter
		if (!converter) {
			return ''
		}
		var page =
			getComputedStyle(document.body)
				.getPropertyValue('--color-main-background')
				.trim() || '#ffffff'
		var colour = converter.parseColor(value)
		var background = converter.parseColor(page)
		if (colour === null || background === null) {
			return ''
		}
		var ratio = Math.round(converter.ratio(colour, background) * 100) / 100
		return ratio < 3
			? t(
					'thematiq',
					'Contrast {ratio}:1 on the page background, below 3:1.',
					{ ratio: ratio },
				)
			: t('thematiq', 'Contrast {ratio}:1 on the page background.', {
					ratio: ratio,
				})
	}

	/**
	 * A table cell.
	 *
	 * @param {Array<Node|string>} children What goes in it.
	 * @param {string} [className] Its class.
	 * @return {HTMLTableCellElement} The cell.
	 */
	function cell(children, className) {
		var td = document.createElement('td')
		if (className) {
			td.className = className
		}
		td.append.apply(td, children)
		return td
	}

	/**
	 * A row that says a list is empty.
	 *
	 * @param {string} text What it says.
	 * @return {HTMLTableRowElement} The row.
	 */
	function emptyRow(text) {
		var row = document.createElement('tr')
		var td = cell([text], 'settings-hint')
		td.colSpan = 5
		row.className = 'nldesign-own-token-empty'
		row.appendChild(td)
		return row
	}

	/**
	 * A code element.
	 *
	 * @param {string} text The code.
	 * @return {HTMLElement} The element.
	 */
	function code(text) {
		var c = document.createElement('code')
		c.textContent = text
		return c
	}

	/**
	 * The kind of a token, in words.
	 *
	 * @param {string} type color, text, duration or easing.
	 * @return {string} The kind.
	 */
	function kindLabel(type) {
		return (
			{
				color: t('thematiq', 'Colour'),
				text: t('thematiq', 'Text'),
				duration: t('thematiq', 'Duration'),
				easing: t('thematiq', 'Easing'),
			}[type] || type
		)
	}

	/**
	 * The value cell of a token: light and dark for a colour, else the value.
	 *
	 * @param {object} token The token.
	 * @return {HTMLTableCellElement} The cell.
	 */
	function valueCell(token) {
		if (token.type !== 'color') {
			return cell([code(token.value)], 'nldesign-own-token-value')
		}
		// The board: "light" and "dark" in a narrow column, each value after a
		// swatch of its colour.
		function shade(word, value) {
			var row = document.createElement('span')
			row.className = 'nldesign-own-token-shade'
			var mode = document.createElement('span')
			mode.className = 'nldesign-own-token-shade__mode'
			mode.textContent = word
			var what = document.createElement('span')
			what.className = 'nldesign-own-token-shade__value'
			if (value) {
				var swatch = document.createElement('span')
				swatch.className = 'nldesign-own-token-swatch'
				swatch.setAttribute('aria-hidden', 'true')
				swatch.style.backgroundColor = value
				what.append(swatch, code(value))
			} else {
				what.textContent = t('thematiq', 'derived from light')
			}
			row.append(mode, ' ', what)
			return row
		}
		return cell(
			[
				shade(t('thematiq', 'light'), token.value),
				shade(t('thematiq', 'dark'), token.darkValue),
			],
			'nldesign-own-token-value',
		)
	}

	/**
	 * Draw the own tokens table.
	 *
	 * @return {void}
	 */
	function renderTokens() {
		el.tokenList.textContent = ''
		document.dispatchEvent(
			new CustomEvent('thematiq:own-tokens', {
				detail: { tokens: state.tokens, deprecations: state.deprecations },
			}),
		)
		if (state.tokens.length === 0) {
			el.tokenList.appendChild(
				emptyRow(
					t(
						'thematiq',
						'No own tokens yet. Add one, then use it in custom CSS.',
					),
				),
			)
			return
		}
		state.tokens.forEach(function (token) {
			var row = document.createElement('tr')
			row.className = 'nldesign-own-token-row'
			row.setAttribute('data-own-token', token.name)

			var label = document.createElement('strong')
			label.textContent = token.label
			var nameCell = cell([label, code(token.name)], 'nldesign-own-token-text')

			var kind = document.createElement('span')
			kind.className =
				'nldesign-own-token-kind nldesign-own-token-kind--' + token.type
			kind.textContent = kindLabel(token.type)

			var about = []
			if (token.description) {
				var description = document.createElement('span')
				description.textContent = token.description
				about.push(description)
			}
			var hint = token.type === 'color' ? contrastHint(token.value) : ''
			if (hint !== '') {
				var contrast = document.createElement('span')
				contrast.className = 'nldesign-own-token-contrast'
				contrast.textContent = hint
				about.push(contrast)
			}
			if (token.deprecation) {
				about.push(badge(token.deprecation))
			}

			var actions = menuCell(
				t('thematiq', 'Actions for {name}', { name: token.name }),
				[
					{
						label: t('thematiq', 'Edit'),
						name: t('thematiq', 'Edit {name}', { name: token.name }),
						run: function (from) {
							openTokenDialog(from, token)
						},
					},
					{
						label: t('thematiq', 'Deprecate'),
						name: t('thematiq', 'Deprecate {name}', {
							name: token.name,
						}),
						run: function (from) {
							openDeprecationDialog(
								from,
								token.name,
								token.deprecation,
							)
						},
					},
					{
						label: t('thematiq', 'Remove'),
						name: t('thematiq', 'Remove {name}', { name: token.name }),
						run: function () {
							removeToken(token)
						},
					},
				],
			)

			row.append(
				nameCell,
				cell([kind]),
				valueCell(token),
				cell(about, 'nldesign-own-token-about'),
				actions,
			)
			el.tokenList.appendChild(row)
		})
	}

	/**
	 * The deprecations soonest removal first, those without a date last, then by
	 * token (TqOwnTokens draws the dated warning above the undated notice).
	 *
	 * @param {Array<object>} records The deprecations.
	 * @return {Array<object>} A sorted copy.
	 */
	function byRemovalDate(records) {
		return records.slice().sort(function (a, b) {
			var left = a.removalDate || '9999-99-99'
			var right = b.removalDate || '9999-99-99'
			if (left !== right) {
				return left < right ? -1 : 1
			}
			return String(a.token).localeCompare(String(b.token))
		})
	}

	/**
	 * Draw the deprecations table.
	 *
	 * @return {void}
	 */
	function renderDeprecations() {
		el.deprecationList.textContent = ''
		document.dispatchEvent(
			new CustomEvent('thematiq:own-tokens', {
				detail: { tokens: state.tokens, deprecations: state.deprecations },
			}),
		)
		if (state.deprecations.length === 0) {
			el.deprecationList.appendChild(
				emptyRow(t('thematiq', 'No deprecated tokens.')),
			)
			return
		}
		byRemovalDate(state.deprecations).forEach(function (record) {
			var row = document.createElement('tr')
			row.className = 'nldesign-deprecation-row'
			row.setAttribute('data-deprecated-token', record.token)

			var replacement = document.createElement('span')
			replacement.className = 'nldesign-deprecation-none'
			replacement.textContent = t('thematiq', 'None')
			if (record.replacement) {
				replacement = code(record.replacement)
			}
			// Its own line under the replacement, as TqOwnTokens draws it.
			var when = document.createElement('div')
			when.className = 'nldesign-deprecation-when'
			when.textContent =
				record.state === 'removed'
					? t('thematiq', 'Removed')
					: record.removalDate
						? t('thematiq', 'Removal date: {date}', {
								date: record.removalDate,
							})
						: t('thematiq', 'No removal date')

			var message = []
			if (record.message) {
				var text = document.createElement('span')
				text.textContent = record.message
				message.push(text)
			}
			if (record.own === false) {
				var notice = document.createElement('span')
				notice.className = 'nldesign-deprecation-detail'
				notice.textContent = t(
					'thematiq',
					'Notice only: the value comes from the token set',
				)
				message.push(notice)
			}

			var actions = menuCell(
				t('thematiq', 'Actions for the deprecation of {name}', {
					name: record.token,
				}),
				[
					{
						label: t('thematiq', 'Edit'),
						name: t('thematiq', 'Edit the deprecation of {name}', {
							name: record.token,
						}),
						run: function (from) {
							openDeprecationDialog(from, record.token, record)
						},
					},
					{
						label: t('thematiq', 'Withdraw'),
						name: t('thematiq', 'Withdraw the deprecation of {name}', {
							name: record.token,
						}),
						run: function () {
							withdraw(record.token)
						},
					},
				],
			)

			row.append(
				cell([code(record.token)]),
				cell([severityPill(record)]),
				cell([replacement, when], 'nldesign-deprecation-replacement'),
				cell(message, 'nldesign-own-token-about'),
				actions,
			)
			el.deprecationList.appendChild(row)
		})
	}

	/**
	 * Put a deprecation badge on each deprecated row of the token editor.
	 *
	 * @return {void}
	 */
	function markEditorRows() {
		var editor = document.getElementById('nldesign-token-editor')
		if (editor === null) {
			return
		}
		editor
			.querySelectorAll('.nldesign-deprecation-badge')
			.forEach(function (old) {
				old.remove()
			})
		state.deprecations.forEach(function (record) {
			var row = editor.querySelector('[data-token-row="' + record.token + '"]')
			if (row === null) {
				return
			}
			var wrap = row.querySelector('.nldesign-token-label-wrap') || row
			wrap.appendChild(badge(record))
		})
	}

	/**
	 * Give the focus back to the redrawn button that opened the last dialog. A
	 * redraw replaces the list's buttons, so the one the focus returned to is gone.
	 *
	 * @return {void}
	 */
	function refocusOpener() {
		if (opener === null || document.contains(opener) || el.section === null) {
			return
		}
		if (
			document.activeElement !== null
			&& document.activeElement !== document.body
		) {
			return
		}
		var label = opener.getAttribute('aria-label')
		var buttons = el.section.querySelectorAll('button[aria-label]')
		for (var i = 0; i < buttons.length; i++) {
			if (buttons[i].getAttribute('aria-label') === label) {
				opener = buttons[i]
				buttons[i].focus()
				return
			}
		}
	}

	/**
	 * Load both lists and draw them.
	 *
	 * @return {Promise<void>} Done.
	 */
	function load() {
		return Promise.all([request('GET', '/own'), request('GET', '/deprecations')])
			.then(function (answers) {
				state.tokens = answers[0].data.tokens || []
				state.prefix = answers[0].data.prefix || state.prefix
				state.deprecations = answers[1].data.deprecations || []
				renderTokens()
				renderDeprecations()
				markEditorRows()
				refocusOpener()
			})
			.catch(function () {
				say(t('thematiq', 'Your own tokens could not be loaded.'))
			})
	}

	/**
	 * Open a dialog modal, remembering who opened it.
	 *
	 * @param {HTMLDialogElement} dialog The dialog.
	 * @param {HTMLElement} from The element that opened it.
	 * @return {void}
	 */
	function openDialog(dialog, from) {
		opener = from
		dialog.querySelector('.nldesign-dialog-error').textContent = ''
		if (typeof dialog.showModal === 'function') {
			dialog.showModal()
		} else {
			dialog.setAttribute('open', '')
		}
		var first = dialog.querySelector('input:not([disabled]), select')
		if (first) {
			first.focus()
		}
	}

	/**
	 * Close a dialog and give focus back.
	 *
	 * @param {HTMLDialogElement} dialog The dialog.
	 * @return {void}
	 */
	function closeDialog(dialog) {
		if (typeof dialog.close === 'function') {
			dialog.close()
		} else {
			dialog.removeAttribute('open')
		}
		if (opener && typeof opener.focus === 'function') {
			opener.focus()
		}
	}

	/**
	 * Show the dark value field only for a colour.
	 *
	 * @return {void}
	 */
	function syncDarkField() {
		var form = el.tokenDialog.querySelector('form')
		var colour = form.elements.type.value === 'color'
		el.tokenDialog.querySelector('.nldesign-own-token-dark').hidden =
			colour === false
		var hint = el.tokenDialog.querySelector('.nldesign-own-token-colour-hint')
		if (hint !== null) {
			hint.hidden = colour === false
		}
	}

	/**
	 * Show how the token is used, with the name being typed.
	 *
	 * @return {void}
	 */
	function syncUsage() {
		var usage = el.tokenDialog.querySelector('.nldesign-own-token-usage')
		if (usage === null) {
			return
		}
		var form = el.tokenDialog.querySelector('form')
		var slug = form.elements.slug.value.trim() || '…'
		usage.textContent = 'background: var(' + state.prefix + slug + ');'
	}

	/**
	 * Open the add or edit dialog.
	 *
	 * @param {HTMLElement} from The button that opened it.
	 * @param {object|null} token The token to edit, or null to add one.
	 * @return {void}
	 */
	function openTokenDialog(from, token) {
		var form = el.tokenDialog.querySelector('form')
		form.reset()
		form.dataset.editing = token ? token.name : ''
		form.elements.slug.disabled = Boolean(token)
		if (token) {
			form.elements.slug.value = token.name.slice(state.prefix.length)
			form.elements.label.value = token.label
			form.elements.type.value = token.type
			form.elements.value.value = token.value
			form.elements.darkValue.value = token.darkValue || ''
			form.elements.description.value = token.description || ''
		}
		el.tokenDialog.querySelector('.nldesign-dialog-title').textContent = token
			? t('thematiq', 'Edit {name}', { name: token.name })
			: t('thematiq', 'Add a token')
		syncDarkField()
		syncUsage()
		openDialog(el.tokenDialog, from)
	}

	/**
	 * Save the add or edit dialog.
	 *
	 * @return {Promise<void>} Done.
	 */
	function saveToken() {
		var form = el.tokenDialog.querySelector('form')
		var editing = form.dataset.editing
		var body = {
			slug: form.elements.slug.value.trim(),
			label: form.elements.label.value,
			type: form.elements.type.value,
			value: form.elements.value.value,
			darkValue:
				form.elements.type.value === 'color'
					? form.elements.darkValue.value
					: '',
			description: form.elements.description.value,
		}
		var call = editing
			? request('PUT', '/own/' + encodeURIComponent(editing), body)
			: request('POST', '/own', body)
		return call.then(function (answer) {
			if (!answer.ok) {
				el.tokenDialog.querySelector('.nldesign-dialog-error').textContent =
					answer.data.error || t('thematiq', 'The token was not saved.')
				return
			}
			closeDialog(el.tokenDialog)
			say(t('thematiq', 'Token saved.'))
			return load()
		})
	}

	/**
	 * Remove an own token after confirmation, naming its deprecation in the question.
	 *
	 * @param {object} token The token.
	 * @return {Promise<void>|undefined} Done.
	 */
	function removeToken(token) {
		var question = token.deprecation
			? t(
					'thematiq',
					'Remove {name}? It is deprecated ({severity}). Its deprecation is kept, marked as removed.',
					{ name: token.name, severity: token.deprecation.severity },
				)
			: t(
					'thematiq',
					'Remove {name}? Custom CSS or apps that read it lose its value.',
					{ name: token.name },
				)
		if (window.confirm(question) !== true) {
			return undefined
		}
		return request('DELETE', '/own/' + encodeURIComponent(token.name)).then(
			function (answer) {
				say(
					answer.ok
						? t('thematiq', 'Token removed.')
						: answer.data.error
								|| t('thematiq', 'The token was not removed.'),
				)
				return load()
			},
		)
	}

	/**
	 * Open the deprecate dialog.
	 *
	 * @param {HTMLElement} from The button that opened it.
	 * @param {string} name The token, or '' to type one.
	 * @param {object|undefined} record Its deprecation, when editing.
	 * @return {void}
	 */
	function openDeprecationDialog(from, name, record) {
		var form = el.deprecationDialog.querySelector('form')
		form.reset()
		form.elements.token.value = name
		form.elements.token.disabled = name !== ''
		if (record) {
			form.elements.severity.value = record.severity
			form.elements.replacement.value = record.replacement || ''
			form.elements.removalDate.value = record.removalDate || ''
			form.elements.message.value = record.message || ''
		}
		openDialog(el.deprecationDialog, from)
	}

	/**
	 * Save the deprecate dialog.
	 *
	 * @return {Promise<void>} Done.
	 */
	function saveDeprecation() {
		var form = el.deprecationDialog.querySelector('form')
		return request('POST', '/deprecations', {
			token: form.elements.token.value.trim(),
			severity: form.elements.severity.value,
			replacement: form.elements.replacement.value.trim(),
			removalDate: form.elements.removalDate.value,
			message: form.elements.message.value,
		}).then(function (answer) {
			if (!answer.ok) {
				el.deprecationDialog.querySelector(
					'.nldesign-dialog-error',
				).textContent =
					answer.data.error
					|| t('thematiq', 'The deprecation was not saved.')
				return
			}
			closeDialog(el.deprecationDialog)
			say(t('thematiq', 'Deprecation saved.'))
			return load()
		})
	}

	/**
	 * Withdraw a deprecation.
	 *
	 * @param {string} name The token.
	 * @return {Promise<void>} Done.
	 */
	function withdraw(name) {
		return request('DELETE', '/deprecations/' + encodeURIComponent(name)).then(
			function () {
				say(t('thematiq', 'Deprecation withdrawn.'))
				return load()
			},
		)
	}

	/**
	 * Wire a dialog's form and cancel button.
	 *
	 * @param {HTMLDialogElement} dialog The dialog.
	 * @param {Function} onSubmit What a submit does.
	 * @return {void}
	 */
	function wireDialog(dialog, onSubmit) {
		dialog.querySelector('form').addEventListener('submit', function (event) {
			event.preventDefault()
			onSubmit()
		})
		dialog
			.querySelectorAll('.nldesign-dialog-cancel')
			.forEach(function (cancel) {
				cancel.addEventListener('click', function () {
					closeDialog(dialog)
				})
			})
		// After the dialog has closed: on Escape the browser hands the focus back
		// to what held it before the dialog opened (a menu item, hidden by then),
		// so the opener takes it only once the close is done.
		dialog.addEventListener('close', function () {
			if (opener && typeof opener.focus === 'function') {
				opener.focus()
			}
		})
	}

	/**
	 * Find the section and start.
	 *
	 * @return {void}
	 */
	function init() {
		el.section = document.getElementById('nldesign-own-tokens')
		if (el.section === null) {
			return
		}
		el.tokenList = document.getElementById('nldesign-own-token-list')
		el.deprecationList = document.getElementById('nldesign-deprecation-list')
		el.status = document.getElementById('nldesign-own-tokens-status')
		el.tokenDialog = document.getElementById('nldesign-own-token-dialog')
		el.deprecationDialog = document.getElementById('nldesign-deprecation-dialog')

		document
			.getElementById('nldesign-own-token-add')
			.addEventListener('click', function (event) {
				openTokenDialog(event.currentTarget, null)
			})
		document
			.getElementById('nldesign-deprecation-add')
			.addEventListener('click', function (event) {
				openDeprecationDialog(event.currentTarget, '', undefined)
			})
		el.tokenDialog
			.querySelector('select[name="type"]')
			.addEventListener('change', syncDarkField)
		el.tokenDialog
			.querySelector('input[name="slug"]')
			.addEventListener('input', syncUsage)
		wireDialog(el.tokenDialog, saveToken)
		wireDialog(el.deprecationDialog, saveDeprecation)
		document.addEventListener('thematiq:deprecations-changed', load)

		// The token editor renders after this script; badge its rows when they appear.
		var editor = document.getElementById('nldesign-token-editor')
		if (editor !== null && typeof MutationObserver === 'function') {
			new MutationObserver(function (changes) {
				var added = changes.some(function (change) {
					return Array.prototype.some.call(
						change.addedNodes,
						function (node) {
							return (
								node.nodeType === 1
								&& !node.classList.contains(
									'nldesign-deprecation-badge',
								)
							)
						},
					)
				})
				if (added) {
					markEditorRows()
				}
			}).observe(editor, { childList: true, subtree: true })
		}

		load()
	}

	if (typeof module !== 'undefined' && module.exports) {
		module.exports = { init: init, severityLabel: severityLabel }
	}

	// The playground adds and edits own tokens too; it asks this list to redraw.
	window.NldesignOwnTokens = { reload: load }

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init)
	} else {
		init()
	}
})()
