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
	 * @return {{search: function(string): void, clear: function(): void}} Starts or empties a search.
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	function resultsArea(container, status, askAvailable) {
		var timer = null
		var controller = null
		var providers = null

		function say(text) {
			status.textContent = text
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
			page.entries.forEach(function (entry) {
				list.appendChild(rowFor(entry))
			})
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
							next.entries.forEach(function (entry) {
								list.appendChild(rowFor(entry))
							})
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
			search: function (term) {
				cancel()
				var words = term.trim()
				if (words.length < 2) {
					container.textContent = ''
					say('')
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
		if (state.askAvailable === true) {
			tabs.appendChild(
				make(
					'button',
					{
						type: 'button',
						role: 'tab',
						class: 'thematiq-header-search__tab thematiq-header-search__tab--ask',
						'aria-selected': 'false',
					},
					t('thematiq', 'Ask AI'),
				),
			)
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
		input.addEventListener('input', function () {
			area.search(input.value)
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
		}

		function close() {
			panel.setAttribute('hidden', 'hidden')
			input.setAttribute('aria-expanded', 'false')
		}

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
