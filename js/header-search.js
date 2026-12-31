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

		wrapper.appendChild(input)
		wrapper.appendChild(panel)
		nativeSearch.parentNode.insertBefore(wrapper, nativeSearch)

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
