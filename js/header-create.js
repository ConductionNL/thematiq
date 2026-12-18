/**
 * Header style "workplace": the Quick add button in the top bar, directly
 * after the search field (before the bell in a bar without one), on every
 * page, as the apps menu button is (boards MlInbox, ClWeek, TbBoard,
 * AppMenuQuickActions). No app gets a button of its own. A 44px round button
 * with a plus opens a menu of what the person can create.
 *
 * The menu lists the apps menu's own Create actions
 * (`window.thematiqCreateActions`, shared by js/app-menu.js), so both list
 * the same things in the same order. They are fetched on the first open, so
 * drawing the button asks nothing. Without that source, or with the Create
 * button switched off (`showCreateButton`, shared as `button`), no button is
 * drawn. Whether the apps menu draws its Create row does not matter here.
 *
 * A LABELLED BUTTON. A set that wants a written button (board kvk/Header: a
 * "Nieuwe zaak" button instead of the round plus) says so with the custom
 * property `--thematiq-quick-add-labelled: 1` in its override sheet. Then the
 * button carries a visible label, named after what the open app creates: the
 * text of the app navigation's own create button when the app has one, else
 * the menu's title. The label is the button's accessible name, so no
 * `aria-label` contradicts what is written. Every other set keeps the round,
 * unlabelled button exactly as before.
 *
 * ONE WORD ON EVERY PAGE. A set whose board writes the same word on every
 * page (board conduction/Header: "Nieuw") adds
 * `--thematiq-quick-add-generic-label: 1`. Then the written button reads
 * "New" (translated), whatever the open app creates.
 *
 * ONLY WITH THE APP'S OWN. A set that draws the button only where the open
 * app creates something of its own (board kvk/LpStart: no create button on
 * the start page) says so with `--thematiq-quick-add-own-only: 1`. Then the
 * button is hidden while the open app has no create button of its own, and
 * shows again when the app draws one. Default off: the button on every page.
 * A page without app navigation may declare its own create action as an
 * element with `data-page-create` (a hidden link, its text the label): it
 * counts as the open app's create button (boards zuidwaard/LpSales,
 * LpPlanner, LpFinance: Nieuwe lead, Nieuwe klus, Nieuwe factuur).
 *
 * WHAT IT OFFERS. A set or an administrator may name the entries
 * (`create_items` in the `app_menu` block): the open app's own create action,
 * a Files kind, or a page, each with a label and a glyph. The apps menu
 * shares them in place of the Files creators; without them nothing changes.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 * @spec openspec/specs/workplace-quick-add/spec.md#requirement-every-page-shows-the-create-button-in-the-bar-req-tqqa-003
 * @spec openspec/changes/header-create-items/specs/workplace-quick-add/spec.md
 * @spec openspec/specs/workplace-quick-add/spec.md#requirement-the-create-button-stands-directly-right-of-the-search
 * @spec openspec/specs/workplace-quick-add/spec.md#requirement-a-page-without-app-navigation-declares-its-own-create-action
 */
;(function thematiqHeaderCreateInit() {
	var BLOCK = 'thematiq-quick-add'
	var SVG_NS = 'http://www.w3.org/2000/svg'
	var PLUS = 'M12 5v14M5 12h14'
	var LABELLED = '--thematiq-quick-add-labelled'
	var OWN_ONLY = '--thematiq-quick-add-own-only'
	var GENERIC = '--thematiq-quick-add-generic-label'
	// The open app's create button, or a create action the page declares
	// for the bar where it has no app navigation (a Launchpad start page:
	// a hidden `[data-page-create]` link). The first in the page counts.
	var APP_CREATE = '#app-navigation-vue .app-navigation-new, [data-page-create]'
	// Nextcloud's search: the mounted menu, or the placeholder it replaces.
	// In the end of the bar up to Nextcloud 34, in `.header-center` from 35.
	var SEARCH = ':is(.unified-search-menu, #unified-search)'

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqHeaderCreateMain)
	} else {
		thematiqHeaderCreateMain()
	}

	/**
	 * An icon: a filled path, or the board's stroked plus.
	 *
	 * @param {string} d The path data.
	 * @param {boolean} stroked Draw the path as a line.
	 * @param {number} size The size in px.
	 * @param {number} [width] The line's width, 1.75 by default.
	 * @return {SVGElement} The icon.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function icon(d, stroked, size, width) {
		var svg = document.createElementNS(SVG_NS, 'svg')
		svg.setAttribute('viewBox', '0 0 24 24')
		svg.setAttribute('width', String(size))
		svg.setAttribute('height', String(size))
		svg.setAttribute('aria-hidden', 'true')
		if (stroked) {
			// Named, so the header's solid-fill rule leaves the line unfilled.
			svg.setAttribute('class', 'thematiq-icon-line')
			svg.setAttribute('fill', 'none')
			svg.setAttribute('stroke', 'currentColor')
			svg.setAttribute('stroke-width', String(width || 1.75))
			svg.setAttribute('stroke-linejoin', 'round')
			svg.setAttribute('stroke-linecap', 'round')
		} else {
			svg.setAttribute('fill', 'currentColor')
		}
		var path = document.createElementNS(SVG_NS, 'path')
		path.setAttribute('d', d)
		svg.appendChild(path)
		return svg
	}

	/**
	 * Whether the active set asks for a written button.
	 *
	 * @return {boolean} True when the set's sheet sets the custom property to 1.
	 * @spec openspec/changes/kvk-header-end/specs/token-sets/spec.md
	 */
	function labelled() {
		return setAsks(LABELLED)
	}

	/**
	 * Whether the active set sets a custom property to 1.
	 *
	 * @param {string} property The custom property.
	 * @return {boolean} True when the set's sheet sets it to 1.
	 * @spec openspec/changes/quick-add-own-only/specs/workplace-quick-add/spec.md
	 */
	function setAsks(property) {
		if (typeof window.getComputedStyle !== 'function') {
			return false
		}
		var value = window
			.getComputedStyle(document.documentElement)
			.getPropertyValue(property)
		return String(value).trim() === '1'
	}

	/**
	 * The open app's own create button text, or '' without one.
	 *
	 * @return {string} The text.
	 * @spec openspec/changes/quick-add-own-only/specs/workplace-quick-add/spec.md
	 */
	function ownCreate() {
		var own = document.querySelector(APP_CREATE)
		return own
			? String(own.textContent || '')
					.replace(/\s+/g, ' ')
					.trim()
			: ''
	}

	/**
	 * The label of a written button: "New" when the set asks for one word on
	 * every page, else the open app's own create button, else the menu's
	 * title.
	 *
	 * @param {object} source The shared Create actions.
	 * @return {string} The label.
	 * @spec openspec/changes/kvk-header-end/specs/token-sets/spec.md
	 * @spec openspec/specs/workplace-quick-add/spec.md
	 */
	function labelOf(source) {
		if (setAsks(GENERIC)) {
			return t('thematiq', 'New')
		}
		return ownCreate() || source.title || t('thematiq', 'Quick add')
	}

	/**
	 * Build the button and its menu, and wire them.
	 *
	 * @param {object} source The shared Create actions.
	 * @return {HTMLElement} The wrapper holding both.
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function build(source) {
		var wrap = document.createElement('div')
		wrap.className = BLOCK

		var button = document.createElement('button')
		button.type = 'button'
		button.className = BLOCK + '__button'
		button.setAttribute('aria-label', t('thematiq', 'Quick add'))
		button.setAttribute('aria-haspopup', 'menu')
		button.setAttribute('aria-expanded', 'false')
		button.appendChild(icon(PLUS, true, 22))
		if (labelled()) {
			var label = document.createElement('span')
			label.className = BLOCK + '__label'
			label.textContent = labelOf(source)
			button.appendChild(label)
			button.removeAttribute('aria-label')
			wrap.classList.add(BLOCK + '--labelled')
		}
		wrap.appendChild(button)

		var panel = document.createElement('div')
		panel.className = BLOCK + '__menu'
		panel.id = BLOCK + '-menu'
		panel.setAttribute('role', 'menu')
		panel.setAttribute('aria-label', source.title || t('thematiq', 'Quick add'))
		panel.hidden = true
		button.setAttribute('aria-controls', panel.id)
		wrap.appendChild(panel)

		var status = document.createElement('p')
		status.className = BLOCK + '__status'
		status.setAttribute('role', 'status')

		var loaded = null
		var items = function () {
			return Array.prototype.slice.call(
				panel.querySelectorAll('[role="menuitem"]'),
			)
		}
		var close = function (refocus) {
			panel.hidden = true
			button.setAttribute('aria-expanded', 'false')
			if (refocus) {
				button.focus()
			}
		}
		var fill = function (entries) {
			panel.textContent = ''
			if (entries.length === 0) {
				status.textContent = t('thematiq', 'Nothing to create here.')
				panel.appendChild(status)
				return
			}
			entries.forEach(function (entry) {
				var item = document.createElement('button')
				item.type = 'button'
				item.className = BLOCK + '__item'
				item.setAttribute('role', 'menuitem')
				item.tabIndex = -1
				var mark = document.createElement('span')
				mark.className = BLOCK + '__mark'
				var stroke = typeof entry.stroke === 'number' ? entry.stroke : 0
				mark.appendChild(icon(entry.icon, stroke > 0, 18, stroke))
				var name = document.createElement('span')
				name.textContent = entry.name
				item.appendChild(mark)
				item.appendChild(name)
				item.addEventListener('click', function () {
					close(false)
					entry.run(function () {
						status.textContent = source.failed
						panel.appendChild(status)
						panel.hidden = false
						button.setAttribute('aria-expanded', 'true')
					})
				})
				panel.appendChild(item)
			})
		}
		var open = function () {
			panel.hidden = false
			button.setAttribute('aria-expanded', 'true')
			if (loaded === null) {
				loaded = Promise.resolve(source.list()).then(fill, function () {
					fill([])
				})
			}
			loaded.then(function () {
				var first = items()[0]
				if (first && !panel.hidden) {
					first.focus()
				}
			})
		}

		button.addEventListener('click', function () {
			if (panel.hidden) {
				open()
			} else {
				close(false)
			}
		})
		panel.addEventListener('keydown', function (event) {
			var list = items()
			var at = list.indexOf(document.activeElement)
			if (event.key === 'Escape') {
				event.preventDefault()
				close(true)
			} else if (event.key === 'ArrowDown' && list.length > 0) {
				event.preventDefault()
				list[(at + 1) % list.length].focus()
			} else if (event.key === 'ArrowUp' && list.length > 0) {
				event.preventDefault()
				list[(at - 1 + list.length) % list.length].focus()
			} else if (event.key === 'Tab') {
				close(false)
			}
		})
		document.addEventListener('click', function (event) {
			if (!panel.hidden && !wrap.contains(event.target)) {
				close(false)
			}
		})

		return wrap
	}

	/**
	 * Whether the button no longer stands directly after the bar's search.
	 *
	 * @param {HTMLElement} wrap The button's wrapper.
	 * @return {boolean} True when a search is in the bar and the button does not follow it.
	 * @spec openspec/specs/workplace-quick-add/spec.md#requirement-the-create-button-stands-directly-right-of-the-search
	 */
	function misplaced(wrap) {
		var search = document.querySelector('#header ' + SEARCH)
		return search !== null && search.nextElementSibling !== wrap
	}

	/**
	 * Draw the button directly after the bar's search on every page (before
	 * the bell in a bar without one), once the apps menu has shared its
	 * Create actions with the Create button on, and keep it there.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md
	 * @spec openspec/specs/workplace-quick-add/spec.md#requirement-every-page-shows-the-create-button-in-the-bar-req-tqqa-003
	 */
	function thematiqHeaderCreateMain() {
		if (typeof t !== 'function') {
			return
		}

		var wrap = null
		var ownOnly = setAsks(OWN_ONLY)
		var place = function () {
			var source = window.thematiqCreateActions
			if (
				!source
				|| typeof source.list !== 'function'
				|| source.button !== true
			) {
				return
			}
			if (wrap === null) {
				wrap = build(source)
			}
			var label = wrap.querySelector('.' + BLOCK + '__label')
			if (label !== null && label.textContent !== labelOf(source)) {
				label.textContent = labelOf(source)
			}
			var hide = ownOnly && ownCreate() === ''
			if (wrap.hidden !== hide) {
				// The bar's rules give the wrapper `display: flex`; the
				// style property keeps it out of every shared sheet.
				wrap.hidden = hide
				wrap.style.display = hide ? 'none' : ''
			}
			var search = document.querySelector('#header ' + SEARCH)
			if (search !== null && search.parentNode !== null) {
				if (search.nextElementSibling !== wrap) {
					search.parentNode.insertBefore(wrap, search.nextElementSibling)
				}
				return
			}
			var end = document.querySelector('#header .header-end')
			if (end === null || end.contains(wrap)) {
				return
			}
			var bell = end.querySelector(':scope > #notifications')
			end.insertBefore(wrap, bell)
		}

		place()
		document.addEventListener('thematiq:create-actions', place)
		// Nextcloud re-renders the bar's end after this script on some pages.
		if (typeof MutationObserver === 'function') {
			var header = document.getElementById('header')
			if (header !== null) {
				new MutationObserver(function () {
					if (
						wrap !== null
						&& (!document.contains(wrap) || misplaced(wrap))
					) {
						place()
					}
				}).observe(header, { childList: true, subtree: true })
			}
			// A written button follows the open app's create button, which the
			// app draws after this script.
			var content =
				document.getElementById('content')
				|| document.getElementById('content-vue')
			if (content !== null) {
				new MutationObserver(function () {
					if (
						wrap !== null
						&& (ownOnly
							|| wrap.querySelector('.' + BLOCK + '__label') !== null)
					) {
						place()
					}
				}).observe(content, { childList: true, subtree: true })
			}
		}
	}
})()
