/**
 * House styles of other organisations: every shipped token set whose licence
 * limits its use to its owner, with the warning, the licence text and the
 * confirmation an administrator gives before the set can be applied.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-set-licences/spec.md
 */
;(function thematiqSetLicenceInit() {
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqSetLicenceMain)
	} else {
		thematiqSetLicenceMain()
	}

	/**
	 * Load the block and wire it.
	 *
	 * @return {Promise|undefined} The request.
	 */
	function thematiqSetLicenceMain() {
		var block = document.getElementById('nldesign-set-licences')
		var list = document.getElementById('nldesign-set-licences-list')
		var awaiting = document.getElementById('nldesign-set-licences-awaiting')
		var hint = document.getElementById('nldesign-set-licence-hint')
		var select = document.getElementById('nldesign-token-set-select')
		var search = document.getElementById('nldesign-set-licences-search')
		var scroll = document.getElementById('nldesign-set-licences-scroll')
		var empty = document.getElementById('nldesign-set-licences-empty')
		var count = document.getElementById('nldesign-set-licences-count')
		if (!block || !list || typeof OC === 'undefined') {
			return undefined
		}
		var base = OC.generateUrl('/apps/thematiq/settings/tokensets')
		var state = { sets: [], awaiting: [], rows: [] }

		function request(url, options) {
			options = options || {}
			options.headers = Object.assign(
				{ requesttoken: OC.requestToken },
				options.headers || {},
			)
			return fetch(url, options).then(function (res) {
				return res.json().then(function (body) {
					return { ok: res.ok, status: res.status, body: body }
				})
			})
		}

		function el(tag, className, text) {
			var node = document.createElement(tag)
			if (className) {
				node.className = className
			}
			if (text !== undefined) {
				node.textContent = text
			}
			return node
		}

		function fill(text, params) {
			return Object.keys(params).reduce(function (acc, key) {
				return acc.replace('{' + key + '}', params[key])
			}, text)
		}

		function placeName(place) {
			if (place.kind === 'instance') {
				return t('thematiq', 'the whole instance')
			}
			if (place.kind === 'group') {
				return fill(t('thematiq', 'group {id}'), { id: place.id })
			}
			if (place.kind === 'app') {
				return fill(t('thematiq', 'app {id}'), { id: place.id })
			}
			return t('thematiq', 'a planned switch')
		}

		function confirmedText(set) {
			return fill(t('thematiq', 'Confirmed by {uid} on {date}'), {
				uid: set.confirmation.uid,
				date: new Date(set.confirmation.at).toLocaleString(),
			})
		}

		// Case and accents do not count, so "fryslan" finds Súdwest-Fryslân.
		function normalise(text) {
			return String(text)
				.normalize('NFD')
				.replace(/[\u0300-\u036f]/g, '')
				.toLowerCase()
				.trim()
		}

		function loadText(set, target) {
			if (target.dataset.loaded === '1') {
				return undefined
			}
			target.dataset.loaded = '1'
			return request(
				base + '/' + encodeURIComponent(set.id) + '/licence',
			).then(function (res) {
				target.textContent =
					res.ok && res.body.text
						? res.body.text
						: t(
								'thematiq',
								'This house style ships without a licence text.',
							)
			})
		}

		// POST records the confirmation, DELETE withdraws it.
		function sendConfirmation(set, options) {
			return request(
				base + '/' + encodeURIComponent(set.id) + '/licence/confirmation',
				options,
			)
		}

		// A saved change reloads the list with the set's row open; a refusal says why.
		function afterConfirmation(set, feedback, refusal) {
			return function (res) {
				var text = refusal(res)
				if (text) {
					feedback.textContent = text
					return undefined
				}
				return load(set.id)
			}
		}

		function confirmStatement(check, id) {
			var label = el(
				'label',
				'',
				t(
					'thematiq',
					'We are this organisation, or we have its permission to use this house style.',
				),
			)
			label.htmlFor = id
			var statement = el('p', 'nldesign-set-licence-statement')
			statement.appendChild(check)
			statement.appendChild(label)
			return statement
		}

		function confirmRefusal(res) {
			return res.ok
				? ''
				: t('thematiq', 'The confirmation was not saved. Try again.')
		}

		function confirmButton(set, check, feedback) {
			var button = el('button', 'button primary', t('thematiq', 'Confirm'))
			button.type = 'button'
			button.disabled = true
			check.addEventListener('change', function () {
				button.disabled = !check.checked
			})
			button.addEventListener('click', function () {
				sendConfirmation(set, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ confirmed: check.checked }),
				}).then(afterConfirmation(set, feedback, confirmRefusal))
			})
			return button
		}

		function confirmControls(set, feedback) {
			var wrap = el('div', 'nldesign-set-licence-confirm')
			var id = 'nldesign-set-licence-check-' + set.id
			var check = el('input')
			check.type = 'checkbox'
			check.id = id
			wrap.appendChild(confirmStatement(check, id))
			wrap.appendChild(auditHint())
			wrap.appendChild(confirmButton(set, check, feedback))
			return wrap
		}

		function auditHint() {
			return el(
				'p',
				'settings-hint',
				t(
					'thematiq',
					'Your name and the time are recorded in the audit log.',
				),
			)
		}

		// 409: the set is still applied somewhere, named in `appliedIn`.
		function withdrawRefusal(res) {
			if (res.status === 409) {
				return fill(
					t(
						'thematiq',
						'This house style is still in use. Choose another one there first: {places}.',
					),
					{ places: (res.body.appliedIn || []).map(placeName).join(', ') },
				)
			}
			return res.ok
				? ''
				: t('thematiq', 'The confirmation was not withdrawn. Try again.')
		}

		function withdrawControls(set, feedback) {
			var button = el(
				'button',
				'button',
				t('thematiq', 'Withdraw confirmation'),
			)
			button.type = 'button'
			button.addEventListener('click', function () {
				sendConfirmation(set, { method: 'DELETE' }).then(
					afterConfirmation(set, feedback, withdrawRefusal),
				)
			})
			return button
		}

		// The status in the pills of the Token sets table.
		function rowSummary(set) {
			var summary = el('summary', 'nldesign-set-licence-summary')
			summary.appendChild(el('strong', 'nldesign-set-licence-name', set.name))
			summary.appendChild(statusPill(set))
			return summary
		}

		function statusPill(set) {
			return el(
				'span',
				'nldesign-set-licence-status thematiq-token-sets__pill '
					+ (set.confirmation
						? 'thematiq-token-sets__pill--active'
						: 'thematiq-token-sets__pill--licence'),
				set.confirmation
					? t('thematiq', 'Confirmed')
					: t('thematiq', 'Not confirmed'),
			)
		}

		// `fill` replaces the first {holder}, the `replace` the second.
		function warningText(holder) {
			return fill(
				t(
					'thematiq',
					'This house style belongs to {holder}. Its licence allows use only by {holder}, or with its permission.',
				),
				{ holder: holder },
			).replace('{holder}', holder)
		}

		function licenceWarning(set) {
			var warning = el(
				'p',
				'nldesign-set-licence-warning',
				warningText(set.licence.holder || set.name),
			)
			warning.setAttribute('role', 'note')
			return warning
		}

		function licenceSource(set) {
			return el(
				'p',
				'settings-hint',
				fill(t('thematiq', 'Source: {package} {version}'), {
					package: set.licence.package,
					version: set.licence.version,
				}),
			)
		}

		// The warning, the source and the (empty) licence text; the text element.
		function appendLicence(body, set) {
			body.appendChild(licenceWarning(set))
			body.appendChild(licenceSource(set))
			body.appendChild(el('h4', '', t('thematiq', 'Licence text')))
			var text = el('pre', 'nldesign-set-licence-text')
			body.appendChild(text)
			return text
		}

		// The confirmation, or the controls to give or withdraw it, and their feedback line.
		function appendConfirmation(body, set) {
			var feedback = el('p', 'nldesign-set-licence-feedback')
			feedback.setAttribute('role', 'status')
			if (set.confirmation) {
				body.appendChild(el('p', 'settings-hint', confirmedText(set)))
			}
			body.appendChild(
				set.confirmation
					? withdrawControls(set, feedback)
					: confirmControls(set, feedback),
			)
			body.appendChild(feedback)
		}

		// Opening a row fetches its licence text once and brings it into view.
		function watchToggle(details, set, text) {
			details.addEventListener('toggle', function () {
				fitOpen()
				if (!details.open) {
					return
				}
				Promise.resolve(loadText(set, text)).then(fitOpen)
				if (typeof details.scrollIntoView === 'function') {
					details.scrollIntoView({ block: 'nearest' })
				}
			})
		}

		function row(set, openId) {
			var details = el('details', 'nldesign-set-licence')
			details.id = 'nldesign-set-licence-' + set.id
			details.open = set.id === openId
			details.appendChild(rowSummary(set))
			var body = el('div', 'nldesign-set-licence-body')
			details.appendChild(body)
			var text = appendLicence(body, set)
			appendConfirmation(body, set)
			watchToggle(details, set, text)
			if (details.open) {
				loadText(set, text)
			}
			return details
		}

		// A link to a set's row that opens it.
		function rowLink(setId, label) {
			var link = el('a', '', label)
			link.href = '#nldesign-set-licence-' + setId
			link.addEventListener('click', function () {
				open(setId)
			})
			return link
		}

		function findSet(setId) {
			return state.sets.find(function (s) {
				return s.id === setId
			})
		}

		function awaitingText(entry) {
			var set = findSet(entry.tokenSet)
			return fill(
				t(
					'thematiq',
					'{name} is in use, and nobody has confirmed that your organisation may use it. It stays applied.',
				),
				{ name: set ? set.name : entry.tokenSet },
			)
		}

		function awaitingLine(entry) {
			var line = el('p', '', awaitingText(entry) + ' ')
			line.appendChild(
				rowLink(entry.tokenSet, t('thematiq', 'Confirm it now')),
			)
			return line
		}

		function renderAwaiting() {
			if (!awaiting) {
				return
			}
			awaiting.textContent = ''
			awaiting.hidden = state.awaiting.length === 0
			state.awaiting.forEach(function (entry) {
				awaiting.appendChild(awaitingLine(entry))
			})
		}

		function renderHint() {
			if (!hint || !select) {
				return
			}
			var set = findSet(select.value)
			hint.textContent = ''
			hint.hidden = !set || !!set.confirmation
			if (hint.hidden) {
				return
			}
			appendHint(set)
		}

		function appendHint(set) {
			hint.appendChild(
				document.createTextNode(
					t(
						'thematiq',
						'Confirm first that your organisation may use this house style.',
					) + ' ',
				),
			)
			hint.appendChild(
				rowLink(set.id, t('thematiq', 'Go to the confirmation')),
			)
		}

		function open(setId) {
			var target = document.getElementById('nldesign-set-licence-' + setId)
			if (!target) {
				return
			}
			// A search that hides the row gives way, so the link lands on it.
			if (target.hidden && search) {
				search.value = ''
				filter()
			}
			target.open = true
		}

		// Hide the rows whose name does not hold the query; the number shown.
		function applyQuery(query) {
			var shown = 0
			state.rows.forEach(function (entry) {
				var match = query === '' || entry.name.indexOf(query) !== -1
				entry.node.hidden = !match
				shown += match ? 1 : 0
			})
			return shown
		}

		function showCount(shown) {
			var text = n(
				'thematiq',
				'{shown} of %n house style',
				'{shown} of %n house styles',
				state.rows.length,
				{ shown: shown },
			)
			// Only a change is announced, not every key that leaves it the same.
			if (count.textContent !== text) {
				count.textContent = text
			}
			// Live only after the first fill, so loading the page announces nothing.
			count.setAttribute('aria-live', 'polite')
		}

		// Show the rows whose name holds the search, and say how many.
		function filter() {
			var shown = applyQuery(search ? normalise(search.value) : '')
			if (scroll) {
				scroll.hidden = shown === 0
			}
			if (empty) {
				empty.hidden = shown !== 0
			}
			if (count) {
				showCount(shown)
			}
			fitOpen()
		}

		// The open rows grow the list by their whole height, so six closed rows
		// still show beside them.
		function fitOpen() {
			if (!scroll) {
				return
			}
			var extra = 0
			state.rows.forEach(function (entry) {
				if (entry.node.open && !entry.node.hidden) {
					extra += entry.node.offsetHeight
				}
			})
			scroll.style.setProperty('--thematiq-set-licences-open', extra + 'px')
		}

		// After a confirmation or a withdrawal: back where the administrator was.
		function restoreOpen(openId, top) {
			if (scroll) {
				scroll.scrollTop = top
			}
			var opened = document.getElementById('nldesign-set-licence-' + openId)
			if (opened) {
				opened.firstElementChild.focus({ preventScroll: true })
			}
		}

		function render(openId) {
			var top = scroll ? scroll.scrollTop : 0
			list.textContent = ''
			block.hidden = state.sets.length === 0
			state.rows = state.sets.map(function (set) {
				var node = row(set, openId)
				list.appendChild(node)
				return { name: normalise(set.name), node: node }
			})
			filter()
			renderAwaiting()
			renderHint()
			if (openId) {
				restoreOpen(openId, top)
			}
		}

		function load(openId) {
			return request(base + '/licences').then(function (res) {
				if (!res.ok) {
					return
				}
				state.sets = res.body.sets || []
				state.awaiting = res.body.awaiting || []
				render(openId)
			})
		}

		if (select) {
			select.addEventListener('change', renderHint)
		}
		if (search) {
			search.addEventListener('input', filter)
		}
		// Rows that wrap, a licence text that arrives, text zoom: the open rows are measured again.
		if (scroll && typeof ResizeObserver === 'function') {
			new ResizeObserver(fitOpen).observe(list)
		}
		return load()
	}
})()
