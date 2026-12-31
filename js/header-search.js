/**
 * The search panel in the top bar: a field that opens a panel under it.
 *
 * Loaded only while an administrator has the panel on. It reads the
 * `thematiq-header-search` initial state, hides Nextcloud's unified search
 * (hidden, not removed) and draws a combobox field in its place. Focus or a
 * click opens the panel with a tablist ("Search", and "Ask AI" only when Ask
 * is available), a hint and an "Esc" chip. Escape closes it and leaves focus
 * in the field; a click outside closes it. Ctrl+K focuses the field; Ctrl+F
 * focuses it unless the page handles Ctrl+F itself or the field already has
 * focus, so the browser's find still runs from the field.
 *
 * When mounting throws, the hidden class is taken off again and Nextcloud's
 * own search works as before.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
 */
;(function thematiqHeaderSearchInit() {
	var HIDDEN_CLASS = 'thematiq-header-search--native-hidden'
	var MOUNT_ID = 'thematiq-header-search'

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', main)
	} else {
		main()
	}

	/**
	 * The initial state of the panel, or null when it is missing.
	 *
	 * @return {object|null} The state.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function readState() {
		if (
			typeof OCP === 'undefined'
			|| !OCP.InitialState
			|| typeof OCP.InitialState.loadState !== 'function'
		) {
			return null
		}
		try {
			var state = OCP.InitialState.loadState(
				'thematiq',
				'thematiq-header-search',
				null,
			)
			return state && typeof state === 'object' ? state : null
		} catch (e) {
			return null
		}
	}

	/**
	 * Whether the page handles Ctrl+F itself, as a text editor does.
	 *
	 * @param {Element|null} target The element that has focus.
	 * @return {boolean} True when the browser's find must not be taken over.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function pageHandlesFind(target) {
		if (!target || typeof target.closest !== 'function') {
			return false
		}
		return (
			target.closest(
				'[contenteditable="true"], .cm-editor, .monaco-editor, .CodeMirror, .ProseMirror',
			) !== null
		)
	}

	/**
	 * Make an element with attributes.
	 *
	 * @param {string} tag The tag name.
	 * @param {object} attributes Attribute names and values.
	 * @param {string} [text] The text content.
	 * @return {Element} The element.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function make(tag, attributes, text) {
		var element = document.createElement(tag)
		Object.keys(attributes).forEach(function (name) {
			element.setAttribute(name, attributes[name])
		})
		if (typeof text === 'string') {
			element.textContent = text
		}
		return element
	}

	/**
	 * GET an OCS route as JSON and return its data.
	 *
	 * @param {string} path The route after `/ocs/v2.php`, with its query.
	 * @param {AbortSignal} signal Aborts the request.
	 * @return {Promise<*>} The OCS data.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function ocsGet(path, signal) {
		var root = window.OC && typeof OC.webroot === 'string' ? OC.webroot : ''
		var headers = { 'OCS-APIRequest': 'true', Accept: 'application/json' }
		if (window.OC && OC.requestToken) {
			headers.requesttoken = OC.requestToken
		}
		return fetch(root + '/ocs/v2.php/' + path, {
			headers: headers,
			signal: signal,
			credentials: 'same-origin',
		}).then(function (response) {
			if (!response.ok) {
				throw new Error('HTTP ' + response.status)
			}
			return response.json()
		}).then(function (body) {
			return body && body.ocs ? body.ocs.data : null
		})
	}

	/**
	 * The unified search providers in their order.
	 *
	 * @param {AbortSignal} signal Aborts the request.
	 * @return {Promise<object[]>} The providers.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function loadProviders(signal) {
		return ocsGet('search/providers?format=json', signal).then(function (data) {
			var list = Array.isArray(data) ? data.slice() : []
			return list.sort(function (a, b) {
				return (a.order || 0) - (b.order || 0)
			})
		})
	}

	/**
	 * One page of a provider's entries.
	 *
	 * @param {string} id The provider id.
	 * @param {string} term The words searched for.
	 * @param {string|null} cursor The cursor of the page, null for the first.
	 * @param {AbortSignal} signal Aborts the request.
	 * @return {Promise<{entries: object[], cursor: *}>} The entries and the next cursor.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function searchProvider(id, term, cursor, signal) {
		var query =
			'term=' + encodeURIComponent(term)
			+ '&limit=4&from=' + encodeURIComponent(window.location.pathname)
			+ '&format=json'
		if (cursor !== null && cursor !== undefined) {
			query += '&cursor=' + encodeURIComponent(cursor)
		}
		return ocsGet(
			'search/providers/' + encodeURIComponent(id) + '/search?' + query,
			signal,
		).then(function (data) {
			var entries = data && Array.isArray(data.entries) ? data.entries : []
			return {
				entries: entries.slice(0, 4),
				cursor:
					data && data.isPaginated === true && entries.length > 0
						? data.cursor
						: null,
			}
		})
	}

	/**
	 * The person's recent items, from the preference route.
	 *
	 * @return {Promise<object[]>} The items, newest first.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function loadRecent() {
		return fetch(preferenceUrl(), {
			headers: tokenHeaders(),
			credentials: 'same-origin',
		}).then(function (response) {
			if (!response.ok) {
				throw new Error('HTTP ' + response.status)
			}
			return response.json()
		}).then(function (body) {
			try {
				var list = JSON.parse(body && body.value ? body.value : '[]')
				return Array.isArray(list) ? list : []
			} catch (e) {
				return []
			}
		})
	}

	/**
	 * Store the recent items; an empty list clears them.
	 *
	 * @param {object[]} items The items to keep, newest first.
	 * @return {Promise<*>} The request.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function saveRecent(items) {
		var headers = tokenHeaders()
		headers['Content-Type'] = 'application/json'
		return Promise.resolve().then(function () {
			return fetch(preferenceUrl(), {
			method: 'PUT',
			headers: headers,
			credentials: 'same-origin',
			body: JSON.stringify({ value: items.length > 0 ? JSON.stringify(items) : '' }),
			})
		})
	}

	/**
	 * The route of the `search_recent` preference.
	 *
	 * @return {string} The path.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function preferenceUrl() {
		var root = window.OC && typeof OC.webroot === 'string' ? OC.webroot : ''
		return root + '/index.php/apps/thematiq/api/preferences/search_recent'
	}

	/**
	 * The headers of a request as the signed-in person.
	 *
	 * @return {object} The headers.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function tokenHeaders() {
		var headers = { Accept: 'application/json' }
		if (window.OC && OC.requestToken) {
			headers.requesttoken = OC.requestToken
		}
		return headers
	}

	/**
	 * One result row: icon or thumbnail, title, subline, linked to the entry.
	 *
	 * @param {object} entry The provider's entry.
	 * @return {Element} The list item.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function rowFor(entry) {
		var item = make('li', { class: 'thematiq-header-search__row' })
		var link = make('a', {
			class: 'thematiq-header-search__link',
			href: typeof entry.resourceUrl === 'string' ? entry.resourceUrl : '#',
		})
		var picture =
			typeof entry.thumbnailUrl === 'string' && entry.thumbnailUrl !== ''
				? entry.thumbnailUrl
				: ''
		if (picture !== '') {
			link.appendChild(
				make('img', {
					class: 'thematiq-header-search__thumb',
					src: picture,
					alt: '',
				}),
			)
		} else {
			link.appendChild(
				make('span', {
					class: 'thematiq-header-search__icon ' + String(entry.icon || ''),
					'aria-hidden': 'true',
				}),
			)
		}
		var words = make('span', { class: 'thematiq-header-search__words' })
		words.appendChild(
			make('span', { class: 'thematiq-header-search__title' }, String(entry.title || '')),
		)
		if (entry.subline) {
			words.appendChild(
				make('span', { class: 'thematiq-header-search__subline' }, String(entry.subline)),
			)
		}
		link.appendChild(words)
		item.appendChild(link)
		return item
	}

	/**
	 * The results area of the panel: groups per provider, a status line, "More results".
	 *
	 * @param {Element} container The element the groups go in.
	 * @param {Element} status The polite status line.
	 * @param {boolean} askAvailable Whether the Ask AI row is offered.
	 * @return {{search: function(string): void, recent: function(): void, clear: function(): void}} Starts or empties a search.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function resultsArea(container, status, askAvailable) {
		var timer = null
		var controller = null
		var providers = null

		function say(text) {
			status.textContent = text
		}

		function remember(provider, entry) {
			var item = {
				title: String(entry.title || ''),
				subline: String(entry.subline || ''),
				url: String(entry.resourceUrl || ''),
				icon: String(entry.icon || ''),
				provider: String(provider.id || ''),
			}
			if (item.url === '') {
				return
			}
			Promise.resolve().then(loadRecent).then(function (list) {
				var kept = list.filter(function (other) {
					return other.url !== item.url
				})
				return saveRecent([item].concat(kept).slice(0, 8))
			}).catch(function () {})
		}

		function showRecent() {
			Promise.resolve().then(loadRecent).then(function (list) {
				if (container.childNodes.length > 0 || list.length === 0) {
					return
				}
				var group = make('section', {
					class: 'thematiq-header-search__group thematiq-header-search__recent',
				})
				group.appendChild(
					make('h3', { class: 'thematiq-header-search__group-title' }, t('thematiq', 'Recent')),
				)
				var ul = make('ul', { class: 'thematiq-header-search__list' })
				list.slice(0, 5).forEach(function (item) {
					var row = rowFor({
						title: item.title,
						subline: item.subline,
						resourceUrl: item.url,
						icon: item.icon,
					})
					var remove = make(
						'button',
						{ type: 'button', class: 'thematiq-header-search__remove' },
						t('thematiq', 'Remove'),
					)
					remove.addEventListener('click', function () {
						saveRecent(list.filter(function (other) {
							return other.url !== item.url
						})).then(function () {
							row.remove()
						})
					})
					row.appendChild(remove)
					ul.appendChild(row)
				})
				group.appendChild(ul)
				var clear = make(
					'button',
					{ type: 'button', class: 'thematiq-header-search__clear' },
					t('thematiq', 'Clear'),
				)
				clear.addEventListener('click', function () {
					saveRecent([]).then(function () {
						group.remove()
					})
				})
				group.appendChild(clear)
				container.appendChild(group)
			}).catch(function () {})
		}

		function cancel() {
			if (timer !== null) {
				clearTimeout(timer)
				timer = null
			}
			if (controller !== null) {
				controller.abort()
				controller = null
			}
		}

		function askRow(term) {
			return make(
				'p',
				{ class: 'thematiq-header-search__ask-row' },
				t('thematiq', 'Ask AI: "{term}"', { term: term }),
			)
		}

		function addGroup(provider, page, term, signal) {
			var group = make('section', { class: 'thematiq-header-search__group' })
			group.appendChild(
				make('h3', { class: 'thematiq-header-search__group-title' }, String(provider.name || provider.id)),
			)
			var list = make('ul', { class: 'thematiq-header-search__list' })
			function addRow(entry) {
				var row = rowFor(entry)
				row.addEventListener('click', function () {
					remember(provider, entry)
				})
				list.appendChild(row)
			}
			page.entries.forEach(addRow)
			group.appendChild(list)
			var cursor = page.cursor
			if (cursor !== null && cursor !== undefined) {
				var more = make(
					'button',
					{ type: 'button', class: 'thematiq-header-search__more' },
					t('thematiq', 'More results'),
				)
				more.addEventListener('click', function () {
					more.disabled = true
					searchProvider(provider.id, term, cursor, signal).then(
						function (next) {
							next.entries.forEach(addRow)
							cursor = next.cursor
							if (cursor === null || cursor === undefined) {
								more.remove()
							} else {
								more.disabled = false
							}
						},
						function () {
							more.disabled = false
						},
					)
				})
				group.appendChild(more)
			}
			return group
		}

		function skeleton() {
			var block = make('div', { class: 'thematiq-header-search__skeleton', 'aria-hidden': 'true' })
			for (var at = 0; at < 3; at += 1) {
				block.appendChild(make('span', { class: 'thematiq-header-search__skeleton-row' }))
			}
			return block
		}

		function run(term) {
			controller = new AbortController()
			var signal = controller.signal
			container.textContent = ''
			container.appendChild(skeleton())
			say(t('thematiq', 'Searching…'))
			var ready = providers !== null
				? Promise.resolve(providers)
				: loadProviders(signal).then(function (list) {
					providers = list
					return list
				})
			ready.then(function (list) {
				var pages = list.map(function (provider) {
					return searchProvider(provider.id, term, null, signal).then(
						function (page) {
							return { provider: provider, page: page }
						},
						function () {
							return { provider: provider, failed: true }
						},
					)
				})
				return Promise.all(pages)
			}).then(function (answers) {
				if (signal.aborted) {
					return
				}
				container.textContent = ''
				var failed = 0
				var shown = 0
				answers.forEach(function (answer) {
					if (answer.failed === true) {
						failed += 1
					} else if (answer.page.entries.length > 0) {
						shown += 1
						container.appendChild(addGroup(answer.provider, answer.page, term, signal))
					}
				})
				if (shown === 0 && failed === answers.length && answers.length > 0) {
					say(t('thematiq', 'Search is not available right now. Try again.'))
				} else if (shown === 0) {
					say(t('thematiq', 'No exact matches for "{term}".', { term: term }))
					if (askAvailable === true) {
						container.appendChild(
							make('p', {}, t('thematiq', 'Ask AI looks wider.')),
						)
						container.appendChild(askRow(term))
					}
				} else {
					say(t('thematiq', 'Results found: {count}', {
						count: container.querySelectorAll('.thematiq-header-search__row').length,
					}))
					if (askAvailable === true) {
						container.appendChild(askRow(term))
					}
				}
			}, function () {
				if (!signal.aborted) {
					container.textContent = ''
					say(t('thematiq', 'Search is not available right now. Try again.'))
				}
			})
		}

		return {
			recent: showRecent,
			search: function (term) {
				cancel()
				var words = term.trim()
				if (words.length < 2) {
					container.textContent = ''
					say('')
					if (words.length === 0) {
						showRecent()
					}
					return
				}
				timer = setTimeout(function () {
					timer = null
					run(words)
				}, 250)
			},
			clear: function () {
				cancel()
				container.textContent = ''
				say('')
			},
		}
	}

	/**
	 * An answer as paragraphs and line breaks with `**bold**` kept. Everything
	 * else is text: nothing in the answer is ever inserted as HTML.
	 *
	 * @param {string} text The answer.
	 * @return {DocumentFragment} The paragraphs.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function answerNodes(text) {
		var fragment = document.createDocumentFragment()
		String(text).split(/\n{2,}/).forEach(function (block) {
			if (block.trim() === '') {
				return
			}
			var paragraph = make('p', { class: 'thematiq-header-search__answer-text' })
			block.trim().split('\n').forEach(function (line, lineIndex) {
				if (lineIndex > 0) {
					paragraph.appendChild(document.createElement('br'))
				}
				line.split('**').forEach(function (part, partIndex) {
					if (part === '') {
						return
					}
					if (partIndex % 2 === 1) {
						paragraph.appendChild(make('strong', {}, part))
					} else {
						paragraph.appendChild(document.createTextNode(part))
					}
				})
			})
			fragment.appendChild(paragraph)
		})
		return fragment
	}

	/**
	 * The sources of an answer: JSON strings of `{id, label, icon, url}`. A
	 * source that does not parse, or has no label or url, is left out.
	 *
	 * @param {*} sources The `sources` output of the task.
	 * @return {object[]} The sources that can be shown.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function parseSources(sources) {
		if (!Array.isArray(sources)) {
			return []
		}
		var parsed = []
		sources.forEach(function (source) {
			try {
				var item = typeof source === 'string' ? JSON.parse(source) : source
				if (
					item
					&& typeof item.label === 'string'
					&& item.label !== ''
					&& typeof item.url === 'string'
					&& /^(\/|https?:\/\/)/.test(item.url)
				) {
					parsed.push(item)
				}
			} catch (e) {
				// A source that does not parse is left out.
			}
		})
		return parsed
	}

	/**
	 * POST an OCS route with a JSON body and return the parsed response.
	 *
	 * @param {string} path The route after `/ocs/v2.php`.
	 * @param {object} body The JSON body.
	 * @return {Promise<{status: number, data: *}>} The status and the OCS data.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function ocsPost(path, body) {
		var root = window.OC && typeof OC.webroot === 'string' ? OC.webroot : ''
		var headers = {
			'OCS-APIRequest': 'true',
			Accept: 'application/json',
			'Content-Type': 'application/json',
		}
		if (window.OC && OC.requestToken) {
			headers.requesttoken = OC.requestToken
		}
		return fetch(root + '/ocs/v2.php/' + path, {
			method: 'POST',
			headers: headers,
			body: JSON.stringify(body),
			credentials: 'same-origin',
		}).then(function (response) {
			return response.json().then(
				function (json) {
					return { status: response.status, data: json && json.ocs ? json.ocs.data : null }
				},
				function () {
					return { status: response.status, data: null }
				},
			)
		})
	}

	/**
	 * The Ask tab: suggested questions, then a question scheduled as a
	 * Context Chat task, polled until it ends, and its answer with sources.
	 *
	 * @param {Element} container Where the Ask view is drawn.
	 * @param {object} state The initial state.
	 * @return {{show: Function, ask: Function, cancel: Function}} The Ask view.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function askView(container, state) {
		var DELAYS = [1000, 2000]
		var POLL = 3000
		var LIMIT = 180000
		var taskId = null
		var timer = null
		var run = 0
		var history = []

		function stop() {
			run++
			if (timer !== null) {
				clearTimeout(timer)
				timer = null
			}
		}

		function cancel() {
			var id = taskId
			stop()
			taskId = null
			if (id !== null) {
				ocsPost('taskprocessing/tasks/' + id + '/cancel', {}).catch(function () {})
			}
		}

		function message(text) {
			container.textContent = ''
			container.appendChild(make('p', { class: 'thematiq-header-search__ask-message' }, text))
		}

		function show(onSuggestion) {
			cancel()
			history = []
			container.textContent = ''
			container.appendChild(
				make('h3', { class: 'thematiq-header-search__group-title' }, t('thematiq', 'Ask about your work')),
			)
			container.appendChild(
				make('p', {}, t('thematiq', 'Answers come from the files and items you can see. Try:')),
			)
			var list = make('ul', { class: 'thematiq-header-search__list' })
			;(Array.isArray(state.suggestions) ? state.suggestions : []).slice(0, 5).forEach(function (question) {
				var item = make('li', {})
				var button = make('button', { type: 'button', class: 'thematiq-header-search__suggestion' }, String(question))
				button.addEventListener('click', function () {
					onSuggestion(String(question))
				})
				item.appendChild(button)
				list.appendChild(item)
			})
			container.appendChild(list)
		}

		function exchange(item) {
			var card = make('div', { class: 'thematiq-header-search__answer' })
			card.appendChild(answerNodes(item.text))
			var chips = parseSources(item.sources)
			if (chips.length > 0) {
				var row = make('div', { class: 'thematiq-header-search__sources' })
				row.appendChild(make('span', {}, t('thematiq', 'Sources')))
				chips.forEach(function (source, index) {
					row.appendChild(
						make('a', { class: 'thematiq-header-search__source', href: source.url }, (index + 1) + ' ' + source.label),
					)
				})
				card.appendChild(row)
			}
			return card
		}

		function button(label, onClick) {
			var element = make('button', { type: 'button', class: 'thematiq-header-search__action' }, label)
			element.addEventListener('click', onClick)
			return element
		}

		function answer(question, text, sources) {
			history.push({ question: question, text: text, sources: sources })
			container.textContent = ''
			history.forEach(function (item) {
				container.appendChild(make('p', { class: 'thematiq-header-search__asked' }, item.question))
				container.appendChild(exchange(item))
			})
			container.appendChild(
				make('p', { class: 'thematiq-header-search__caution' }, t('thematiq', 'AI answers can be wrong. Check the sources before you act on them.')),
			)
			var rating = make('div', { class: 'thematiq-header-search__feedback' })
			;[[true, t('thematiq', 'Helpful')], [false, t('thematiq', 'Not helpful')]].forEach(function (choice) {
				rating.appendChild(button(choice[1], function () {
					sendFeedback(choice[0])
					rating.textContent = t('thematiq', 'Thanks, this helps improve the answers.')
				}))
			})
			container.appendChild(rating)
			var follow = make('input', {
				type: 'text',
				class: 'thematiq-header-search__follow-up',
				'aria-label': t('thematiq', 'Ask a follow-up question'),
				placeholder: t('thematiq', 'Ask a follow-up question'),
			})
			follow.addEventListener('keydown', function (event) {
				if (event.key === 'Enter' && follow.value.trim() !== '') {
					event.preventDefault()
					event.stopPropagation()
					ask(follow.value.trim(), true)
				}
			})
			container.appendChild(follow)
			var actions = make('div', { class: 'thematiq-header-search__actions' })
			actions.appendChild(button(t('thematiq', 'New question'), function () {
				show(askFromSuggestion)
			}))
			if (state.assistantEnabled === true) {
				actions.appendChild(button(t('thematiq', 'Continue in Assistant'), continueInAssistant))
			}
			container.appendChild(actions)
		}

		/**
		 * The prompt of a follow-up: the last exchange, cut to 2,000 characters,
		 * then the new question.
		 *
		 * @param {string} question The follow-up.
		 * @return {string} The prompt.
		 */
		function followUpPrompt(question) {
			var last = history[history.length - 1]
			var context = ('Question: ' + last.question + '\nAnswer: ' + last.text).slice(0, 2000)
			return context + '\n\nFollow-up question: ' + question
		}

		function appJson(path, method, body) {
			var root = window.OC && typeof OC.webroot === 'string' ? OC.webroot : ''
			var headers = { Accept: 'application/json', 'Content-Type': 'application/json' }
			if (window.OC && OC.requestToken) {
				headers.requesttoken = OC.requestToken
			}
			return fetch(root + path, {
				method: method,
				headers: headers,
				body: JSON.stringify(body),
				credentials: 'same-origin',
			}).then(function (response) {
				if (!response.ok) {
					throw new Error('HTTP ' + response.status)
				}
				return response.json()
			})
		}

		function sendFeedback(helpful) {
			appJson('/index.php/apps/thematiq/search/feedback', 'POST', { helpful: helpful }).catch(function () {})
		}

		function openUrl(url) {
			var root = window.OC && typeof OC.webroot === 'string' ? OC.webroot : ''
			if (window.OC && typeof OC.redirect === 'function') {
				OC.redirect(root + url)
			} else {
				window.location.assign(root + url)
			}
		}

		function assistantFailed() {
			var note = container.querySelector('.thematiq-header-search__assistant-error')
			if (note === null) {
				note = make('p', { class: 'thematiq-header-search__assistant-error', role: 'alert' })
				container.appendChild(note)
			}
			note.textContent = t('thematiq', 'The Assistant could not be opened.')
		}

		function sourceList(sources) {
			return parseSources(sources).map(function (source) {
				return '- [' + source.label + '](' + source.url + ')'
			}).join('\n')
		}

		function continueInAssistant() {
			if (state.chatAvailable === true) {
				appJson('/apps/assistant/chat/sessions', 'POST', { title: history[0].question }).then(function (created) {
					var id = created && created.session ? created.session.id : created ? created.id : null
					if (id === null || typeof id === 'undefined') {
						throw new Error('no session')
					}
					return history.reduce(function (chain, item) {
						return chain.then(function () {
							return appJson('/apps/assistant/chat/new_message', 'PUT', {
								sessionId: id, role: 'human', content: item.question, timestamp: Math.floor(Date.now() / 1000),
							})
						}).then(function () {
							var list = sourceList(item.sources)
							return appJson('/apps/assistant/chat/new_message', 'PUT', {
								sessionId: id,
								role: 'assistant',
								content: list === '' ? item.text : item.text + '\n\n' + list,
								timestamp: Math.floor(Date.now() / 1000),
							})
						})
					}, Promise.resolve()).then(function () {
						openUrl('/apps/assistant/?sessionId=' + encodeURIComponent(id))
					})
				}).catch(assistantFailed)
				return
			}
			if (window.OCA && OCA.Assistant && typeof OCA.Assistant.openAssistantForm === 'function') {
				try {
					OCA.Assistant.openAssistantForm({
						appId: 'thematiq',
						taskType: 'context_chat:context_chat',
						inputs: { prompt: history[history.length - 1].question },
					})
				} catch (e) {
					assistantFailed()
				}
				return
			}
			assistantFailed()
		}

		function askFromSuggestion(question) {
			ask(question, false)
		}

		function failed(detail) {
			var text = t('thematiq', 'Ask AI could not answer this time.')
			message(typeof detail === 'string' && detail !== '' ? text + ' ' + detail : text)
		}

		function poll(question, id, mine, started, attempt) {
			var delay = attempt < DELAYS.length ? DELAYS[attempt] : POLL
			timer = setTimeout(function () {
				timer = null
				if (mine !== run) {
					return
				}
				if (Date.now() - started >= LIMIT) {
					taskId = null
					container.textContent = ''
					container.appendChild(make('p', {}, t('thematiq', 'This takes longer than usual. You will find the answer in the Assistant.')))
					if (state.assistantEnabled === true) {
						container.appendChild(make('a', { href: '/apps/assistant/task/view/' + id }, t('thematiq', 'Open the Assistant')))
					}
					return
				}
				ocsGet('taskprocessing/task/' + id + '?format=json').then(function (data) {
					if (mine !== run) {
						return
					}
					var task = data && data.task ? data.task : data
					var status = task ? task.status : null
					if (status === 'STATUS_SUCCESSFUL') {
						taskId = null
						var output = task.output || {}
						answer(question, String(output.output || ''), output.sources)
					} else if (status === 'STATUS_FAILED' || status === 'STATUS_UNKNOWN' || status === 'STATUS_CANCELLED') {
						taskId = null
						failed(task.userFacingErrorMessage)
					} else {
						poll(question, id, mine, started, attempt + 1)
					}
				}).catch(function () {
					if (mine === run) {
						poll(question, id, mine, started, attempt + 1)
					}
				})
			}, delay)
		}

		function ask(question, followUp) {
			var prompt = followUp === true && history.length > 0 ? followUpPrompt(question) : question
			if (followUp !== true) {
				history = []
			}
			cancel()
			var mine = run
			message(t('thematiq', 'Thinking…'))
			ocsPost('taskprocessing/schedule', {
				type: 'context_chat:context_chat',
				appId: 'thematiq',
				customId: 'thematiq-search-ask:' + Date.now(),
				input: { prompt: prompt, scopeType: 'none', scopeList: [], scopeListMeta: '' },
			}).then(function (result) {
				if (mine !== run) {
					return
				}
				if (result.status === 429) {
					message(t('thematiq', 'You asked many questions in a short time. Try again in a minute.'))
					return
				}
				var task = result.data && result.data.task ? result.data.task : null
				if (result.status >= 400 || task === null || typeof task.id === 'undefined') {
					failed('')
					return
				}
				taskId = task.id
				poll(question, task.id, mine, Date.now(), 0)
			}).catch(function () {
				if (mine === run) {
					failed('')
				}
			})
		}

		return { show: show, ask: askFromSuggestion, cancel: cancel }
	}

	/**
	 * Draw the field and the panel and wire them up.
	 *
	 * @param {Element} nativeSearch Nextcloud's unified search menu.
	 * @param {object} state The initial state.
	 * @return {void}
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function mount(nativeSearch, state) {
		var placeholder =
			typeof state.placeholder === 'string' && state.placeholder.trim() !== ''
				? state.placeholder.trim()
				: t('thematiq', 'Search apps, files and messages')

		var wrapper = make('div', {
			id: MOUNT_ID,
			class: 'thematiq-header-search',
		})
		var input = make('input', {
			type: 'search',
			role: 'combobox',
			class: 'thematiq-header-search__field',
			placeholder: placeholder,
			'aria-label': t('thematiq', 'Search'),
			'aria-expanded': 'false',
			'aria-haspopup': 'dialog',
			'aria-controls': MOUNT_ID + '-panel',
			autocomplete: 'off',
		})
		var panel = make('div', {
			id: MOUNT_ID + '-panel',
			class: 'thematiq-header-search__panel',
			role: 'dialog',
			'aria-label': t('thematiq', 'Search'),
			hidden: 'hidden',
		})

		var head = make('div', { class: 'thematiq-header-search__head' })
		var tabs = make('div', {
			class: 'thematiq-header-search__tabs',
			role: 'tablist',
		})
		var searchTab = make(
			'button',
			{
				type: 'button',
				role: 'tab',
				class: 'thematiq-header-search__tab',
				'aria-selected': 'true',
			},
			t('thematiq', 'Search'),
		)
		tabs.appendChild(searchTab)
		var askTab = null
		if (state.askAvailable === true) {
			askTab = make(
				'button',
				{
					type: 'button',
					role: 'tab',
					class: 'thematiq-header-search__tab thematiq-header-search__tab--ask',
					'aria-selected': 'false',
				},
				t('thematiq', 'Ask AI'),
			)
			tabs.appendChild(askTab)
		}
		head.appendChild(tabs)
		head.appendChild(
			make(
				'kbd',
				{ class: 'thematiq-header-search__esc' },
				t('thematiq', 'Esc'),
			),
		)
		panel.appendChild(head)
		panel.appendChild(
			make(
				'p',
				{ class: 'thematiq-header-search__hint' },
				t('thematiq', 'Type to search. Press Esc to close.'),
			),
		)

		var status = make('p', {
			class: 'thematiq-header-search__status',
			role: 'status',
			'aria-live': 'polite',
		})
		var results = make('div', {
			class: 'thematiq-header-search__results',
			id: MOUNT_ID + '-results',
			role: 'listbox',
			'aria-label': t('thematiq', 'Search results'),
		})
		panel.appendChild(status)
		panel.appendChild(results)
		var area = resultsArea(results, status, state.askAvailable === true)
		var askArea = make('div', {
			class: 'thematiq-header-search__ask',
			role: 'region',
			'aria-live': 'polite',
			'aria-label': t('thematiq', 'Ask AI'),
			hidden: 'hidden',
		})
		panel.appendChild(askArea)
		var asking = askView(askArea, state)
		var inAsk = false

		function ask(question) {
			input.value = question
			asking.ask(question)
		}

		function showTab(wantAsk) {
			inAsk = wantAsk && askTab !== null
			searchTab.setAttribute('aria-selected', inAsk ? 'false' : 'true')
			if (askTab !== null) {
				askTab.setAttribute('aria-selected', inAsk ? 'true' : 'false')
			}
			if (inAsk) {
				results.setAttribute('hidden', 'hidden')
				askArea.removeAttribute('hidden')
				asking.show(ask)
			} else {
				asking.cancel()
				askArea.setAttribute('hidden', 'hidden')
				results.removeAttribute('hidden')
			}
		}

		searchTab.addEventListener('click', function () {
			showTab(false)
		})
		if (askTab !== null) {
			askTab.addEventListener('click', function () {
				showTab(true)
			})
		}
		input.addEventListener('input', function () {
			if (!inAsk) {
				area.search(input.value)
			}
		})
		input.addEventListener('keydown', function (event) {
			if (inAsk && event.key === 'Enter' && input.value.trim() !== '') {
				event.preventDefault()
				ask(input.value.trim())
			}
		})

		wrapper.appendChild(input)
		wrapper.appendChild(panel)
		nativeSearch.parentNode.insertBefore(wrapper, nativeSearch)

		var active = -1
		var optionCount = 0

		function options() {
			return Array.prototype.slice.call(
				results.querySelectorAll('.thematiq-header-search__link'),
			)
		}

		function activate(index) {
			var rows = options()
			rows.forEach(function (row, at) {
				if (row.id === '') {
					row.id = MOUNT_ID + '-option-' + (++optionCount)
				}
				row.setAttribute('role', 'option')
				row.setAttribute('aria-selected', at === index ? 'true' : 'false')
			})
			active = rows.length === 0 ? -1 : index
			if (active === -1) {
				input.removeAttribute('aria-activedescendant')
				return
			}
			input.setAttribute('aria-activedescendant', rows[active].id)
			if (typeof rows[active].scrollIntoView === 'function') {
				rows[active].scrollIntoView({ block: 'nearest' })
			}
		}

		input.addEventListener('keydown', function (event) {
			var rows = options()
			if (panel.hasAttribute('hidden') || rows.length === 0) {
				return
			}
			var next = null
			if (event.key === 'ArrowDown') {
				next = active + 1 >= rows.length ? 0 : active + 1
			} else if (event.key === 'ArrowUp') {
				next = active - 1 < 0 ? rows.length - 1 : active - 1
			} else if (event.key === 'Home' && active !== -1) {
				next = 0
			} else if (event.key === 'End' && active !== -1) {
				next = rows.length - 1
			} else if (event.key === 'Enter' && active !== -1) {
				event.preventDefault()
				rows[active].click()
				return
			}
			if (next !== null) {
				event.preventDefault()
				activate(next)
			}
		})
		input.addEventListener('input', function () {
			activate(-1)
		})

		function open() {
			panel.removeAttribute('hidden')
			input.setAttribute('aria-expanded', 'true')
			if (input.value.trim() === '' && results.childNodes.length === 0) {
				area.recent()
			}
		}

		function close() {
			asking.cancel()
			panel.setAttribute('hidden', 'hidden')
			input.setAttribute('aria-expanded', 'false')
		}

		window.addEventListener('pagehide', function () {
			asking.cancel()
		})
		input.addEventListener('focus', open)
		input.addEventListener('click', open)
		wrapper.addEventListener('keydown', function (event) {
			if (event.key === 'Escape') {
				close()
				input.focus()
			}
		})
		document.addEventListener('mousedown', function (event) {
			if (!wrapper.contains(event.target)) {
				close()
			}
		})
		document.addEventListener('keydown', function (event) {
			if (!(event.ctrlKey || event.metaKey) || event.altKey) {
				return
			}
			var key = String(event.key || '').toLowerCase()
			if (key === 'k') {
				event.preventDefault()
				input.focus()
				open()
			} else if (key === 'f') {
				if (
					document.activeElement === input
					|| pageHandlesFind(document.activeElement)
				) {
					return
				}
				event.preventDefault()
				input.focus()
				open()
			}
		})
	}

	/**
	 * Mount the panel in place of Nextcloud's search, or leave Nextcloud's own.
	 *
	 * @return {void}
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function main() {
		var state = readState()
		if (state === null || state.enabled !== true) {
			return
		}
		var nativeSearch = document.querySelector(
			'#header .unified-search-menu, .unified-search-menu',
		)
		if (!nativeSearch || !nativeSearch.parentNode) {
			return
		}
		nativeSearch.classList.add(HIDDEN_CLASS)
		try {
			mount(nativeSearch, state)
		} catch (e) {
			nativeSearch.classList.remove(HIDDEN_CLASS)
			var half = document.getElementById(MOUNT_ID)
			if (half && half.parentNode) {
				half.parentNode.removeChild(half)
			}
		}
	}
})()
